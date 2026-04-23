import manifestJSON from "__STATIC_CONTENT_MANIFEST";

const assetManifest = JSON.parse(manifestJSON);

const COOKIE_NAME = "login_id_su5278ahjk27shi88";
const COOKIE_VALUE = "true";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

function parseCookies(header = "") {
  const cookies = {};
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k) {
      cookies[decodeURIComponent(k.trim())] = decodeURIComponent(
        v.join("=").trim()
      );
    }
  }
  return cookies;
}

function isAuthenticated(request) {
  const cookies = parseCookies(request.headers.get("Cookie") || "");
  return cookies[COOKIE_NAME] === COOKIE_VALUE;
}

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Auth endpoints
    if (url.pathname === "/__auth/set-cookie" && request.method === "POST") {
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

    if (url.pathname === "/__auth/logout") {
      const headers = new Headers({ Location: "/" });
      headers.append(
        "Set-Cookie",
        `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict; Secure`
      );
      return new Response(null, { status: 302, headers });
    }

    // Auth gate
    if (!isAuthenticated(request)) {
      return serveLoginPage();
    }

    // Download handler (protected)
    if (url.pathname.startsWith("/download/")) {
      const file = url.pathname.replace("/download/", "");
      const assetKey = file;

      try {
        const asset = await env.__STATIC_CONTENT.get(assetKey, {
          type: "stream",
        });

        if (!asset) {
          // Missing download → SPA fallback
          const index = await env.__STATIC_CONTENT.get("index.html", {
            type: "stream",
          });
          if (index) {
            return new Response(index, {
              status: 200,
              headers: { "Content-Type": "text/html; charset=UTF-8" },
            });
          }
          return new Response(
            "<!doctype html><html><head><title>App</title></head><body></body></html>",
            {
              status: 200,
              headers: { "Content-Type": "text/html; charset=UTF-8" },
            }
          );
        }

        const filename = file.split("/").pop() || "download";

        return new Response(asset, {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": `attachment; filename="${filename}"`,
          },
        });
      } catch {
        const index = await env.__STATIC_CONTENT.get("index.html", {
          type: "stream",
        });
        if (index) {
          return new Response(index, {
            status: 200,
            headers: { "Content-Type": "text/html; charset=UTF-8" },
          });
        }
        return new Response(
          "<!doctype html><html><head><title>App</title></head><body></body></html>",
          {
            status: 200,
            headers: { "Content-Type": "text/html; charset=UTF-8" },
          }
        );
      }
    }

    // Static assets + SPA fallback
    let pathname = url.pathname;

    if (pathname === "" || pathname === "/") pathname = "/index.html";
    if (pathname.endsWith("/")) pathname += "index.html";

    const assetKey = pathname.substring(1); // "." directory

    try {
      const asset = await env.__STATIC_CONTENT.get(assetKey, {
        type: "stream",
      });

      if (asset !== null) {
        return new Response(asset, {
          status: 200,
          headers: { "Content-Type": getMimeType(assetKey) },
        });
      }
    } catch (e) {
      console.error("Asset error:", e);
      // fall through to SPA fallback
    }

    // SPA fallback: always try index.html, never "Not Found"
    try {
      const index = await env.__STATIC_CONTENT.get("index.html", {
        type: "stream",
      });
      if (index) {
        return new Response(index, {
          status: 200,
          headers: { "Content-Type": "text/html; charset=UTF-8" },
        });
      }
    } catch (e) {
      console.error("Index fallback error:", e);
    }

    // Last-resort minimal HTML (no 404 text)
    return new Response(
      "<!doctype html><html><head><title>App</title></head><body></body></html>",
      {
        status: 200,
        headers: { "Content-Type": "text/html; charset=UTF-8" },
      }
    );
  },
};

