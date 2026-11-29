import sys

if sys.platform == "win32":
    sys.stdout.reconfigure(
        encoding="utf-8",
        errors="replace",
    )
    sys.stderr.reconfigure(
        encoding="utf-8",
        errors="replace",
    )

import os
import re
import tempfile
from pathlib import Path
from typing import Any


# ============================================================
# AI TEMP / CACHE STORAGE — E DRIVE
# ============================================================
# IMPORTANT:
# Windows ka default TEMP folder aksar C: drive par hota hai.
# WhisperX / Torch / audio processing temporary files bana sakte hain.
# Agar C: full ho gaya to [Errno 28] No space left on device aata hai.
# Isliye AI ke temporary files ko E: drive par force kar rahe hain.

AI_TEMP = Path(
    r"E:\Islamic SDI Application\ai-temp"
)

AI_TEMP.mkdir(
    parents=True,
    exist_ok=True,
)

# Windows + Python temporary storage
os.environ["TEMP"] = str(AI_TEMP)
os.environ["TMP"] = str(AI_TEMP)
os.environ["TMPDIR"] = str(AI_TEMP)
tempfile.tempdir = str(AI_TEMP)

# Additional ML/library caches ko bhi E: par rakho.
AI_CACHE = Path(
    r"E:\Islamic SDI Application\ai-cache"
)

AI_CACHE.mkdir(
    parents=True,
    exist_ok=True,
)

os.environ["TORCH_HOME"] = str(
    AI_CACHE / "torch"
)
os.environ["XDG_CACHE_HOME"] = str(
    AI_CACHE
)


# ============================================================
# HUGGINGFACE / WHISPERX CACHE
# ============================================================

# IMPORTANT:
# WhisperX / faster-whisper ka large-v3 model ~3+ GB hai.
# Isko C: drive ke default HuggingFace cache mein download
# hone se rok kar E: drive par store kar rahe hain.

HF_CACHE = Path(
    r"E:\Islamic SDI Application\huggingface-cache"
)

HF_HUB_CACHE = HF_CACHE / "hub"
HF_TRANSFORMERS_CACHE = HF_CACHE / "transformers"
HF_DATASETS_CACHE = HF_CACHE / "datasets"

# Folder automatically create ho jayega.
HF_HUB_CACHE.mkdir(
    parents=True,
    exist_ok=True,
)

HF_TRANSFORMERS_CACHE.mkdir(
    parents=True,
    exist_ok=True,
)

HF_DATASETS_CACHE.mkdir(
    parents=True,
    exist_ok=True,
)

# HuggingFace cache location
os.environ["HF_HOME"] = str(HF_CACHE)
os.environ["HF_HUB_CACHE"] = str(HF_HUB_CACHE)
os.environ["HUGGINGFACE_HUB_CACHE"] = str(HF_HUB_CACHE)
os.environ["HF_DATASETS_CACHE"] = str(HF_DATASETS_CACHE)
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

# Transformers compatibility
os.environ["TRANSFORMERS_CACHE"] = str(
    HF_TRANSFORMERS_CACHE
)

# HuggingFace Xet storage ke issues avoid karne ke liye
os.environ["HF_HUB_DISABLE_XET"] = "1"


# ============================================================
# FFMPEG SHARED DLL FIX — WINDOWS
# ============================================================

# TorchCodec 0.7.0 ko FFmpeg shared DLLs chahiye.
#
# IMPORTANT:
# Ye block `import whisperx` se PEHLE hona chahiye.
#
# Current shared FFmpeg:
# E:\ffmpeg-shared\bin
#
# Is folder mein:
# avcodec-61.dll
# avdevice-61.dll
# avfilter-10.dll
# avformat-61.dll
# avutil-59.dll
# etc. available hain.

FFMPEG_BIN = Path(
    r"E:\ffmpeg-shared\bin"
)

