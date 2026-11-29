"use strict";

/**
 * Import aligner timings into MongoDB.
 *
 * Supports TWO JSON formats (auto-detected):
 *
 *   1) { "segments": [...] }     -> segment-level export (time_from/time_to + ref_from/ref_to)
 *                                   Word times are ESTIMATED inside each segment.
 *   2) { "wordTimings": [...] }  -> exact word-level export (location + startTime/endTime)
 *
 * Safety rule: word timings are saved for an Ayah ONLY if they cover
 * exactly words 1..N of that Ayah (N = word count in DB). Otherwise only the
 * Ayah start/end is saved and the Ayah is listed in Warnings. This matters
 * because the frontend renders the `words` array instead of the plain text.
 *
 * Usage (PowerShell, project root):
 *
 *   node scripts/importTimings.js --file scripts/data/timings/002.json --surah 2 `
 *     --audioUrl "http://localhost:5000/uploads/audio/xxx.mp3" --dry
 *
 * Extra flags: --reciter "Name"  --duration 8480  --storageKey key  --verbose  --dry
 */

const fs = require("fs");
const path = require("path");

// ------------------------------------------------------------
// Pure helpers (no DB) - exported for testing
// ------------------------------------------------------------

const HAS_LETTER = /[\u0621-\u063F\u0641-\u064A\u066E-\u06D3\u06FA-\u06FF]/;
const LETTER_G = /[\u0621-\u063F\u0641-\u064A\u066E-\u06D3\u06FA-\u06FF]/g;

// Last word of a segment is usually stretched (waqf), give it more time.
const LAST_WORD_BOOST = 1.4;

const round = (n) => Math.round(Number(n) * 1000) / 1000;

function tokenizeAyah(text) {
  const tokens = String(text || "")
    .split(/\s+/)
    .filter(Boolean);
  const words = [];

  for (const token of tokens) {
    if (!HAS_LETTER.test(token) && words.length > 0) {
      words[words.length - 1] += ` ${token}`;
    } else {
      words.push(token);
    }
  }

  return words;
}

function parseRef(ref) {
  const parts = String(ref || "")
    .split(":")
    .map((n) => Number(n));
  if (parts.length !== 3 || !parts.every(Number.isInteger)) return null;
  return { surah: parts[0], ayah: parts[1], word: parts[2] };
}

function letterWeight(word) {
  const count = (String(word).match(LETTER_G) || []).length;
  return Math.max(1, count);
}

function makeSpanTracker() {
  const spans = new Map();
  const touch = (ayah, startTime, endTime) => {
    const s = spans.get(ayah);
    if (!s) {
      spans.set(ayah, { startTime, endTime });
    } else {
      s.startTime = Math.min(s.startTime, startTime);
      s.endTime = Math.max(s.endTime, endTime);
    }
  };
  return { spans, touch };
}

/**
 * Segment format -> words with estimated times.
 * getTokens(ayahNumber) returns the word tokens of that ayah (or null).
 */
