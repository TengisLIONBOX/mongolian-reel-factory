# Workflow — from voiceover to finished Reel

Everything below runs in the cloud. Your computer or phone is used only to
upload, review and download.

## 1. Create a project

Either ask Claude Code ("create a new reel project called `altan-od-2`"), or in a
Claude Code cloud session run:

```bash
npm run reel -- new altan-od-2 "Алтан Од 2"
```

Project ids use lowercase letters, digits and dashes.

## 2. Upload the voiceover (and script)

In the GitHub web UI open `projects/<id>/` → **Add file → Upload files**:

- `voiceover.mp3` (or `.wav`, `.m4a`, `.flac`, `.ogg`). Keep it under 25 MB; MP3 at
  192 kbps is plenty.
- `script.txt`: the exact text you read, one sentence per line, blank line between
  paragraphs. **Strongly recommended.** It makes the subtitles correct even when
  Whisper mishears Mongolian.

Committing these files triggers the **Reel pipeline** workflow automatically.

## 3. Transcription and first storyboard (automatic)

The workflow (Actions tab → *Reel pipeline*):

1. transcribes with Whisper large-v3 and aligns to your script;
2. writes `transcript.json` and `subtitles.srt`;
3. writes a first-draft `storyboard.json` (it never overwrites one you edited);
4. commits these back to the branch;
5. renders a **contact sheet** (one frame per scene) and a **preview MP4** (540×960,
   with scene ids, timecode and platform safe-zones burned in).

Download them from the run page → **Artifacts**.

The run log prints Whisper's word error rate against your script. Use it to
judge how much to trust the timing.

If you commit `transcript.json` together with the voiceover (for example one
made with `npm run reel -- transcribe <id> --engine silence`, which anchors your
script to the pauses in the audio), it is kept. Run the workflow manually with
`transcribe` to replace it, or with `whisper-compare` to measure Whisper on your
voice without changing anything.

## 4. Review and edit scenes

Open `projects/<id>/storyboard.json`. Each scene has:

```jsonc
{
  "id": "s03",
  "startMs": 9586, "endMs": 14612,          // from the voiceover; keep scenes contiguous
  "narration": "…",                          // what is said during the scene
  "layout": "character",                     // title | character | motion-graphic | environment
  "background": { "kind": "procedural", "preset": "steppe-night" }, // nebula | steppe-night | sanctum | void | dawn
  "camera": { "move": "push-in", "intensity": 0.5 },  // static | push-in | pull-out | pan-left | pan-right | rise | drift
  "characters": [{ "characterId": "naraa", "pose": "gesture", "expression": "wonder",
                   "position": "center", "facing": "right", "speaking": true, "enter": "rise" }],
  "graphic": { "kind": "quote", "text": "…" },        // stat | quote | list | emblem (motion-graphic layout)
  "title": "…", "subtitle": "…",
  "transitionIn": { "type": "light-leak", "durationMs": 800 }, // cut | fade | dip-to-black | slide-up | wipe | zoom-through | light-leak | gold-flash
  "status": "draft"                          // set to "approved" when happy
}
```

Easiest option: ask Claude Code, e.g. *"In projects/altan-od-2, make scene s04 a
close-up of Bat looking up in wonder with a gold-flash transition, and approve
s01–s03."* Committing `storyboard.json` triggers a new preview automatically.

To fix subtitle text, edit `script.txt` (re-transcribes) or the words in
`transcript.json`.

## 5. Render the final Reel

Actions → **Reel pipeline** → **Run workflow** → project `<id>`, steps `final`.
Download `reel-renders-<n>` → `<id>-final.mp4`: 1080×1920, 30 fps, H.264 High,
yuv420p, AAC 320 kbps, ready for Instagram Reels, TikTok and YouTube Shorts.

Artifacts expire after 14 days, so download your finals promptly.

## 16:9 explainers (YouTube, presentations)

The same pipeline renders horizontal 1920×1080, 30 fps explainers. A storyboard
with `"format": "landscape"` switches the frame size, subtitle layout (longer
lines, lower, 14 % side margins) and render settings; `"style": "infographic"`
uses the navy/cyan motion-graphics look (`packages/video/src/infographic/`).