if FFMPEG_BIN.exists():

    try:

        # Windows DLL search path mein FFmpeg shared
        # libraries explicitly add karo.
        os.add_dll_directory(
            str(FFMPEG_BIN)
        )

    except (AttributeError, FileNotFoundError):

        # Non-Windows / unsupported environments ke liye
        # silently continue.

        pass

    # Child processes / libraries ke liye PATH mein bhi add.
    os.environ["PATH"] = (
        str(FFMPEG_BIN)
        + os.pathsep
        + os.environ.get(
            "PATH",
            "",
        )
    )


# ============================================================
# IMPORTS
# ============================================================

# ============================================================
# CPU MEMORY / MKL THREAD LIMIT
# ============================================================
# IMPORTANT: set these BEFORE importing torch/whisperx.
# This prevents MKL/OpenMP from creating too many worker
# threads and exhausting RAM with large CPU models.
os.environ["OMP_NUM_THREADS"] = "4"
os.environ["MKL_NUM_THREADS"] = "4"
os.environ["OPENBLAS_NUM_THREADS"] = "4"
os.environ["NUMEXPR_NUM_THREADS"] = "4"

import requests
import torch
import whisperx

# Keep PyTorch CPU parallelism bounded.
try:
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
except RuntimeError:
    # Thread settings may already be initialized by a library.
    pass

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


# ============================================================
# APP
# ============================================================

app = FastAPI(
    title="Quran Word Timing Aligner",
    version="2.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# AI CONFIG
# ============================================================

DEVICE = (
    "cuda"
    if torch.cuda.is_available()
    else "cpu"
)

COMPUTE_TYPE = (
    "float16"
    if DEVICE == "cuda"
    else "int8"
)

MODEL_NAME = "small"


# Minimum fuzzy similarity for matching.
MIN_WORD_SIMILARITY = 0.42


# Maximum number of ASR words we are willing to look ahead
# while matching one Quran word.
MAX_LOOKAHEAD = 12


# Maximum normalized token length difference allowed
# before a candidate becomes very unlikely.
MAX_LENGTH_DIFF = 8


# ============================================================
# GLOBAL MODELS
# ============================================================

_whisper_model = None
_align_model = None
_align_metadata = None


# ============================================================
# ARABIC NORMALIZATION
# ============================================================

ARABIC_DIACRITICS = re.compile(
    r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]"
)

ARABIC_NON_TEXT = re.compile(
    r"[^\u0600-\u06FF\s]"
)


def normalize_arabic(value: str) -> str:

    """
    Normalize Arabic for matching.

    IMPORTANT:
    This is ONLY for comparison.

    We NEVER replace the actual Quran text stored in MongoDB.
    """

    value = value or ""

    # Remove tashkeel / Quranic marks
    value = ARABIC_DIACRITICS.sub(
        "",
        value,
    )

    # Tatweel
    value = value.replace(
        "ـ",
        "",
    )

    # Alif variants
    value = value.replace(
        "ٱ",
        "ا",
    )

    value = value.replace(
        "أ",
        "ا",
    )

    value = value.replace(
        "إ",
        "ا",
    )

    value = value.replace(
        "آ",
        "ا",
    )

    # Ya variants
    value = value.replace(
        "ى",
        "ي",
    )

    # Hamza variants
    value = value.replace(
        "ؤ",
        "و",
    )

    value = value.replace(
        "ئ",
        "ي",
    )

    # Remove non-Arabic punctuation/symbols
    value = ARABIC_NON_TEXT.sub(
        " ",
        value,
    )

    # Collapse whitespace
    value = re.sub(
        r"\s+",
        " ",
        value,
    )

    return value.strip()


def arabic_tokens(
    value: str,
) -> list[str]:

    """
    Convert Arabic text into normalized word tokens.
    """

    normalized = normalize_arabic(
        value
    )

    if not normalized:
        return []

    return [
        token
        for token in normalized.split()
        if token
    ]


# ============================================================
# URL NORMALIZATION
# ============================================================

