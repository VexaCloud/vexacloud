Krillion local — subdirectory + GitHub Pages
============================================

IMPORTANT for GitHub Pages
  This package includes a .nojekyll file so Pages does not run Jekyll
  and ignore the _next/ folder (leading underscore). Without .nojekyll,
  all JS/CSS 404 and the game never boots.

  Deploy the FULL folder contents (including .nojekyll and _next/) to e.g.
    https://vexacloud.github.io/assets/games/krillion-io/

Run locally
  npx serve -l 3000

Subdirectory
  Works under /assets/games/krillion-io/ via base-path detection.

API
  /api/* goes through cors.tools → https://krillion.io (live scores).
  Privacy: third-party proxy.

After uploading to GitHub, wait for Pages to rebuild, then hard-refresh.