function buildFromSegments(segments, surahNumber, getTokens) {
  const ayahWords = new Map();
  const { spans, touch } = makeSpanTracker();
  const specials = [];
  const problems = [];

  for (const seg of segments) {
    const label = `Segment ${seg.segment}`;
    const from = Number(seg.time_from);
    const to = Number(seg.time_to);
    const hasRefs = Boolean(seg.ref_from && seg.ref_to);

    if (hasRefs) {
      if (seg.error) problems.push(`${label}: aligner error: ${seg.error}`);
      if (seg.has_missing_words) problems.push(`${label}: has missing words`);
      if (seg.has_repeated_words) problems.push(`${label}: has repeated words`);
      if (Number(seg.confidence) < 0.9) {
        problems.push(`${label}: low confidence (${seg.confidence})`);
      }
    }

    // Isti'adha / Basmala style segments (or unmatched audio) without refs
    if (!hasRefs) {
      specials.push({
        type:
          seg.special_type || (seg.error ? "unmatched" : seg.kind || "special"),
        startTime: round(from),
        endTime: round(to),
      });
      continue;
    }

    const a = parseRef(seg.ref_from);
    const b = parseRef(seg.ref_to);

    if (!a || !b || !(to > from)) {
      problems.push(`${label}: invalid refs or time range, skipped`);
      continue;
    }

    if (a.surah !== surahNumber || b.surah !== surahNumber) {
      problems.push(`${label}: refs belong to another Surah, skipped`);
      continue;
    }

    const items = [];
    let broken = false;

    for (let ayah = a.ayah; ayah <= b.ayah; ayah += 1) {
      const tokens = getTokens(ayah);
      if (!tokens) {
        problems.push(`${label}: Ayah ${ayah} not found in DB, skipped`);
        broken = true;
        break;
      }

      const fromWord = ayah === a.ayah ? a.word : 1;
      const toWord = ayah === b.ayah ? b.word : tokens.length;

      if (toWord > tokens.length || fromWord < 1 || fromWord > toWord) {
        problems.push(
          `${label}: Ayah ${ayah} word range ${fromWord}-${toWord} does not fit DB (${tokens.length} words)`,
        );
        broken = true;
        break;
      }

      for (let w = fromWord; w <= toWord; w += 1) {
        items.push({ ayah, position: w, text: tokens[w - 1] });
      }
    }

    if (broken) {
      // Ayah-level timing is still known when the segment is inside one ayah
      if (a.ayah === b.ayah) touch(a.ayah, round(from), round(to));
      continue;
    }

    const weights = items.map((it, i) => {
      const base = letterWeight(it.text);
      return i === items.length - 1 ? base * LAST_WORD_BOOST : base;
    });
    const total = weights.reduce((s, x) => s + x, 0);
    const duration = to - from;

    let cursor = from;
    items.forEach((it, i) => {
      const start = cursor;
      const end =
        i === items.length - 1 ? to : cursor + (weights[i] / total) * duration;
      cursor = end;

      if (!ayahWords.has(it.ayah)) ayahWords.set(it.ayah, []);
      ayahWords.get(it.ayah).push({
        position: it.position,
        text: it.text,
        startTime: round(start),
        endTime: round(end),
      });
      touch(it.ayah, round(start), round(end));
    });
  }

  for (const list of ayahWords.values()) {
    list.sort((x, y) => x.position - y.position);
  }

  return { ayahWords, spans, specials, problems };
}

/**
 * Exact word format -> words (text taken from DB tokens).
 */
function buildFromWordTimings(wordTimings, surahNumber, getTokens) {
  const ayahWords = new Map();
  const { spans, touch } = makeSpanTracker();
  const specials = [];
  const problems = [];
  const grouped = new Map();
  const bismillah = [];

  for (const item of wordTimings) {
    const ref = parseRef(item.location);
    if (!ref) continue;

    if (ref.surah === 0 && ref.ayah === 0) {
      bismillah.push(item);
      continue;
    }
    if (ref.surah !== surahNumber) continue;

    if (!grouped.has(ref.ayah)) grouped.set(ref.ayah, []);
    grouped.get(ref.ayah).push({
      word: ref.word,
      startTime: round(item.startTime),
      endTime: round(item.endTime),
    });
  }

  if (bismillah.length) {
    specials.push({
      type: "Bismillah",
      startTime: round(bismillah[0].startTime),
      endTime: round(bismillah[bismillah.length - 1].endTime),
    });
  }

  for (const [ayah, list] of grouped) {
    list.sort((x, y) => x.word - y.word);

    let prevEnd = 0;
    let bad = false;
    for (const it of list) {
      if (it.startTime < prevEnd) it.startTime = prevEnd;
      if (it.endTime <= it.startTime) {
        bad = true;
        break;
      }
      prevEnd = it.endTime;
    }
    if (bad) {
      problems.push(`Ayah ${ayah}: invalid word time range, skipped`);
      continue;
    }

    const tokens = getTokens(ayah);
    ayahWords.set(
      ayah,
      list.map((it) => ({
        position: it.word,
        text: tokens ? tokens[it.word - 1] || "" : "",
        startTime: it.startTime,
        endTime: it.endTime,
      })),
    );
    touch(ayah, list[0].startTime, list[list.length - 1].endTime);
  }

  return { ayahWords, spans, specials, problems };
}