def normalize_audio_url(
    url: str,
) -> str:

    """
    Handles normal URL and accidental Markdown-link format.

    Example:

        [http://localhost:5000/audio.mp3](http://localhost:5000/audio.mp3)

    becomes:

        http://localhost:5000/audio.mp3
    """

    url = str(
        url or ""
    ).strip()

    if not url:
        return ""

    # Markdown link:
    # [label](url)
    markdown_match = re.match(
        r"^\[.*?\]\((.*?)\)$",
        url,
        flags=re.DOTALL,
    )

    if markdown_match:
        url = (
            markdown_match
            .group(1)
            .strip()
        )

    # Remove accidental surrounding quotes
    url = url.strip(
        "\"'"
    )

    return url


# ============================================================
# PYDANTIC MODELS
# ============================================================

class Ayah(BaseModel):

    ayahNumber: int

    arabicText: str


class AlignRequest(BaseModel):

    audioUrl: str

    ayahs: list[Ayah]


# ============================================================
# MODEL LOADING
# ============================================================

def load_models():

    """
    Load WhisperX transcription + Arabic alignment model once.
    """

    global _whisper_model
    global _align_model
    global _align_metadata

    if _whisper_model is None:

        print("")
        print("=" * 72)
        print("[AI] Loading WhisperX")
        print("=" * 72)

        print(
            f"[AI] Model       : {MODEL_NAME}"
        )

        print(
            f"[AI] Device      : {DEVICE}"
        )

        print(
            f"[AI] Compute     : {COMPUTE_TYPE}"
        )

        print(
            "[AI] CPU threads : 4"
        )

        print(
            "[AI] Batch size  : 1"
        )

        print(
            f"[AI] HF Cache    : {HF_CACHE}"
        )

        print(
            f"[AI] AI Temp     : {AI_TEMP}"
        )

        print(
            f"[AI] AI Cache    : {AI_CACHE}"
        )

        print(
            f"[AI] FFmpeg DLLs : {FFMPEG_BIN}"
        )

        log_disk_space()

        print("=" * 72)

        _whisper_model = (
            whisperx.load_model(
                MODEL_NAME,
                DEVICE,
                compute_type=COMPUTE_TYPE,
                language="ar",
            )
        )

        print(
            "[AI] WhisperX transcription model loaded."
        )

    if _align_model is None:

        print(
            "[AI] Loading Arabic alignment model..."
        )

        (
            _align_model,
            _align_metadata,
        ) = whisperx.load_align_model(
            language_code="ar",
            device=DEVICE,
        )

        print(
            "[AI] Arabic alignment model loaded."
        )

    return (
        _whisper_model,
        _align_model,
        _align_metadata,
    )


# ============================================================
# DISK SPACE CHECK
# ============================================================

def get_free_space_gb(path: Path) -> float:
    """Return free disk space in GB for the drive containing path."""

    try:
        import shutil

        total, used, free = shutil.disk_usage(str(path))
        return free / (1024 ** 3)
    except Exception:
        return -1.0


def log_disk_space() -> None:
    """Print useful free-space information for debugging Errno 28."""

    temp_free = get_free_space_gb(AI_TEMP)
    hf_free = get_free_space_gb(HF_CACHE)

    if temp_free >= 0:
        print(
            f"[AI] E: free space : {temp_free:.2f} GB"
        )

    if hf_free >= 0 and hf_free != temp_free:
        print(
            f"[AI] HF drive free : {hf_free:.2f} GB"
        )


# ============================================================
# DOWNLOAD AUDIO
# ============================================================

def download_audio(
    url: str,
) -> Path:

    url = normalize_audio_url(
        url
    )

    if not url:
        raise ValueError(
            "audioUrl is empty."
        )

    print(
        "[AI] Downloading audio:"
    )

    print(url)

    response = requests.get(
        url,
        timeout=120,
        stream=True,
    )

    response.raise_for_status()

    suffix = (
        Path(
            url.split("?")[0]
        ).suffix
        or ".mp3"
    )

    tmp = tempfile.NamedTemporaryFile(
        delete=False,
        suffix=suffix,
        dir=str(AI_TEMP),
    )

    try:

        for chunk in response.iter_content(
            chunk_size=1024 * 1024
        ):

            if chunk:
                tmp.write(
                    chunk
                )

        tmp.close()

        path = Path(
            tmp.name
        )

        print(
            "[AI] Audio downloaded:"
        )

        print(path)

        return path

    except Exception:

        tmp.close()

        Path(
            tmp.name
        ).unlink(
            missing_ok=True
        )

        raise