function serveLoginPage() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>VexaCloud | User</title>
<style>
#auth-overlay { position: fixed; inset: 0; background: #0b1020; display: flex; justify-content: center; align-items: center; font-family: Arial, sans-serif; color: #f5f5f5; z-index: 2147483647; }
#auth-loading { display: flex; flex-direction: column; align-items: center; gap: 20px; }
.spinner { width: 44px; height: 44px; border: 4px solid #1e2a45; border-top-color: #4f8cff; border-radius: 50%; animation: spin 0.8s linear infinite; }
#auth-box { display: none; width: 100%; max-width: 420px; }
.container { background: #151a2b; padding: 24px; border-radius: 8px; box-shadow: 0 0 20px rgba(0,0,0,0.4); }
h1 { text-align: center; margin-bottom: 16px; }
.tabs { display: flex; margin-bottom: 16px; border-bottom: 1px solid #333; }
.tab { flex: 1; text-align: center; padding: 8px; cursor: pointer; color: #aaa; }
.tab.active { border-bottom: 2px solid #4f8cff; color: #fff; font-weight: bold; }
.tab-content { display: none; }
.tab-content.active { display: block; }
label { display: block; margin: 10px 0 4px; font-size: 14px; }
input { width: 100%; padding: 8px; border: 1px solid #333; border-radius: 4px; background: #0f1422; color: #f5f5f5; box-sizing: border-box; }
button { margin-top: 16px; width: 100%; padding: 10px; background: #4f8cff; color: #fff; border: none; border-radius: 4px; cursor: pointer; }
button:hover { background: #3a6fd1; }
.message { margin-top: 10px; min-height: 18px; font-size: 14px; }
.error { color: #ff6b6b; }
.success { color: #4cd964; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
</head>
<body>
<script>
(async function() {
  const COOKIE_NAME = "${COOKIE_NAME}";
  const SUPABASE_URL = "${SUPABASE_URL}";
  const SUPABASE_ANON_KEY = "${SUPABASE_ANON_KEY}";

  function setCookie(name, value, days) {
    const d = new Date();
    d.setTime(d.getTime() + days * 864e5);
    document.cookie =
      name +
      "=" +
      value +
      "; expires=" +
      d.toUTCString() +
      "; path=/; SameSite=Lax";
  }

  function getCookie(name) {
    const match = document.cookie.match(
      new RegExp("(^| )" + name + "=([^;]+)")
    );
    return match ? match[2] : null;
  }

  function generateID() {
    return String(100000 + Math.floor(Math.random() * 900000));
  }

  let userID = getCookie("userID") || generateID();
  if (!getCookie("userID")) setCookie("userID", userID, 365);

  const desiredPath = "/" + userID + "/";

  function checkBanAndSetup() {
    const banFile = "/banned/" + userID + ".html";
    fetch(banFile, { method: "HEAD", cache: "no-store" })
      .then((res) => {
        if (res.ok) {
          window.location.replace(banFile);
          return;
        }
        if (window.location.pathname !== desiredPath)
          history.replaceState(null, "", desiredPath);
        loadCronitor();
      })
      .catch(() => {
        if (window.location.pathname !== desiredPath)
          history.replaceState(null, "", desiredPath);
        loadCronitor();
      });
  }

  function loadCronitor() {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://rum.cronitor.io/script.js";
    document.head.appendChild(s);
    window.cronitor =
      window.cronitor ||
      function () {
        (window.cronitor.q = window.cronitor.q || []).push(arguments);
      };
    cronitor("config", { clientKey: "c983eb319c32e403949792590d38aae0" });
    cronitor("ping", {
      monitor: "user-id-" + userID,
      message: "User ID: " + userID,
      url: desiredPath,
    });
  }

  if (getCookie(COOKIE_NAME) === "true") return location.reload();

  // Load Supabase
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/@supabase/supabase-js@2";
    s.onload = res;
    s.onerror = rej;
    document.head.appendChild(s);
  });

  const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

  // Build UI
  const overlay = document.createElement("div");
  overlay.id = "auth-overlay";
  overlay.innerHTML = [
    '<div id="auth-loading">',
    '<div style="font-size:24px;font-weight:bold;color:#4f8cff">VexaCloud</div>',
    '<div class="spinner"></div>',
    "<div>Loading secure session...</div>",
    "</div>",
    '<div id="auth-box" class="container">',
    "<h1>VexaCloud | User</h1>",
    '<div class="tabs">',
    '<div class="tab" data-tab="signup">Create Account</div>',
    '<div class="tab active" data-tab="login">Log In</div>',
    "</div>",
    '<div id="signup" class="tab-content">',
    '<label>Username</label><input type="text" id="signup-username" autocomplete="username">',
    '<label>Password</label><input type="password" id="signup-password" autocomplete="new-password">',
    '<button id="signup-button">Create Account</button>',
    '<div id="signup-message" class="message"></div>',
    "</div>",
    '<div id="login" class="tab-content active">',
    '<label>Username</label><input type="text" id="login-username" autocomplete="username">',
    '<label>Password</label><input type="password" id="login-password" autocomplete="current-password">',
    '<button id="login-button">Log In</button>',
    '<div id="login-message" class="message"></div>',
    "</div>",
    "</div>",
  ].join("");

  document.body.appendChild(overlay);

  document.getElementById("auth-loading").style.display = "none";
  document.getElementById("auth-box").style.display = "block";

  checkBanAndSetup();

  // Tab logic
  overlay.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      overlay
        .querySelectorAll(".tab")
        .forEach((t) => t.classList.remove("active"));
      overlay
        .querySelectorAll(".tab-content")
        .forEach((c) => c.classList.remove("active"));
      tab.classList.add("active");
      overlay
        .querySelector("#" + tab.dataset.tab)
        .classList.add("active");
    });
  });

  // Signup
  overlay.querySelector("#signup-button").onclick = async () => {
    const msg = overlay.querySelector("#signup-message");
    const user = overlay
      .querySelector("#signup-username")
      .value.trim();
    const pass = overlay.querySelector("#signup-password").value;
    msg.textContent = "";
    msg.className = "message";
    try {
      const { data, error } = await supabase.auth.signUp({
        email: user + "@local.user",
        password: pass,
      });
      if (error) throw error;
      await supabase.from("profiles").insert({
        id: data.user.id,
        username: user,
        role: "user",
        allowed_user_ids: [userID],
      });
      msg.textContent = "Access request sent — pending approval";
      msg.classList.add("success");
    } catch (e) {
      msg.textContent = e.message || "Signup failed";
      msg.classList.add("error");
    }
  };

  // Login
  overlay.querySelector("#login-button").onclick = async () => {
    const msg = overlay.querySelector("#login-message");
    const user = overlay
      .querySelector("#login-username")
      .value.trim();
    const pass = overlay.querySelector("#login-password").value;
    msg.textContent = "";
    msg.className = "message";
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: user + "@local.user",
        password: pass,
      });
      if (error) throw error;

      const { data: profile, error: pErr } = await supabase
        .from("profiles")
        .select("role, allowed_user_ids")
        .eq("username", user)
        .single();

      if (pErr || !profile) throw new Error("Profile not approved.");

      if (
        profile.role === "admin" &&
        (profile.allowed_user_ids || []).includes(getCookie("userID"))
      ) {
        await fetch("/__auth/set-cookie", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ grant: "true" }),
        });
        msg.textContent = "Success — reloading...";
        msg.classList.add("success");
        setTimeout(() => location.reload(), 600);
      } else {
        throw new Error("Access Denied — pending admin approval");
      }
    } catch (e) {
      msg.textContent = e.message || "Login failed";
      msg.classList.add("error");
    }
  };
})();
</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self' https://unpkg.com https://rum.cronitor.io 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co https://rum.cronitor.io; img-src 'self' data:; frame-ancestors 'none';",
    },
  });
}