/**
 * Validate against DB and decide what to save for each Ayah.
 * words are kept ONLY when they are exactly positions 1..N (N = DB word count).
 */
function finalizeAyahs(ayahWords, spans, getTokens) {
  const out = new Map();
  const problems = [];
  const repeated = [];
  const keys = new Set([...ayahWords.keys(), ...spans.keys()]);

  let prevEnd = null;

  for (const n of [...keys].sort((x, y) => x - y)) {
    const tokens = getTokens(n);
    if (!tokens) {
      problems.push(`Ayah ${n}: not found in DB, skipped`);
      continue;
    }

    const raw = ayahWords.get(n) || [];

    // One entry per word position. If the reciter repeated words
    // (same position timed twice), the LAST pass is used.
    const byPosition = new Map();
    let duplicates = 0;
    for (const w of raw) {
      const existing = byPosition.get(w.position);
      if (existing) duplicates += 1;
      if (!existing || w.startTime >= existing.startTime)
        byPosition.set(w.position, w);
    }

    const missing = [];
    for (let p = 1; p <= tokens.length; p += 1) {
      if (!byPosition.has(p)) missing.push(p);
    }
    const extra = [...byPosition.keys()].some(
      (p) => p < 1 || p > tokens.length,
    );

    let words = [];

    if (raw.length) {
      if (missing.length || extra) {
        const list =
          missing.slice(0, 5).join(", ") + (missing.length > 5 ? ", ..." : "");
        problems.push(
          `Ayah ${n}: no timing for word(s) ${list || "?"} (${tokens.length - missing.length} of ${tokens.length} timed). Saved Ayah start/end only.`,
        );
      } else {
        const candidate = [...byPosition.keys()]
          .sort((x, y) => x - y)
          .map((p) => byPosition.get(p));

        const monotonic = candidate.every(
          (w, i) => i === 0 || w.startTime >= candidate[i - 1].endTime - 0.001,
        );
        const hasText = candidate.every((w) => w.text);

        if (!monotonic) {
          problems.push(
            `Ayah ${n}: repeated words overlap in time. Saved Ayah start/end only.`,
          );
        } else if (!hasText) {
          problems.push(
            `Ayah ${n}: word text missing. Saved Ayah start/end only.`,
          );
        } else {
          words = candidate.map((w, i) => ({
            position: i + 1,
            text: w.text,
            startTime: w.startTime,
            endTime: w.endTime,
          }));
          if (duplicates) repeated.push(n);
        }
      }
    }

    const span = spans.get(n);
    if (!span) continue;

    const startTime = round(span.startTime);
    const endTime = round(span.endTime);

    if (prevEnd !== null && startTime < prevEnd - 0.05) {
      problems.push(
        `Ayah ${n}: starts at ${startTime}s before previous Ayah ended (${prevEnd}s)`,
      );
    }
    prevEnd = Math.max(prevEnd ?? 0, endTime);

    out.set(n, { startTime, endTime, words });
  }

  return { ayahs: out, problems, repeated };
}

// ------------------------------------------------------------
// CLI
// ------------------------------------------------------------

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

function fail(message) {
  console.error(`\nERROR: ${message}\n`);
  process.exit(1);
}

