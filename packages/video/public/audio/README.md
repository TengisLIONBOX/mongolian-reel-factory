# Sound design assets

Every file here is **synthesized from code** by `packages/video/scripts/make-audio.ts`
(`npm run make-audio -w @reel/video`). No third-party samples or recordings are
used, so the files are original to this project and free to use in any video,
including commercial and monetized YouTube uploads. Regenerating gives
identical files.

| Folder | Files | Used for |
|---|---|---|
| `sfx/` | `tick-1…4` | dots lighting up, numbers counting (pitch rises) |
| | `pop-1…3` | dots and text appearing |
| | `blip-1…2` | interface events (× = operators, chart bars) |
| | `whoosh-1…2` | scene transitions, headlines entering |
| | `riser-1` | large transformations (goal ring filling) |
| | `impact-1…2` | important information revealed (soft sub accent) |
| | `chime-1…2` | values landing, goals reached |
| | `pulse-1…2` | elements connecting / completing |
| `music/` | `ambient-calm.mp3` | 32 s seamless ambient loop, no vocals |

Cues are placed automatically from the animation beats
(`packages/shared/src/sound-design.ts`).
