/**
 * Project folder layout. Everything lives in plain files, so the "storage" is
 * a Git repository (free) and finished MP4s are attached to GitHub Releases:
 *
 *   projects/{id}/project.json          metadata
 *   projects/{id}/voiceover.{ext}       master audio (you upload this)
 *   projects/{id}/script.txt            optional exact script (strongly recommended)
 *   projects/{id}/transcript.whisper.json   raw Whisper output
 *   projects/{id}/transcript.json       approved transcript (word timings)
 *   projects/{id}/subtitles.srt         exported subtitles
 *   projects/{id}/storyboard.json       scenes (edit + approve here)
 *
 * Renders are NOT committed: previews are workflow artifacts, finals are
 * release assets.
 */
const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function assertProjectId(id: string): string {
  if (!SAFE_ID.test(id)) {
    throw new Error(`Invalid project id ${JSON.stringify(id)}: use lowercase letters, digits and dashes.`);
  }
  return id;
}

export const AUDIO_EXTENSIONS = ["wav", "mp3", "m4a", "flac", "ogg"] as const;

export const projectPaths = (root: string, id: string) => {
  const dir = `${root.replace(/\/$/, "")}/${assertProjectId(id)}`;
  return {
    dir,
    project: `${dir}/project.json`,
    voiceover: (ext: (typeof AUDIO_EXTENSIONS)[number]) => `${dir}/voiceover.${ext}`,
    script: `${dir}/script.txt`,
    whisperTranscript: `${dir}/transcript.whisper.json`,
    transcript: `${dir}/transcript.json`,
    subtitles: `${dir}/subtitles.srt`,
    storyboard: `${dir}/storyboard.json`,
  };
};
