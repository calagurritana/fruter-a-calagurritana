#!/usr/bin/env bash
# Installs the five video tools: Remotion, HyperFrames, FFmpeg, Whisper, yt-dlp.
set -euo pipefail
cd "$(dirname "$0")/.."

# FFmpeg (system package)
if ! command -v ffmpeg >/dev/null; then
  apt-get update -qq && apt-get install -y -qq ffmpeg
fi

# yt-dlp + Whisper (Python). CPU-only PyTorch keeps the download small.
PIP="pip3 install --break-system-packages -q -U"
$PIP yt-dlp
python3 -c "import torch" 2>/dev/null || $PIP torch --index-url https://download.pytorch.org/whl/cpu
$PIP openai-whisper

# Remotion + HyperFrames (npm, pinned in package.json)
npm install --no-fund --no-audit
