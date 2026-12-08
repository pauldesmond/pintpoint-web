#!/usr/bin/env bash
#
# Deploy the worker, but only after the cross-repo version checks have RUN.
#
# The collections cache key is COLLECTIONS_CACHE_VERSION (here) plus the
# collection row's own updated_at. An editorial edit clears the page by
# itself; a RENDERER change does not, because the renderer lives in the app
# repo and this constant has to be moved by hand. It was not moved for the
# renderer changes of 7 and 8 December 2026, so those shipped invisibly until
# each page was purged.
#
# The guard that holds the two together is a test in the app repo. Run from
# this side it would report as SKIPPED without that checkout, which is exactly
# the state Paul ruled out on 8 December 2026: "A SKIPPED cross-repo check is
# fine locally, but something has to run it for real ... Otherwise it stays
# green and unchecked, which is the same blind spot again."
#
# So a deploy from here refuses to proceed without the app repo, rather than
# deploying a worker whose version nobody checked.
#
#   ./worker/deploy.sh                       # from the repo root
#   PINTPOINT_APP=/path/to/expo ./worker/deploy.sh
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
app="${PINTPOINT_APP:-$here/../../rork-pintpoint/expo}"

if [ ! -f "$app/scripts/check-cross-repo.mjs" ]; then
  echo "deploy.sh: the app repo is not at $app, so the cross-repo version" >&2
  echo "check cannot run, and this deploy would ship an unchecked worker." >&2
  echo "Check out rork-pintpoint beside this repo, or set PINTPOINT_APP." >&2
  exit 1
fi

echo "==> cross-repo version check"
( cd "$app" && PINTPOINT_WEB_WORKER="$here/src/index.js" node scripts/check-cross-repo.mjs )

echo "==> wrangler deploy"
cd "$here/.."
exec npx wrangler deploy --config worker/wrangler.toml "$@"
