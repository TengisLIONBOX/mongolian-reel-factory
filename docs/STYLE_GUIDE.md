# Style guide — "Mystic Gold"

The single visual language for every Reel. The code enforces it: components
read colours, fonts and easing from `packages/video/src/theme/`.

## Mood

Night-time myth and wonder: deep purple atmospheres, glowing gold light,
drifting dust, slow confident camera, warm ivory type. Cinematic rather than
cartoonish. Motion is calm and deliberate, and accents (gold flashes, pops) are rare.

## Colour

| Token | Hex | Use |
|---|---|---|
| `ink` | `#05020c` | deepest shadow, vignette, letterbox |
| `night` / `deep` | `#0d0520` / `#170a33` | sky base, ground |
| `purple800` / `purple700` | `#2b1060` / `#3b177d` | atmosphere, mid-ground |
| `violet` | `#9a63ff` | nebula and fog light, secondary glow |
| `magenta` | `#c247c9` | sparing accent in nebulae and light leaks |
| `gold` / `goldLight` / `goldDeep` | `#f4c255` / `#ffe5a3` / `#c98a1d` | light sources, rim light, ornaments, highlighted words |
| `amber` | `#ff9e3d` | firelight, dawn |
| `ivory` | `#fff6e3` | body text and captions |

Rule: gold is light. Use it for things that emit or catch light, not for large flat fills.

## Typography (SIL OFL, bundled, full Mongolian Cyrillic incl. Ө ө Ү ү)

- **Display:** Cormorant Garamond 600/700, for titles, quotes and numbers, usually with the gold gradient.
- **Body/captions:** Montserrat 500/700/800, for captions, labels and lists.
- Captions: Montserrat 800, 66 px, ivory with a dark stroke. The active word is goldLight with a glow.
  Pages hold at most ~26 characters / 4 words and never span a sentence.

## Composition (1080×1920)

- 0–220 px: platform header, so keep it clear.
- 260–1100 px: titles, graphics, faces.
- ~1360 px (0.71 h): caption line.
- 1550–1920 px: platform UI (buttons, description), so nothing essential goes here.
- Characters are framed as medium close-ups: face around 950–1100 px, body
  running off the bottom of the frame.

## Motion

- Easing: `ease.out` (bezier .16,1,.3,1) for entrances, `ease.inOut` for camera and transitions.
- Text reveals word by word: rise, un-blur and fade, staggered 3–5 frames per word.
- Camera: one move per scene (push-in, pull-out, pan, rise, drift), intensity 0.3–0.6.
- Parallax: sky 0.05 → nebula 0.2 → far ridges 0.3 → fog/mid 0.45 → near 0.7 → focal 0.85–0.9 → foreground bokeh 1.3.
- Ambient life in every frame: twinkling stars, drifting dust, breathing light.

## Transitions — when to use which

| Transition | Use for |
|---|---|
| `fade` | default, continuous thought |
| `light-leak` | warm emotional shift, new chapter |
| `slide-up` | "and then…", next point in a sequence |
| `wipe` (gold edge) | reveal, change of topic |
| `zoom-through` | diving deeper, from overview to detail |
| `gold-flash` | climax, revelation (at most once or twice per Reel) |
| `dip-to-black` | time skip, ending |
| `cut` | rhythm and emphasis on a beat |

## Characters

- Built by one rig: same proportions, line and lighting for everyone. The rim
  light always comes from the right (the key light).
- Default cast: **Нараа** (`naraa`): braid, violet deel with gold trim.
  **Бат** (`bat`): short hair, indigo deel with gold trim.
- New characters: add a `CharacterDefinition` (palette + hair + outfit). Review
  the `CharacterSheet-<id>` still before using it in a Reel.