# ============================================================
# STRING SIMILARITY
# ============================================================

def similarity(
    a: str,
    b: str,
) -> float:

    """
    Character similarity after Quran/Arabic normalization.
    """

    from difflib import SequenceMatcher

    a = normalize_arabic(
        a
    )

    b = normalize_arabic(
        b
    )

    if not a or not b:
        return 0.0

    return SequenceMatcher(
        None,
        a,
        b,
    ).ratio()


def token_similarity(
    target: str,
    recognized: str,
) -> float:

    target = normalize_arabic(
        target
    )

    recognized = normalize_arabic(
        recognized
    )

    if not target or not recognized:
        return 0.0

    score = similarity(
        target,
        recognized,
    )

    # Small length penalty.
    length_difference = abs(
        len(target)
        - len(recognized)
    )

    if (
        length_difference
        > MAX_LENGTH_DIFF
    ):
        score *= 0.75

    return score


# ============================================================
# ASR WORD EXTRACTION
# ============================================================

def extract_aligned_words(
    aligned_result: dict[str, Any],
) -> list[dict[str, Any]]:

    words = []

    for segment in aligned_result.get(
        "segments",
        [],
    ):

        segment_words = (
            segment.get(
                "words",
                [],
            )
        )

        for word in segment_words:

            raw_text = (
                word.get("word")
                or word.get("text")
                or ""
            )

            start = word.get(
                "start"
            )

            end = word.get(
                "end"
            )

            if not raw_text:
                continue

            if (
                start is None
                or end is None
            ):
                continue

            try:

                start = float(
                    start
                )

                end = float(
                    end
                )

            except (
                TypeError,
                ValueError,
            ):
                continue

            if end <= start:
                continue

            normalized = (
                normalize_arabic(
                    raw_text
                )
            )

            if not normalized:
                continue

            words.append(
                {
                    "rawText": str(
                        raw_text
                    ).strip(),

                    "normalizedText": normalized,

                    "startTime": start,

                    "endTime": end,
                }
            )

    return words


# ============================================================
# GLOBAL WORD MATCHING
# ============================================================

def match_quran_words(
    recognized_words: list[
        dict[str, Any]
    ],
    target_words: list[str],
) -> list[dict[str, Any]]:

    """
    Match known Quran words against
    WhisperX aligned words.

    This is intentionally NOT a simple
    cursor + nearest-word algorithm.

    It allows skipped ASR words and
    skipped Quran target words.
    """

    if not recognized_words:
        return []

    if not target_words:
        return []

    n = len(
        target_words
    )

    m = len(
        recognized_words
    )

    NEGATIVE = -10**9

    dp = [
        [NEGATIVE] * (
            m + 1
        )
        for _ in range(
            n + 1
        )
    ]

    parent = [
        [None] * (
            m + 1
        )
        for _ in range(
            n + 1
        )
    ]

    # No Quran words matched.
    for j in range(
        m + 1
    ):

        dp[0][j] = 0.0

    for i in range(
        1,
        n + 1,
    ):

        target = target_words[
            i - 1
        ]

        for j in range(
            1,
            m + 1,
        ):

            # ------------------------------------------------
            # Option 1:
            # Skip current ASR word.
            # ------------------------------------------------

            if (
                dp[i][j - 1]
                > dp[i][j]
            ):

                dp[i][j] = (
                    dp[i][j - 1]
                )

                parent[i][j] = (
                    i,
                    j - 1,
                    "skip_asr",
                )

            # ------------------------------------------------
            # Option 2:
            # Match target word with ASR word.
            # ------------------------------------------------

            score = token_similarity(
                target,
                recognized_words[
                    j - 1
                ][
                    "normalizedText"
                ],
            )

            match_score = score

            if (
                score
                >= MIN_WORD_SIMILARITY
            ):

                previous = dp[
                    i - 1
                ][
                    j - 1
                ]

                if (
                    previous
                    > NEGATIVE
                ):

                    candidate = (
                        previous
                        + match_score
                    )

                    if (
                        candidate
                        > dp[i][j]
                    ):

                        dp[i][j] = (
                            candidate
                        )

                        parent[i][j] = (
                            i - 1,
                            j - 1,
                            "match",
                        )

            # ------------------------------------------------
            # Option 3:
            # Skip Quran target word.
            # ------------------------------------------------

            if (
                dp[i - 1][j]
                > NEGATIVE
            ):

                candidate = (
                    dp[i - 1][j]
                    - 0.20
                )

                if (
                    candidate
                    > dp[i][j]
                ):

                    dp[i][j] = (
                        candidate
                    )

                    parent[i][j] = (
                        i - 1,
                        j,
                        "skip_target",
                    )

    # ========================================================
    # BACKTRACK
    # ========================================================

    matches = []

    i = n
    j = m

    while (
        i > 0
        or j > 0
    ):

        step = parent[i][j]

        if step is None:
            break

        (
            previous_i,
            previous_j,
            operation,
        ) = step

        if operation == "match":

            recognized = (
                recognized_words[
                    j - 1
                ]
            )

            target = (
                target_words[
                    i - 1
                ]
            )

            score = token_similarity(
                target,
                recognized[
                    "normalizedText"
                ],
            )

            matches.append(
                {
                    "targetIndex": (
                        i - 1
                    ),

                    "targetText": target,

                    "recognizedText": (
                        recognized[
                            "rawText"
                        ]
                    ),

                    "startTime": (
                        recognized[
                            "startTime"
                        ]
                    ),

                    "endTime": (
                        recognized[
                            "endTime"
                        ]
                    ),

                    "confidence": score,

                    "recognizedIndex": (
                        j - 1
                    ),
                }
            )

        i = previous_i
        j = previous_j

    matches.reverse()

    return matches


