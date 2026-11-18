#!/usr/bin/env bash
# Smoke-tests each tool and writes the results to out/.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p out
ok() { printf '\n✅ %s\n' "$1"; }

# 1. yt-dlp: download a public-domain speech (YouTube blocks most cloud IPs; archive.org does not).
yt-dlp -q -f "bestaudio/best" --playlist-items 1 --force-overwrites \
  -o "out/ytdlp-test.%(ext)s" "https://archive.org/details/TheGettysburgAddress"
ok "yt-dlp downloaded out/ytdlp-test.mp3"

# 2. Remotion: render the Smoke composition.
npx remotion render remotion/src/index.ts Smoke out/remotion-test.mp4 --log=error
ok "Remotion rendered out/remotion-test.mp4"

# 3. HyperFrames: render the test project.
npx hyperframes render hyperframes-test -o out/hyperframes-test.mp4 -q draft --quiet
ok "HyperFrames rendered out/hyperframes-test.mp4"

# 4. FFmpeg: cut 20s of speech, join both renders, export with audio.
ffmpeg -v error -y -ss 5 -t 20 -i out/ytdlp-test.mp3 -ar 16000 -ac 1 out/speech-20s.wav
ffmpeg -v error -y -i out/remotion-test.mp4 -i out/hyperframes-test.mp4 \
  -filter_complex "[0:v][1:v]concat=n=2:v=1[v]" -map "[v]" -c:v libx264 -pix_fmt yuv420p -crf 20 out/joined.mp4
ffmpeg -v error -y -stream_loop -1 -i out/joined.mp4 -i out/speech-20s.wav -map 0:v -map 1:a -t 5 \
  -c:v libx264 -c:a aac -b:a 128k -movflags +faststart out/ffmpeg-test.mp4
ok "FFmpeg exported out/ffmpeg-test.mp4"

# 5. Whisper: transcribe the 20s cut to SRT captions.
whisper out/speech-20s.wav --model tiny.en --language en --output_format srt --output_dir out --fp16 False >/dev/null
ok "Whisper wrote out/speech-20s.srt"
cat out/speech-20s.srt
