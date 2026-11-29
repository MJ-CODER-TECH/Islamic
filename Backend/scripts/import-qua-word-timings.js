"use strict";

require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const Ayah = require("../src/models/Ayah");
const Surah = require("../src/models/Surah");

const JSON_FILE = path.join(
  __dirname,
  "../quran-word-timings-first-7-segments.json",
);

const LIVE_MODE = process.argv.includes("--live");

/**
 * ============================================================
 * ARABIC NORMALIZATION - MATCHING ONLY
 * ============================================================
 *
 * Original Quran Arabic text is never modified.
 * This function is used only to compare QUA and database text.
 */
function normalizeArabic(value = "") {
  return (
    String(value)
      .normalize("NFC")
      // Remove invisible formatting characters
      .replace(/[\u200B-\u200F\uFEFF]/g, "")
      // Remove Quran annotation/private-use characters
      .replace(/[\uE000-\uF8FF]/g, "")
      // Normalize dotless Arabic letter with hamza below
      .replace(/\u066E[\u064B-\u065F]*/g, (match) =>
        match.includes("\u0655") ? "\u0626" : match,
      )
      // Normalize Arabic letter variants
      .replace(/[أإآٱ]/g, "ا")
      .replace(/[ىی]/g, "ي")
      .replace(/[کڪ]/g, "ك") // Remove harakaat and Quranic marks
      .replace(
        /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g,
        "",
      )
      // Remove tatweel
      .replace(/\u0640/g, "")
      // Keep Arabic letters and digits only
      .replace(/[^\u0621-\u063A\u0641-\u064A\u0660-\u0669]/g, "")
      .trim()
  );
}

/**
 * ============================================================
 * LOCATION PARSER
 * ============================================================
 */

function parseLocation(location) {
  const match = String(location || "").match(/^(\d+):(\d+):(\d+)$/);

  if (!match) return null;

  const surahNumber = Number(match[1]);
  const ayahNumber = Number(match[2]);
  const position = Number(match[3]);

  if (surahNumber < 1 || surahNumber > 114 || ayahNumber < 1 || position < 1) {
    return null;
  }

  return {
    surahNumber,
    ayahNumber,
    position,
  };
}

/**
 * ============================================================
 * NUMBER AND TIMING VALIDATION
 * ============================================================
 */

function validNumber(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value))
  );
}

function validateTiming(startTime, endTime) {
  return (
    validNumber(startTime) &&
    validNumber(endTime) &&
    Number(startTime) >= 0 &&
    Number(endTime) > Number(startTime)
  );
}

/**
 * ============================================================
 * EXTRACT ORIGINAL QUA TIMINGS
 * ============================================================
 */

function extractTimings(data) {
  if (!Array.isArray(data.segments)) {
    throw new Error(
      "Original QUA response required. JSON must contain segments, time_from, matched_text and words. Flattened wordTimings alone is insufficient.",
    );
  }

  const timingsByAyah = new Map();

  let ignored = 0;
  let invalid = 0;

  for (const segment of data.segments) {
    if (segment.kind !== "quran") {
      ignored += Array.isArray(segment.words) ? segment.words.length : 0;
      continue;
    }

    if (
      segment.has_missing_words ||
      segment.has_repeated_words ||
      !Array.isArray(segment.words) ||
      segment.words.length === 0 ||
      !validNumber(segment.time_from) ||
      typeof segment.matched_text !== "string"
    ) {
      invalid++;
      console.log("INVALID QUA SEGMENT:", segment.segment);
      continue;
    }

    const matchedTokens = segment.matched_text
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (matchedTokens.length !== segment.words.length) {
      invalid++;

      console.log(
        "SEGMENT TOKEN COUNT MISMATCH:",
        segment.segment,
        "matched_text:",
        matchedTokens.length,
        "timings:",
        segment.words.length,
      );

      continue;
    }

    for (let i = 0; i < segment.words.length; i++) {
      const entry = segment.words[i];

      const location = parseLocation(entry?.location);

      if (!location) {
        ignored++;
        continue;
      }

      if (!validateTiming(entry?.start, entry?.end)) {
        invalid++;
        console.log("INVALID TIMING:", entry.location, entry);
        continue;
      }

      const startTime = Number(segment.time_from) + Number(entry.start);
      const endTime = Number(segment.time_from) + Number(entry.end);

      if (!validateTiming(startTime, endTime)) {
        invalid++;

        console.log(
          "INVALID GLOBAL TIMING:",
          entry.location,
          startTime,
          endTime,
        );

        continue;
      }

      const key = `${location.surahNumber}:${location.ayahNumber}`;

      if (!timingsByAyah.has(key)) {
        timingsByAyah.set(key, []);
      }

      timingsByAyah.get(key).push({
        position: location.position,
        startTime,
        endTime,
        quaText: matchedTokens[i],
      });
    }
  }

  return {
    timingsByAyah,
    ignored,
    invalid,
  };
}

