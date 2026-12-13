import { continueRender, delayRender, staticFile } from "remotion";
import manifest from "../../public/fonts/manifest.json";

/**
 * Fonts are bundled (SIL Open Font License, see public/fonts/LICENSE-*) so
 * renders never depend on a font CDN and Mongolian Cyrillic letters (Ө ө Ү ү)
 * always render. Each subset is registered with its unicode-range.
 */
export const fonts = {
  display: `"Cormorant Garamond", "Noto Serif", serif`,
  body: `"Montserrat", "Noto Sans", sans-serif`,
} as const;

let loaded = false;

export function loadFonts(): void {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("Loading bundled fonts");
  Promise.all(
    manifest.map(async (f) => {
      const face = new FontFace(f.family, `url(${staticFile(f.file)}) format("woff2")`, {
        weight: String(f.weight),
        style: "normal",
        unicodeRange: f.unicodeRange,
        display: "block",
      });
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error("Font loading failed", err);
      continueRender(handle);
    });
}
