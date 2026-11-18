# Video tools workspace

| Tool | Job | Version | Installed via |
|---|---|---|---|
| Remotion | builds the video (React) | 4.0.544 | npm |
| HyperFrames | motion graphics (HTML + GSAP) | 0.9.65 | npm |
| FFmpeg | cuts + export | 6.1.1 | apt |
| Whisper | captions (SRT/VTT) | openai-whisper 20250625, CPU torch | pip |
| yt-dlp | downloads refs | 2026.10.26 | pip |

```bash
npm run install-tools   # install everything (idempotent)
npm run test-tools      # smoke-test all five; results land in out/
npm run studio          # Remotion Studio preview
```

- `remotion/src/` — Remotion entry point and the `Smoke` test composition (1080x1920, 2s).
- `hyperframes-test/` — HyperFrames project (1080x1920, 3s title animation).
- `scripts/test-tools.sh` — chain: yt-dlp download → Remotion + HyperFrames render → FFmpeg cut/join/mux → Whisper SRT.

**yt-dlp + YouTube in cloud sessions:** YouTube answers cloud IPs with "Sign in to confirm you're not a bot".
Pass cookies (`yt-dlp --cookies cookies.txt <url>`, exported from a logged-in browser), run yt-dlp on your own
machine, or drop the reference videos into the repo directly.