Put the files here (one folder per video):

```
projects/<project-id>/voiceover.mp3   your recorded voice-over (wav/mp3/m4a)
projects/<project-id>/script.txt      the exact Mongolian narration (UTF-8)
```

Scenes use `"layout": "explainer"` with one infographic template each:
`headline` (big text, highlighted words), `equation` (terms joined by × = …),
`focus` (one large counter, dot grid or goal ring) and `bars` (comparison).
Elements enter on the scene's `beatsMs` — the times of the words that say them.
On-screen labels are taken from the script; narration is never added.
Example: `projects/dono-1` and `packages/pipeline/scripts/storyboard-dono-1.ts`.

### Same video in 9:16

Any 16:9 explainer can also be rendered vertically (1080×1920) from the same
project. Equations stack top to bottom and subtitles grow to fit the tall frame:

```
npm run render:final -- --project projects/<id> --format reel   # → out/<id>/<id>-final-9x16.mp4
```

### Sound design (SFX + music)

The infographic style adds a sound-design layer under your voice-over. It turns
on automatically for `"style": "infographic"`; other styles stay voice-only.
By default it uses only **clicky/tappy sounds** (ticks, pops, blips) and **no
music**. `"sfxPalette": "full"` adds whooshes, a riser, soft impacts and
chimes; `"music": "ambient-calm"` adds the ambient bed.

- **SFX follow the picture.** Each effect is placed on the same beat that starts
  its animation: pops when dots appear, rising ticks while they light up and
  while numbers count, a blip for each × / =, a riser while a goal ring fills,
  and a soft impact + chime when a value or goal lands. Whooshes play on scene
  transitions. An element's sounds stop when the next element enters, so only
  one event is heard at a time. Variants rotate and gains vary slightly, so
  nothing repeats identically.
- **Music** (off by default) is a calm ambient loop with no vocals. When on, it
  ducks to half volume while you speak and fades in and out. Everything fades out at the end, so nothing is
  cut off.
- **Volumes** are set per storyboard and can be overridden per render:

```json
"audio": { "sfx": true, "sfxPalette": "clicks", "music": null, "voiceVolume": 1, "sfxVolume": 0.3, "musicVolume": 0.14, "duckTo": 0.5 }
```

```
npm run render:final -- --project projects/<id> --sfx-volume 0.3 --music-volume 0.1
npm run render:final -- --project projects/<id> --music ambient-calm  # add the music bed
npm run render:final -- --project projects/<id> --no-sfx --no-music  # voice only
```

All audio files are generated from code (see `packages/video/public/audio/README.md`),
so there are no licences, downloads or paid services.

## Rendering inside a Claude Code cloud session

The same commands work in a cloud session (no GitHub Actions minutes needed):

```bash
npm ci
npm run render:stills  -- --project projects/demo
npm run render:preview -- --project projects/demo
npm run render:final   -- --project projects/demo
```

Options: `--scene s03` (render one scene), `--concurrency 4`,
`--browser <path>`. If Remotion cannot download its headless Chrome, point
`REMOTION_BROWSER_EXECUTABLE` at an installed Chromium headless shell. Claude
Code cloud containers ship one under `/opt/pw-browsers/`.

Whisper needs to download its model from Hugging Face. If the session's network
blocks it, run transcription in GitHub Actions instead.

## Privacy

This repository is **public**. Anything committed under `projects/`, and every
workflow artifact, can be seen by anyone. Choose one of:

- **Make the repo private** (Settings → General → Danger Zone → Change
  visibility). Free accounts get 2,000 Actions minutes/month for private repos.
  That is roughly 20–40 Reels/month depending on length. Without a payment method,
  GitHub stops jobs at the limit and never charges.
- **Keep it public** for unlimited free minutes, and only commit content you are
  happy to publish.

## Free-tier checklist

- GitHub account with **no payment method** (or a $0 Actions spending limit).
- Settings → Actions → General: Actions enabled (the default). The workflows use only
  official `actions/*` steps and request their own `contents: write` permission
  to commit transcripts back.
- Nothing else. No API keys, no cloud accounts.