async function main() {
  require("dotenv").config();
  const mongoose = require("mongoose");
  const Surah = require("../src/models/Surah"); // adjust path if needed
  const Ayah = require("../src/models/Ayah"); // adjust path if needed

  const args = parseArgs(process.argv.slice(2));

  if (!args.file) fail("--file is required");
  if (!args.surah) fail("--surah is required (1-114)");
  if (!args.audioUrl) fail("--audioUrl is required");

  const SURAH_NUMBER = Number(args.surah);
  if (
    !Number.isInteger(SURAH_NUMBER) ||
    SURAH_NUMBER < 1 ||
    SURAH_NUMBER > 114
  ) {
    fail("--surah must be a number between 1 and 114");
  }

  const DRY = Boolean(args.dry);

  const filePath = path.resolve(args.file);
  if (!fs.existsSync(filePath)) fail(`File not found: ${filePath}`);

  const json = JSON.parse(fs.readFileSync(filePath, "utf8"));

  await mongoose.connect(process.env.MONGODB_URI);

  const surah = await Surah.findOne({ number: SURAH_NUMBER });
  if (!surah)
    fail(`Surah ${SURAH_NUMBER} not found in DB. Run the seed first.`);

  const dbAyahs = await Ayah.find({ surahId: surah._id }).lean();
  const dbByNumber = new Map(dbAyahs.map((a) => [a.ayahNumber, a]));
  const getTokens = (n) => {
    const ayah = dbByNumber.get(n);
    return ayah ? tokenizeAyah(ayah.arabicText) : null;
  };

  let built;
  let mode;

  if (Array.isArray(json.segments)) {
    mode = "segments (word times ESTIMATED)";
    built = buildFromSegments(json.segments, SURAH_NUMBER, getTokens);
  } else if (Array.isArray(json.wordTimings)) {
    mode = "wordTimings (exact)";
    built = buildFromWordTimings(json.wordTimings, SURAH_NUMBER, getTokens);
  } else {
    fail("JSON has neither 'segments' nor 'wordTimings'");
  }

  const { ayahWords, spans, specials } = built;
  const final = finalizeAyahs(ayahWords, spans, getTokens);
  const problems = [...built.problems, ...final.problems];

  const ops = [];
  let withWords = 0;

  for (const [n, data] of final.ayahs) {
    const dbAyah = dbByNumber.get(n);
    if (!dbAyah) continue;
    if (data.words.length) withWords += 1;

    ops.push({
      updateOne: {
        filter: { _id: dbAyah._id },
        update: {
          $set: {
            startTime: data.startTime,
            endTime: data.endTime,
            words: data.words,
          },
        },
      },
    });
  }

  const surahSet = {
    "audio.url": String(args.audioUrl),
    "audio.storageKey": args.storageKey ? String(args.storageKey) : null,
    "audio.duration": args.duration ? Number(args.duration) : null,
    "audio.reciter": args.reciter ? String(args.reciter) : null,
  };

  for (const s of specials) {
    const t = String(s.type).toLowerCase();
    const key = /basmal|bismill/.test(t)
      ? "metadata.bismillahTiming"
      : /adha/.test(t)
        ? "metadata.istiadhaTiming"
        : null;
    if (key) surahSet[key] = { startTime: s.startTime, endTime: s.endTime };
  }

  console.log("\n=== SUMMARY ===");
  console.log(`Format: ${mode}`);
  console.log(`Surah: ${SURAH_NUMBER}`);
  console.log(`Ayahs to update: ${ops.length} of ${dbAyahs.length} in DB`);
  console.log(`  with word timing: ${withWords}`);
  console.log(`  ayah timing only: ${ops.length - withWords}`);
  if (final.repeated.length) {
    console.log(
      `Repeated words fixed (last pass used) in ${final.repeated.length} ayahs: ${final.repeated.join(", ")}`,
    );
  }
  console.log(
    `Special segments: ${
      specials
        .map((s) => `${s.type} (${s.startTime}s-${s.endTime}s)`)
        .join(", ") || "none"
    }`,
  );

  if (args.verbose) {
    console.log("\nAyah timings:");
    for (const [n, d] of final.ayahs) {
      console.log(
        `  Ayah ${n}: ${d.startTime}s -> ${d.endTime}s (${d.words.length || "no"} words)`,
      );
    }
  }

  if (problems.length) {
    console.log("\nWarnings:");
    problems.forEach((p) => console.log(` - ${p}`));
  }

  if (DRY) {
    console.log("\nDRY RUN: nothing was written.");
    await mongoose.disconnect();
    return;
  }

  if (ops.length) await Ayah.bulkWrite(ops);
  await Surah.updateOne({ _id: surah._id }, { $set: surahSet });

  console.log("\nDone. Database updated.");
  await mongoose.disconnect();
}

module.exports = {
  tokenizeAyah,
  buildFromSegments,
  buildFromWordTimings,
  finalizeAyahs,
};

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
