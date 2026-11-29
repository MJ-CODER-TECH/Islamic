# Quran AI Auto Timing

This adds AI-assisted word timing to the existing single-Surah-audio architecture.

WhisperX provides word-level timestamps using forced alignment. It is used only to obtain timing; the verified Arabic Quran text already stored in MongoDB remains the source of truth. WhisperX documents word-level timestamps and forced alignment via a language-specific phoneme ASR model. citeturn0search1turn0search5

## 1. Install

Create a Python environment:

```bash
python -m venv .venv
.venv\\Scripts\\activate
pip install -r requirements.txt
```

You also need FFmpeg available in PATH.

For NVIDIA GPU, the recommended WhisperX configuration is CUDA/float16. CPU is possible but much slower; WhisperX documents CPU/int8 usage as well. citeturn0search1

## 2. Start the timing service

```bash
python quran_word_aligner.py
```

It listens on:

```text
http://127.0.0.1:8765
```

## 3. Admin panel

The SurahEditor should call:

```text
POST http://127.0.0.1:8765/align
```

with:

```json
{
  "audioUrl": "http://localhost:5000/uploads/audio/....mp3",
  "ayahs": [
    {
      "ayahNumber": 1,
      "arabicText": "..."
    }
  ]
}
```

The response contains:

```json
{
  "success": true,
  "ayahs": [
    {
      "ayahNumber": 1,
      "startTime": 0.123,
      "endTime": 6.412,
      "matchedWords": 4,
      "totalWords": 4,
      "words": [
        {
          "position": 1,
          "text": "...",
          "startTime": 0.123,
          "endTime": 1.234,
          "confidence": 0.91
        }
      ]
    }
  ]
}
```

The admin UI should show these results for review and then save the timing through the existing `updateAyah` API.

## Important

Do not blindly publish generated timings. Review the generated result first, especially for Arabic/Quran recitation. WhisperX itself notes that language-specific alignment models are required and that some words may be unalignable. citeturn0search1turn0search5