# ============================================================
# AYAH SEGMENTATION
# ============================================================

def build_ayah_timing(
    ayahs: list[Ayah],
    recognized_words: list[
        dict[str, Any]
    ],
) -> list[dict[str, Any]]:

    results = []

    cursor = 0

    for ayah_index, ayah in enumerate(
        ayahs
    ):

        target_words = arabic_tokens(
            ayah.arabicText
        )

        if not target_words:

            results.append(
                {
                    "ayahNumber": (
                        ayah.ayahNumber
                    ),

                    "startTime": None,

                    "endTime": None,

                    "words": [],

                    "matchedWords": 0,

                    "totalWords": 0,

                    "confidence": 0,
                }
            )

            continue

        remaining_recognized = (
            recognized_words[
                cursor:
            ]
        )

        matches = match_quran_words(
            remaining_recognized,
            target_words,
        )

        # Convert relative recognized
        # index back into global index.
        for match in matches:

            match[
                "recognizedIndex"
            ] += cursor

        # ----------------------------------------------------
        # Only keep monotonic matches.
        # ----------------------------------------------------

        valid_matches = []

        last_index = (
            cursor - 1
        )

        for match in matches:

            index = match[
                "recognizedIndex"
            ]

            if index <= last_index:
                continue

            valid_matches.append(
                match
            )

            last_index = index

        # ----------------------------------------------------
        # Word result
        # ----------------------------------------------------

        word_results = []

        for match in valid_matches:

            word_results.append(
                {
                    "position": (
                        match[
                            "targetIndex"
                        ]
                        + 1
                    ),

                    # IMPORTANT:
                    # Use Quran source text,
                    # NOT Whisper output.
                    "text": match[
                        "targetText"
                    ],

                    "startTime": round(
                        float(
                            match[
                                "startTime"
                            ]
                        ),
                        3,
                    ),

                    "endTime": round(
                        float(
                            match[
                                "endTime"
                            ]
                        ),
                        3,
                    ),

                    "confidence": round(
                        float(
                            match[
                                "confidence"
                            ]
                        ),
                        3,
                    ),
                }
            )

        # ----------------------------------------------------
        # Ayah timing
        # ----------------------------------------------------

        if word_results:

            start_time = min(
                word[
                    "startTime"
                ]
                for word in word_results
            )

            end_time = max(
                word[
                    "endTime"
                ]
                for word in word_results
            )

            confidence = (
                sum(
                    word[
                        "confidence"
                    ]
                    for word in word_results
                )
                / len(
                    word_results
                )
            )

        else:

            start_time = None

            end_time = None

            confidence = 0

        # ----------------------------------------------------
        # Move cursor only after matched words.
        # ----------------------------------------------------

        if valid_matches:

            cursor = (
                max(
                    match[
                        "recognizedIndex"
                    ]
                    for match in valid_matches
                )
                + 1
            )

        results.append(
            {
                "ayahNumber": (
                    ayah.ayahNumber
                ),

                "startTime": (
                    round(
                        start_time,
                        3,
                    )
                    if start_time is not None
                    else None
                ),

                "endTime": (
                    round(
                        end_time,
                        3,
                    )
                    if end_time is not None
                    else None
                ),

                "words": word_results,

                "matchedWords": len(
                    word_results
                ),

                "totalWords": len(
                    target_words
                ),

                "confidence": round(
                    confidence,
                    3,
                ),
            }
        )

    return results


