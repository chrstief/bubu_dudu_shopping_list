#!/bin/sh
set -eu

case "${VERCEL_ENV:-}" in
  preview)
    if [ -z "${CONVEX_DEPLOY_KEY:-}" ]; then
      # Serve the preview configuration message without connecting to any list.
      VITE_CONVEX_URL='' VITE_LIST_PREVIEW=true npm run build
      exit
    fi
    set -- --preview-name shopping-list-preview
    ;;
  production)
    : "${CONVEX_DEPLOY_KEY:?Set the production Convex deploy key in Vercel}"
    set --
    ;;
  *)
    echo "Vercel must identify the deployment as preview or production." >&2
    exit 1
    ;;
esac

exec npx convex deploy "$@" --cmd 'npm run build' --cmd-url-env-var-name VITE_CONVEX_URL
