#!/usr/bin/env bash
# Runs pipeline steps for one project on a GitHub Actions runner.
#   tools/ci/run-pipeline.sh <project-id> "<steps>"   e.g. "transcribe storyboard preview"
# Steps: transcribe storyboard validate stills preview final
set -euo pipefail

PROJECT="$1"
STEPS="$2"
MODEL="${WHISPER_MODEL:-large-v3}"

if [[ ! "$PROJECT" =~ ^[a-z0-9][a-z0-9-]{0,63}$ ]]; then
  echo "::error::Invalid project id '$PROJECT'"; exit 1
fi
DIR="projects/$PROJECT"
[[ -f "$DIR/project.json" ]] || { echo "::error::$DIR/project.json not found"; exit 1; }

has_voiceover() { compgen -G "$DIR/voiceover.*" > /dev/null; }
has() { [[ " $STEPS " == *" $1 "* ]]; }

if has whisper-compare; then
  echo "::group::Whisper compare ($MODEL)"
  npm run -s reel -- transcribe "$PROJECT" --model "$MODEL" --compare-only
  echo "::endgroup::"
fi

# On push, an existing transcript.json is kept (it may be hand-checked);
# run the workflow manually with "transcribe" to replace it.
if has transcribe && [[ -f "$DIR/transcript.json" && "${FORCE_TRANSCRIBE:-false}" != "true" ]]; then
  echo "::notice::$PROJECT already has transcript.json; keeping it. Run the workflow manually with 'transcribe' to redo it."
elif has transcribe; then
  if has_voiceover; then
    echo "::group::Transcribe ($MODEL)"
    npm run -s reel -- transcribe "$PROJECT" --model "$MODEL"
    echo "::endgroup::"
  else
    echo "::notice::$PROJECT has no voiceover yet; skipping transcription."
  fi
fi

if has storyboard; then
  if [[ -f "$DIR/transcript.json" ]]; then
    npm run -s reel -- storyboard "$PROJECT"
  else
    echo "::notice::$PROJECT has no transcript yet; skipping storyboard."
  fi
fi

if [[ -f "$DIR/storyboard.json" && -f "$DIR/transcript.json" ]]; then
  npm run -s reel -- validate "$PROJECT"
  if has stills;  then npm run -s render:stills  -- --project "$DIR"; fi
  if has preview; then npm run -s render:preview -- --project "$DIR"; fi
  if has final;   then npm run -s render:final   -- --project "$DIR"; fi
else
  echo "::notice::$PROJECT is not ready to render (needs transcript.json and storyboard.json)."
fi