# ============================================================
# FILL AYAH GAPS
# ============================================================

def fill_ayah_gaps(
    results: list[
        dict[str, Any]
    ],
    audio_duration: float | None = None,
) -> list[dict[str, Any]]:

    """
    Fill missing Ayah boundaries using
    neighboring matched Ayahs.

    We NEVER invent word timestamps.

    Only Ayah boundaries can be extended.
    """

    if not results:
        return results

    output = [
        dict(item)
        for item in results
    ]

    # --------------------------------------------------------
    # Forward boundaries
    # --------------------------------------------------------

    for index, item in enumerate(
        output
    ):

        if (
            item.get("startTime")
            is not None
            and item.get("endTime")
            is not None
        ):
            continue

        previous_end = None

        next_start = None

        # Previous known Ayah
        for previous in reversed(
            output[:index]
        ):

            if (
                previous.get(
                    "endTime"
                )
                is not None
            ):

                previous_end = float(
                    previous[
                        "endTime"
                    ]
                )

                break

        # Next known Ayah
        for following in output[
            index + 1 :
        ]:

            if (
                following.get(
                    "startTime"
                )
                is not None
            ):

                next_start = float(
                    following[
                        "startTime"
                    ]
                )

                break

        # We deliberately leave completely
        # unmatched Ayahs unresolved.
        #
        # Do NOT fabricate timings.

        _ = previous_end
        _ = next_start

    # --------------------------------------------------------
    # Clamp to audio duration
    # --------------------------------------------------------

    if audio_duration:

        duration = float(
            audio_duration
        )

        for item in output:

            if (
                item.get(
                    "startTime"
                )
                is not None
            ):

                item[
                    "startTime"
                ] = max(
                    0.0,
                    min(
                        float(
                            item[
                                "startTime"
                            ]
                        ),
                        duration,
                    ),
                )

            if (
                item.get(
                    "endTime"
                )
                is not None
            ):

                item[
                    "endTime"
                ] = max(
                    0.0,
                    min(
                        float(
                            item[
                                "endTime"
                            ]
                        ),
                        duration,
                    ),
                )

    return output


# ============================================================
# AUDIO DURATION
# ============================================================

def get_audio_duration(
    audio_path: Path,
) -> float | None:

    try:

        import soundfile as sf

        info = sf.info(
            str(audio_path)
        )

        if info.samplerate:

            return round(
                float(
                    info.frames
                    / info.samplerate
                ),
                3,
            )

    except Exception:

        pass

    return None


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/")
def health_check():

    return {
        "success": True,

        "service": (
            "Quran Word Timing Aligner"
        ),

        "status": "running",

        "device": DEVICE,

        "computeType": (
            COMPUTE_TYPE
        ),

        "model": MODEL_NAME,

        "hfCache": str(
            HF_CACHE
        ),

        "aiTemp": str(
            AI_TEMP
        ),

        "aiCache": str(
            AI_CACHE
        ),

        "ffmpegBin": str(
            FFMPEG_BIN
        ),

        "endpoint": "/align",
    }


