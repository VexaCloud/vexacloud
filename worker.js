import manifestJSON from "__STATIC_CONTENT_MANIFEST";

const assetManifest = JSON.parse(manifestJSON);

// Optional: keep these if your frontend calls these endpoints.
// They are NOT used to block access in this version.
const COOKIE_NAME = "login_id_su5278ahjk27shi88";
const COOKIE_VALUE = "true";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// ---------- helpers ----------

function getMimeType(path) {
  const ext = path.split(".").pop().toLowerCase();
  const types = {
    html: "text/html; charset=UTF-8",
    js: "application/javascript",
    css: "text/css",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    svg: "image/svg+xml",
    json: "application/json",
    woff2: "font/woff2",
    ico: "image/x-icon",
  };
  return types[ext] || "application/octet-stream";
}

async function serveIndex(env) {
  const index = await env.__STATIC_CONTENT.get("index.html", { type: "stream" });
  if (index) {
    return new Response(index, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  }

  // Last-resort fallback if index.html is somehow missing from KV
  return new Response(
    "<!doctype html><html><head><title>App</title></head><body></body></html>",
    {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    }
  );
}

// ---------- main worker ----------

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // ------------------------------
    // OPTIONAL AUTH ENDPOINTS
    // (do NOT gate access anywhere)
    // ------------------------------
    if (pathname === "/__auth/set-cookie" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return new Response("Bad request", { status: 400 });
      }

      if (body.grant !== COOKIE_VALUE) {
        return new Response("Forbidden", { status: 403 });
      }

      const headers = new Headers({ "Content-Type": "application/json" });
      headers.append(
        "Set-Cookie",
        `${COOKIE_NAME}=${COOKIE_VALUE}; Max-Age=${COOKIE_MAX_AGE}; Path=/; HttpOnly; SameSite=Strict; Secure`
      );

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers,
      });
    }

    if (pathname === "/__auth/logout") {
      const headers = new Headers({ Location: "/" });
      headers.append(
        "Set-Cookie",
        `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict; Secure`
      );
      return new Response(null, { status: 302, headers });
    }

    // ------------------------------
    // DOWNLOAD HANDLER
    // ------------------------------
    if (pathname.startsWith("/download/")) {
      const file = pathname.replace("/download/", "");
      const assetKey = file; // from "." directory

      try {
        const asset = await env.__STATIC_CONTENT.get(assetKey, { type: "stream" });

        if (!asset) {
          // Missing download → SPA fallback
          return serveIndex(env);
        }

        const filename = file.split("/").pop() || "download";

        return new Response(asset, {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": `attachment; filename="${filename}"`,
          },
        });
      } catch {
        return serveIndex(env);
      }
    }

    // ------------------------------
    // STATIC FILES + SPA FALLBACK
    // ------------------------------
    let assetPath = pathname;

    // Root → index.html
    if (assetPath === "" || assetPath === "/") {
      assetPath = "/index.html";
    }

    // Directory → directory index.html
    if (assetPath.endsWith("/")) {
      assetPath += "index.html";
    }

    // Use "." directory: strip leading slash
    const assetKey = assetPath.slice(1);

    try {
      // If you want to use the manifest (hashed filenames), you can map here:
      // const mappedKey = assetManifest[assetKey] || assetKey;
      const mappedKey = assetManifest[assetKey] || assetKey;

      const asset = await env.__STATIC_CONTENT.get(mappedKey, { type: "stream" });

      if (asset) {
        return new Response(asset, {
          status: 200,
          headers: { "Content-Type": getMimeType(assetKey) },
        });
      }

      // Asset missing → SPA fallback
      return await serveIndex(env);
    } catch {
      // Any error → SPA fallback
      return await serveIndex(env);
    }
  },
};