/**
 * ============================================================
 * ARABIC WORD ALIGNMENT
 * ============================================================
 */

function alignArabicWords(databaseWords, quaTimings, key) {
  const result = [];

  let dbIndex = 0;

  for (const timing of quaTimings) {
    const quaNormalized = normalizeArabic(timing.quaText);

    if (!quaNormalized) {
      throw new Error(`Empty QUA Arabic token at ${key}:${timing.position}`);
    }

    const groupedWords = [];
    let combined = "";

    while (
      dbIndex < databaseWords.length &&
      combined.length < quaNormalized.length
    ) {
      const currentWord = databaseWords[dbIndex];
      const normalizedWord = normalizeArabic(currentWord);

      if (!normalizedWord) {
        throw new Error(`Empty database Arabic word in ${key}`);
      }

      combined += normalizedWord;
      groupedWords.push(currentWord);
      dbIndex++;

      if (!quaNormalized.startsWith(combined)) {
        throw new Error(
          `Arabic mismatch in ${key}, QUA position ${timing.position}. ` +
            `QUA="${timing.quaText}", DB group="${groupedWords.join(" ")}", ` +
            `Normalized QUA="${quaNormalized}", Normalized DB="${combined}"`,
        );
      }
    }

    if (combined !== quaNormalized) {
      throw new Error(
        `Arabic mismatch in ${key}, QUA position ${timing.position}. ` +
          `QUA="${timing.quaText}", DB group="${groupedWords.join(" ")}", ` +
          `Normalized QUA="${quaNormalized}", Normalized DB="${combined}"`,
      );
    }

    result.push({
      position: timing.position,
      text: groupedWords.join(" "),
      startTime: timing.startTime,
      endTime: timing.endTime,
    });
  }

  if (dbIndex !== databaseWords.length) {
    throw new Error(
      `Unmatched database words in ${key}. ` +
        `Matched ${dbIndex}/${databaseWords.length}`,
    );
  }

  return result;
}

/**
 * ============================================================
 * MAIN IMPORTER
 * ============================================================
 */

