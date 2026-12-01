Poxel.io — local package
========================

- ENABLE_ADS = false; ad adapters stubbed; banner slots hidden
- Matchmaking / multiplayer / files.poxel.io cosmetics stay EXTERNAL
- Paths relative (<base href="./">) — works in a subdirectory
- Build files renamed off .br (uncompressed content, correct MIME):
    framework.js, data, wasm
- Addressables local catalog only (no infinite remote catalog wait)
- Optional scene mirror: _remote_cdn_mirror/ (catalog still uses live CDN online)

Live wasm on poxel.io is ~25MB (not 280MB); no split needed for GitHub 100MB limit.

Serve this folder as document root or under /poxel/ etc.
  npx serve -l 3000
Hard-refresh after deploy.