# ============================================================
# ALIGN
# ============================================================

@app.post("/align")
def align(
    request: AlignRequest,
):

    audio_url = (
        normalize_audio_url(
            request.audioUrl
        )
    )

    if not audio_url:

        raise HTTPException(
            status_code=400,
            detail=(
                "audioUrl is required."
            ),
        )

    if not request.ayahs:

        raise HTTPException(
            status_code=400,
            detail=(
                "ayahs are required."
            ),
        )

    print("")
    print("=" * 72)
    print(
        "[AI] QURAN ALIGNMENT REQUEST"
    )
    print("=" * 72)

    print(
        f"[AI] Audio URL : {audio_url}"
    )

    print(
        f"[AI] Ayahs     : "
        f"{len(request.ayahs)}"
    )

    print(
        f"[AI] Device    : {DEVICE}"
    )

    print(
        f"[AI] Model     : "
        f"{MODEL_NAME}"
    )

    print(
        f"[AI] HF Cache  : "
        f"{HF_CACHE}"
    )

    print(
        f"[AI] AI Temp   : "
        f"{AI_TEMP}"
    )

    print(
        f"[AI] AI Cache  : "
        f"{AI_CACHE}"
    )

    print(
        f"[AI] FFmpeg    : "
        f"{FFMPEG_BIN}"
    )

    log_disk_space()

    print("=" * 72)

    audio_path = None

    try:

        # ====================================================
        # DOWNLOAD
        # ====================================================

        audio_path = download_audio(
            audio_url
        )

        # ====================================================
        # MODELS
        # ====================================================

        (
            whisper_model,
            align_model,
            align_metadata,
        ) = load_models()

        # ====================================================
        # AUDIO
        # ====================================================

        print(
            "[AI] Loading audio..."
        )

        audio = whisperx.load_audio(
            str(audio_path)
        )

        audio_duration = (
            get_audio_duration(
                audio_path
            )
        )

        if audio_duration:

            print(
                "[AI] Audio duration: "
                f"{audio_duration:.3f}s"
            )

        # ====================================================
        # TRANSCRIPTION
        # ====================================================

        print(
            "[AI] Running Arabic "
            "transcription..."
        )

        transcription = (
            whisper_model.transcribe(
                audio,
                batch_size=1,
                language="ar",
            )
        )

        detected_language = (
            transcription.get(
                "language",
                "ar",
            )
        )

        print(
            "[AI] Detected language: "
            f"{detected_language}"
        )

        print(
            "[AI] Whisper segments:"
        )

        for segment in (
            transcription.get(
                "segments",
                [],
            )
        ):

            print(
                f"  "
                f"{segment.get('start', 0):.3f}"
                f" -> "
                f"{segment.get('end', 0):.3f}"
                f" | "
                f"{segment.get('text', '').strip()}"
            )

        # ====================================================
        # WORD ALIGNMENT
        # ====================================================

        print("")

        print(
            "[AI] Running WhisperX "
            "Arabic word alignment..."
        )

        aligned = whisperx.align(
            transcription[
                "segments"
            ],
            align_model,
            align_metadata,
            audio,
            DEVICE,
            return_char_alignments=False,
        )

        print(
            "[AI] WhisperX word "
            "alignment complete."
        )

        # ====================================================
        # EXTRACT WORDS
        # ====================================================

        recognized_words = (
            extract_aligned_words(
                aligned
            )
        )

        print(
            "[AI] Recognized aligned "
            f"words: {len(recognized_words)}"
        )

        for index, word in enumerate(
            recognized_words[:50]
        ):

            print(
                f"  "
                f"{index + 1:03d}. "
                f"{word['rawText']} "
                f"{word['startTime']:.3f}"
                f"-"
                f"{word['endTime']:.3f}"
            )

        if (
            len(recognized_words)
            > 50
        ):

            print(
                "  ... and "
                f"{len(recognized_words) - 50}"
                " more"
            )

        # ====================================================
        # MATCH KNOWN QURAN TEXT
        # ====================================================

        print("")

        print(
            "[AI] Matching known "
            "Quran Arabic text..."
        )

        timings = (
            build_ayah_timing(
                request.ayahs,
                recognized_words,
            )
        )

        # ====================================================
        # GAP / DURATION CLEANUP
        # ====================================================

        timings = (
            fill_ayah_gaps(
                timings,
                audio_duration,
            )
        )

        # ====================================================
        # SUMMARY
        # ====================================================

        matched_ayahs = 0

        matched_words = 0

        total_words = 0

        for result in timings:

            matched = (
                result.get(
                    "startTime"
                ) is not None
                and result.get(
                    "endTime"
                ) is not None
                and result[
                    "endTime"
                ]
                > result[
                    "startTime"
                ]
            )

            if matched:

                matched_ayahs += 1

            matched_words += int(
                result.get(
                    "matchedWords",
                    0,
                )
            )

            total_words += int(
                result.get(
                    "totalWords",
                    0,
                )
            )

        print("")

        print("=" * 72)
        print(
            "[AI] ALIGNMENT SUMMARY"
        )
        print("=" * 72)

        print(
            "[AI] Ayahs matched : "
            f"{matched_ayahs}/"
            f"{len(request.ayahs)}"
        )

        print(
            "[AI] Words matched : "
            f"{matched_words}/"
            f"{total_words}"
        )

        print("=" * 72)

        # ====================================================
        # RESPONSE
        # ====================================================

        return {
            "success": True,

            "language": (
                detected_language
            ),

            "audioDuration": (
                audio_duration
            ),

            "ayahs": timings,

            "summary": {
                "ayahsTotal": (
                    len(request.ayahs)
                ),

                "ayahsMatched": (
                    matched_ayahs
                ),

                "wordsTotal": (
                    total_words
                ),

                "wordsMatched": (
                    matched_words
                ),
            },
        }

    except requests.RequestException as exc:

        print(
            "[AI] Audio download failed: "
            f"{exc}"
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "Unable to download "
                f"audio: {exc}"
            ),
        ) from exc

    except OSError as exc:

        # Windows / Linux disk-full error.
        # Keep the original error visible, but also tell the frontend
        # exactly where this service is configured to store temporary data.
        if getattr(exc, "errno", None) == 28:

            print(
                "[AI] ERROR: No space left on device."
            )

            log_disk_space()

            raise HTTPException(
                status_code=507,
                detail=(
                    "No space left on device. "
                    f"AI temporary storage: {AI_TEMP}. "
                    f"HuggingFace cache: {HF_CACHE}. "
                    "Free disk space and retry."
                ),
            ) from exc

        print(
            "[AI] OS error: "
            f"{exc}"
        )

        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc

    except Exception as exc:

        print(
            "[AI] Alignment failed: "
            f"{exc}"
        )

        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc

    finally:

        if audio_path:

            audio_path.unlink(
                missing_ok=True
            )


# ============================================================
# SERVER
# ============================================================

if __name__ == "__main__":

    import uvicorn

    print("")

    print("=" * 72)
    print(
        " QURAN WORD TIMING ALIGNER"
    )
    print("=" * 72)

    print(
        f" Device       : {DEVICE}"
    )

    print(
        f" Compute      : {COMPUTE_TYPE}"
    )

    print(
        " CPU threads  : 4"
    )

    print(
        " Batch size   : 1"
    )

    print(
        f" Whisper      : {MODEL_NAME}"
    )

    print(
        f" HF Cache     : {HF_CACHE}"
    )

    print(
        f" AI Temp      : {AI_TEMP}"
    )

    print(
        f" AI Cache     : {AI_CACHE}"
    )

    print(
        f" HF Hub Cache : {HF_HUB_CACHE}"
    )

    log_disk_space()

    print(
        f" FFmpeg DLLs  : {FFMPEG_BIN}"
    )

    print(
        " Host         : 127.0.0.1"
    )

    print(
        " Port         : 8765"
    )

    print(
        " Endpoint     : POST /align"
    )

    print("=" * 72)

    print("")

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8765,
    )