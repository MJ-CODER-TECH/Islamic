@echo off
cd /d "%~dp0"
call .venv\Scripts\activate
python quran_word_aligner.py
pause