async function main() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI missing in environment variables.");
  }

  if (!fs.existsSync(JSON_FILE)) {
    throw new Error(`JSON file not found: ${JSON_FILE}`);
  }

  const data = JSON.parse(fs.readFileSync(JSON_FILE, "utf8"));

  if (!data.audio_id) {
    throw new Error("QUA audio_id missing.");
  }

  if (!Array.isArray(data.segments)) {
    throw new Error("Original QUA segments missing.");
  }

  await mongoose.connect(mongoUri);

  try {
    console.log("\n==================================");
    console.log(" QUA WORD TIMING IMPORTER");
    console.log("==================================");

    console.log("Audio ID:", data.audio_id);
    console.log("Mode:", LIVE_MODE ? "LIVE IMPORT" : "DRY RUN");

    const { timingsByAyah, ignored, invalid } = extractTimings(data);

    const surahNumbers = [
      ...new Set(
        [...timingsByAyah.keys()].map((key) => Number(key.split(":")[0])),
      ),
    ];

    const surahs = await Surah.find({
      number: { $in: surahNumbers },
    }).lean();

    const surahMap = new Map(surahs.map((surah) => [surah.number, surah]));

    const operations = [];

    let matched = 0;
    let skipped = 0;

    for (const [key, wordTimings] of timingsByAyah) {
      try {
        const [surahNumber, ayahNumber] = key.split(":").map(Number);

        const surah = surahMap.get(surahNumber);

        if (!surah) {
          throw new Error(`SURAH NOT FOUND: ${surahNumber}`);
        }

        const ayah = await Ayah.findOne({
          surahId: surah._id,
          ayahNumber,
        }).lean();

        if (!ayah) {
          throw new Error(`AYAH NOT FOUND: ${key}`);
        }

        if (typeof ayah.arabicText !== "string" || !ayah.arabicText.trim()) {
          throw new Error(`DATABASE ARABIC TEXT MISSING: ${key}`);
        }

        wordTimings.sort((a, b) => a.position - b.position);

        const positionsValid = wordTimings.every(
          (word, index) => word.position === index + 1,
        );

        if (!positionsValid) {
          throw new Error(`NON-SEQUENTIAL OR DUPLICATE POSITIONS: ${key}`);
        }

        const arabicWords = ayah.arabicText.trim().split(/\s+/).filter(Boolean);

        const words = alignArabicWords(arabicWords, wordTimings, key);

        // Timestamp validation
        let previousEnd = -1;

        for (const word of words) {
          if (word.startTime < previousEnd || word.endTime <= word.startTime) {
            throw new Error(`OVERLAPPING WORD TIMINGS: ${key}`);
          }

          previousEnd = word.endTime;
        }

        const ayahStart = words[0].startTime;
        const ayahEnd = words[words.length - 1].endTime;

        if (!validateTiming(ayahStart, ayahEnd)) {
          throw new Error(`INVALID AYAH TIMING: ${key}`);
        }

        // Only timing fields are updated.
        const update = {
          startTime: ayahStart,
          endTime: ayahEnd,
          words,
        };

        console.log(
          `${LIVE_MODE ? "[READY]" : "[DRY]"} ${key}`,
          `Words: ${words.length}`,
          `Start: ${ayahStart.toFixed(3)}`,
          `End: ${ayahEnd.toFixed(3)}`,
        );

        if (!LIVE_MODE) {
          for (const word of words) {
            console.log(
              `  ${word.position}. ${word.text} ` +
                `[${word.startTime.toFixed(3)} - ${word.endTime.toFixed(3)}]`,
            );
          }
        }

        if (LIVE_MODE) {
          operations.push({
            updateOne: {
              filter: {
                _id: ayah._id,
                surahId: surah._id,
                ayahNumber,
              },
              update: {
                $set: update,
              },
            },
          });
        }

        matched++;
      } catch (error) {
        skipped++;
        console.log("SKIPPED:", key, "-", error.message);
      }
    }

    // Database bulk write
    let modified = 0;

    if (LIVE_MODE && operations.length > 0) {
      const result = await Ayah.bulkWrite(operations, {
        ordered: false,
      });

      modified = result.modifiedCount;
    }

    // Summary
    console.log("\n==================================");
    console.log(" IMPORT SUMMARY");
    console.log("==================================");

    console.log("Total QUA segments:", data.segments.length);
    console.log("Ayahs processed:", timingsByAyah.size);
    console.log("Matched Ayahs:", matched);
    console.log("Skipped Ayahs:", skipped);
    console.log("Ignored locations:", ignored);
    console.log("Invalid entries/segments:", invalid);
    console.log("Database updates:", modified);
    console.log("Mode:", LIVE_MODE ? "LIVE IMPORT" : "DRY RUN ONLY");

    console.log("==================================\n");
  } finally {
    await mongoose.disconnect();
  }
}

/**
 * ============================================================
 * ERROR HANDLING
 * ============================================================
 */

main().catch(async (error) => {
  console.error("\nIMPORT FAILED:", error);

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exitCode = 1;
});
