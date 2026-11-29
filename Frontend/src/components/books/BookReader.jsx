import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "pdfjs-dist/web/pdf_viewer.css";
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Volume2,
} from "lucide-react";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const SPREAD_MIN_WIDTH = 760;

const LANG_TAGS = {
  en: "en-US",
  ur: "ur-PK",
  ar: "ar-SA",
  hi: "hi-IN",
  fa: "fa-IR",
};
const LANG_NAMES = {
  en: "English",
  ur: "Urdu",
  ar: "Arabic",
  hi: "Hindi",
  fa: "Persian",
};

const WORD_CHAR = /[\p{L}\p{M}\p{N}'’\u200c\u200d]/u;

const CSS = `
@keyframes reader-next {
  from { opacity: 0; transform: translateX(calc(var(--dx) * 36px)) rotateY(calc(var(--dx) * -6deg)); }
  to   { opacity: 1; transform: none; }
}
@keyframes reader-prev {
  from { opacity: 0; transform: translateX(calc(var(--dx) * -36px)) rotateY(calc(var(--dx) * 6deg)); }
  to   { opacity: 1; transform: none; }
}
.reader-anim-next { animation: reader-next .38s ease-out; }
.reader-anim-prev { animation: reader-prev .38s ease-out; }
.reader-text span { cursor: pointer; }
@media (prefers-reduced-motion: reduce) {
  .reader-anim-next, .reader-anim-prev { animation: none; }
}
`;

/* ------------------------------------------------------------------ */
/* Find the word under a screen point inside a text layer              */
/* ------------------------------------------------------------------ */

const caretFromPoint = (x, y) => {
  if (document.caretPositionFromPoint) {
    const position = document.caretPositionFromPoint(x, y);
    return position
      ? { node: position.offsetNode, offset: position.offset }
      : null;
  }

  if (document.caretRangeFromPoint) {
    const range = document.caretRangeFromPoint(x, y);
    return range
      ? { node: range.startContainer, offset: range.startOffset }
      : null;
  }

  return null;
};

const wordAtPoint = (container, x, y) => {
  if (!container) return null;

  const caret = caretFromPoint(x, y);

  if (!caret || caret.node?.nodeType !== Node.TEXT_NODE) return null;
  if (!container.contains(caret.node)) return null;

  const text = caret.node.textContent || "";

  let start = Math.min(caret.offset, text.length);
  let end = start;

  while (start > 0 && WORD_CHAR.test(text[start - 1])) start -= 1;
  while (end < text.length && WORD_CHAR.test(text[end])) end += 1;

  if (start === end) return null;

  const range = document.createRange();
  range.setStart(caret.node, start);
  range.setEnd(caret.node, end);

  // The caret API returns the NEAREST position, so make sure the click
  // really landed on the word and not on empty paper beside it.
  const rects = Array.from(range.getClientRects());

  const hit = rects.some(
    (r) =>
      x >= r.left - 2 &&
      x <= r.right + 2 &&
      y >= r.top - 2 &&
      y <= r.bottom + 2,
  );

  if (!hit) return null;

  return { word: text.slice(start, end), rects };
};

/* ------------------------------------------------------------------ */
/* One PDF page: canvas + invisible text layer + word highlight        */
/* ------------------------------------------------------------------ */

function PdfPage({
  pdf,
  pageNumber,
  width,
  height,
  side,
  wordsEnabled,
  onWord,
  onTurn,
  ignoreClick,
}) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const textRef = useRef(null);

  const [drawn, setDrawn] = useState(false);
  const [marks, setMarks] = useState([]);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!pdf || !pageNumber || !width) return undefined;

    let cancelled = false;
    let renderTask = null;
    let textLayer = null;

    (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        const base = page.getViewport({ scale: 1 });
        const cssScale = width / base.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: cssScale * dpr });
        const cssViewport = page.getViewport({ scale: cssScale });

        // draw off-screen first so the previous page never flashes blank
        const off = document.createElement("canvas");
        off.width = Math.floor(viewport.width);
        off.height = Math.floor(viewport.height);

        renderTask = page.render({
          canvasContext: off.getContext("2d"),
          viewport,
        });
        await renderTask.promise;
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = off.width;
        canvas.height = off.height;
        canvas.getContext("2d").drawImage(off, 0, 0);

        setScale(cssScale);
        setMarks([]);
        setDrawn(true);

        // invisible, clickable text on top of the canvas
        const container = textRef.current;

        if (container) {
          container.replaceChildren();

          textLayer = new pdfjsLib.TextLayer({
            textContentSource: page.streamTextContent(),
            container,
            viewport: cssViewport,
          });

          await textLayer.render();
        }
      } catch (error) {
        if (error?.name !== "RenderingCancelledException") {
          console.warn("[BookReader] page render failed:", error);
        }
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
      textLayer?.cancel();
    };
  }, [pdf, pageNumber, width]);

  const handleClick = (event) => {
    if (ignoreClick?.()) return;

    if (wordsEnabled && pageNumber) {
      const hit = wordAtPoint(textRef.current, event.clientX, event.clientY);

      if (hit) {
        const box = boxRef.current.getBoundingClientRect();

        setMarks(
          hit.rects.map((r) => ({
            left: r.left - box.left - 2,
            top: r.top - box.top - 1,
            width: r.width + 4,
            height: r.height + 2,
          })),
        );

        onWord?.(hit.word, () => setMarks([]));
        return;
      }
    }

    onTurn?.();
  };

  const isLeft = side === "left";

  return (
    <div
      ref={boxRef}
      onClick={handleClick}
      className="relative cursor-pointer overflow-hidden bg-white"
      style={{ width, height }}
    >
      {pageNumber ? (
        <>
          <canvas
            ref={canvasRef}
            className="block h-full w-full object-contain"
          />

          <div
            ref={textRef}
            className="textLayer reader-text"
            style={{
              "--scale-factor": scale,
              "--total-scale-factor": scale,
              "--user-unit": 1,
            }}
          />

          {marks.map((mark, index) => (
            <span
              key={index}
              aria-hidden
              className="pointer-events-none absolute z-10 rounded bg-[#d4b25f]/50 ring-1 ring-[#a8832f]/60"
              style={mark}
            />
          ))}

          {!drawn && (
            <div className="absolute inset-0 grid place-items-center text-xs text-[#7b8a82]">
              Loading page…
            </div>
          )}
        </>
      ) : null}

      {/* paper curve near the spine */}
      <span
        className={`pointer-events-none absolute inset-y-0 z-10 w-10 ${
          isLeft
            ? "right-0 bg-gradient-to-l from-black/15 to-transparent"
            : "left-0 bg-gradient-to-r from-black/15 to-transparent"
        }`}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reader                                                              */
/* ------------------------------------------------------------------ */

/**
 * props:
 *  url          - PDF url
 *  title        - for accessibility
 *  lang         - book language code (en | ur | ar | hi ...) used for the voice
 *  rtl          - open the book right-to-left (Urdu / Arabic)
 *  wordAudioUrl - OPTIONAL (word, lang) => url | null. If it returns a url, that
 *                 recorded audio is played; otherwise the device voice is used.
 */
export default function BookReader({
  url,
  title = "Book",
  lang = "en",
  rtl: rtlDefault = false,
  wordAudioUrl,
}) {
  const wrapperRef = useRef(null);
  const stageRef = useRef(null);
  const swipeStart = useRef(null);
  const didSwipe = useRef(false);

  const [pdf, setPdf] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [ratio, setRatio] = useState(1.414);
  const [status, setStatus] = useState("loading");

  const [page, setPage] = useState(1);
  const [dir, setDir] = useState("next");
  const [animKey, setAnimKey] = useState(0);

  const [stageW, setStageW] = useState(0);
  const [rtl, setRtl] = useState(rtlDefault);
  const [fullscreen, setFullscreen] = useState(false);

  const [wordsEnabled, setWordsEnabled] = useState(true);
  const [notice, setNotice] = useState("");

  // ---------- load the PDF ----------
  useEffect(() => {
    let cancelled = false;

    setStatus("loading");
    setPdf(null);
    setPage(1);

    const task = pdfjsLib.getDocument({ url });

    task.promise
      .then(async (doc) => {
        const first = await doc.getPage(1);
        if (cancelled) return;

        const viewport = first.getViewport({ scale: 1 });

        setRatio(viewport.height / viewport.width);
        setNumPages(doc.numPages);
        setPdf(doc);
        setStatus("ready");
      })
      .catch((error) => {
        console.warn("[BookReader] could not open PDF:", error);
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      task.destroy();
    };
  }, [url]);

  // ---------- measure the available width ----------
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const observer = new ResizeObserver(([entry]) =>
      setStageW(Math.floor(entry.contentRect.width)),
    );

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  // ---------- fullscreen state ----------
  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener("fullscreenchange", onChange);

    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // ---------- notices fade away; speech stops when leaving ----------
  useEffect(() => {
    if (!notice) return undefined;

    const timer = setTimeout(() => setNotice(""), 6000);

    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      wrapperRef.current?.requestFullscreen?.();
    }
  };

  // ---------- say a word ----------
  const speakWord = (word, done) => {
    const finish = () => done?.();

    // 1) recorded audio, if the app can supply it
    const recorded = wordAudioUrl?.(word, lang);

    if (recorded) {
      const audio = new Audio(recorded);
      audio.onended = finish;
      audio.onerror = finish;
      audio.play().catch(finish);
      return;
    }

    // 2) the device's own voice
    const synth = window.speechSynthesis;

    if (!synth) {
      setNotice("This browser cannot read words aloud.");
      finish();
      return;
    }

    const tag = LANG_TAGS[lang] || lang || "en-US";
    const prefix = tag.split("-")[0].toLowerCase();
    const voices = synth.getVoices();

    if (
      voices.length &&
      !voices.some((v) => v.lang.toLowerCase().startsWith(prefix))
    ) {
      setNotice(
        `No ${LANG_NAMES[prefix] || tag} voice is installed on this device. ` +
          "Try Microsoft Edge, Safari, or an Android phone.",
      );
      finish();
      return;
    }

    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = tag;
    utterance.rate = 0.85;
    utterance.onend = finish;
    utterance.onerror = finish;

    synth.speak(utterance);
  };

  // ---------- layout maths ----------
  const spread = stageW >= SPREAD_MIN_WIDTH;

  const maxHeight =
    (typeof window !== "undefined" ? window.innerHeight : 800) *
    (fullscreen ? 0.78 : 0.76);

  let pageW = spread
    ? Math.floor(Math.min(stageW, 1000) / 2)
    : Math.min(stageW, 520);

  pageW = Math.max(160, Math.min(pageW, Math.floor(maxHeight / ratio)));

  const pageH = Math.floor(pageW * ratio);

  // Spread: page 1 sits alone, then pairs (2,3) (4,5) ...
  const lo = page === 1 ? 0 : page % 2 === 0 ? page : page - 1;
  const hi = lo + 1;

  const canPrev = spread ? lo > 0 : page > 1;
  const canNext = spread ? hi < numPages : page < numPages;

  const turnTo = (target) => {
    const next = Math.min(Math.max(1, target), numPages);

    if (next === page) return;

    setDir(next > page ? "next" : "prev");
    setAnimKey((k) => k + 1);
    setPage(next);
  };

  const goNext = () => canNext && turnTo(spread ? hi + 1 : page + 1);
  const goPrev = () => canPrev && turnTo(spread ? lo - 1 : page - 1);

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") (rtl ? goPrev : goNext)();
    else if (event.key === "ArrowLeft") (rtl ? goNext : goPrev)();
    else if (event.key === "Home") turnTo(1);
    else if (event.key === "End") turnTo(numPages);
    else return;

    event.preventDefault();
  };

  const handlePointerDown = (event) => {
    swipeStart.current = event.clientX;
    didSwipe.current = false;
  };

  const handlePointerUp = (event) => {
    if (swipeStart.current === null) return;

    const delta = event.clientX - swipeStart.current;
    swipeStart.current = null;

    if (Math.abs(delta) < 60) return;

    // a swipe must not also count as a click on the page
    didSwipe.current = true;

    // finger moves left => forward in a left-to-right book
    const forward = rtl ? delta > 0 : delta < 0;

    (forward ? goNext : goPrev)();
  };

  const ignoreClick = () => {
    if (didSwipe.current) {
      didSwipe.current = false;
      return true;
    }

    return false;
  };

  // ---------- which pages are visible, left to right ----------
  const logical = spread ? [lo, hi] : [page];

  const visible = (rtl && spread ? [...logical].reverse() : logical).map((n) =>
    n >= 1 && n <= numPages ? n : null,
  );

  const label = spread
    ? [lo, hi].filter((n) => n >= 1 && n <= numPages).join("–")
    : String(page);

  // ---------- states ----------
  if (status === "error") {
    return (
      <div className="rounded-xl border border-[#d9e2db] bg-white p-8 text-center">
        <p className="font-serif text-xl text-[#10281f]">
          The reader could not open this PDF.
        </p>

        <p className="mt-2 text-sm text-[#55655d]">
          You can still open the file directly.
        </p>

        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-block rounded-lg bg-[#0f3d2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1f6b4f]"
        >
          Open PDF
        </a>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`${title} reader. Use the left and right arrow keys to turn pages.`}
      className={`rounded-2xl bg-[#0f3d2e] p-4 outline-none focus-visible:ring-2 focus-visible:ring-[#d4b25f] sm:p-8 ${
        fullscreen
          ? "flex min-h-screen flex-col justify-center rounded-none"
          : ""
      }`}
    >
      <style>{CSS}</style>

      {/* Book */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="flex touch-pan-y justify-center"
        style={{ perspective: 1400, minHeight: pageH }}
      >
        {status === "loading" ? (
          <div
            className="grid place-items-center text-sm text-white/70"
            style={{ height: pageH }}
          >
            Opening book…
          </div>
        ) : (
          <div
            key={animKey}
            className={`relative flex shadow-[0_30px_60px_-20px_rgba(0,0,0,0.65)] ${
              animKey > 0 ? `reader-anim-${dir}` : ""
            }`}
            style={{ "--dx": rtl ? -1 : 1 }}
          >
            {visible.map((num, index) => {
              const side = spread ? (index === 0 ? "left" : "right") : "single";

              // clicking the left page moves forward in an RTL book
              const forward =
                side === "left" ? rtl : side === "right" ? !rtl : false;

              return (
                <PdfPage
                  key={`${index}-${num}`}
                  pdf={pdf}
                  pageNumber={num}
                  width={pageW}
                  height={pageH}
                  side={side}
                  wordsEnabled={wordsEnabled}
                  onWord={speakWord}
                  ignoreClick={ignoreClick}
                  onTurn={
                    side === "single" ? undefined : forward ? goNext : goPrev
                  }
                />
              );
            })}

            {/* notebook binding */}
            {spread && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-3 left-1/2 z-20 w-3 -translate-x-1/2 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, #071f17 3px, transparent 3.6px) 50% 0 / 12px 26px repeat-y, linear-gradient(90deg, transparent, rgba(0,0,0,.28), transparent)",
                }}
              />
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      {status === "ready" && (
        <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center gap-3 text-white">
          <button
            type="button"
            onClick={rtl ? goNext : goPrev}
            disabled={rtl ? !canNext : !canPrev}
            aria-label={rtl ? "Next page" : "Previous page"}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronLeft size={20} />
          </button>

          <input
            type="range"
            min={1}
            max={numPages}
            value={page}
            dir={rtl ? "rtl" : "ltr"}
            onChange={(event) => turnTo(Number(event.target.value))}
            aria-label="Go to page"
            className="h-1.5 min-w-[8rem] flex-1 cursor-pointer accent-[#d4b25f]"
          />

          <button
            type="button"
            onClick={rtl ? goPrev : goNext}
            disabled={rtl ? !canPrev : !canNext}
            aria-label={rtl ? "Previous page" : "Next page"}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronRight size={20} />
          </button>

          <p className="order-last w-full text-center text-sm text-white/75 sm:order-none sm:w-auto">
            {spread ? "Pages" : "Page"} {label} of {numPages}
          </p>

          <button
            type="button"
            onClick={() => {
              setWordsEnabled((value) => !value);
              window.speechSynthesis?.cancel();
            }}
            aria-pressed={wordsEnabled}
            title="Tap a word to hear it"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              wordsEnabled
                ? "bg-[#d4b25f] text-[#0f3d2e]"
                : "bg-white/10 hover:bg-white/20"
            }`}
          >
            <Volume2 size={17} />
          </button>

          <button
            type="button"
            onClick={() => setRtl((value) => !value)}
            aria-pressed={rtl}
            title="Flip reading direction (for Urdu / Arabic books)"
            className={`grid h-10 w-10 place-items-center rounded-full transition ${
              rtl
                ? "bg-[#d4b25f] text-[#0f3d2e]"
                : "bg-white/10 hover:bg-white/20"
            }`}
          >
            <ArrowLeftRight size={17} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
          >
            {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="mx-auto mt-4 max-w-3xl rounded-lg bg-white/10 px-4 py-2.5 text-center text-sm text-white/90"
        >
          {notice}
        </p>
      )}
    </div>
  );
}
