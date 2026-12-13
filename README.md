# Mongolian Reel Factory

Cinematic 9:16 animated storytelling videos from your own **Mongolian
voiceovers**, built entirely with **free and open-source tools**:
Remotion + React + SVG/CSS for animation, FFmpeg for encoding, open-source
Whisper for transcription, and GitHub Actions as the free cloud render farm.

- Your voiceover is the master timeline: video length, scene cuts, subtitles and lip-flap all follow it.
- Mongolian subtitles with word-by-word gold highlighting, aligned to your script.
- Code-drawn cinematic environments, consistent characters, motion graphics and transitions in one style ("Mystic Gold").
- Output: 1080×1920, 30 fps, MP4 (H.264 + AAC).
- No AWS, no paid APIs, no credit card, and nothing runs on your computer.

## Quick start

1. Upload `voiceover.mp3` and `script.txt` into `projects/<id>/` (see [docs/WORKFLOW.md](docs/WORKFLOW.md)).
2. GitHub Actions transcribes, drafts a storyboard and renders a preview.
3. Review the preview and contact sheet, edit `storyboard.json` (or ask Claude Code to), and approve scenes.
4. Run the **Reel pipeline** workflow with `final`, then download the MP4.

## Commands (run in the cloud: GitHub Actions or a Claude Code cloud session)

```bash
npm ci
npm run reel -- new <id> "<title>"          # create a project
npm run reel -- transcribe <id>             # Whisper + script alignment → transcript.json, subtitles.srt
npm run reel -- storyboard <id>             # first-draft storyboard.json
npm run reel -- validate <id>               # check storyboard against the voiceover
npm run render:stills  -- --project projects/<id>   # one frame per scene + contact sheet
npm run render:preview -- --project projects/<id>   # 540x960 review MP4 with debug overlay
npm run render:final   -- --project projects/<id>   # 1080x1920 publish MP4
npm run typecheck && npm test
```

## Docs

- [Architecture, roadmap and limitations](docs/ARCHITECTURE.md)
- [Workflow: voiceover → finished Reel](docs/WORKFLOW.md)
- [Style guide](docs/STYLE_GUIDE.md)

## Licences

Code: yours. Fonts: SIL Open Font License (`packages/video/public/fonts/LICENSE-*`).
Remotion is free for individuals and companies with up to 3 people. See remotion.dev/license.
