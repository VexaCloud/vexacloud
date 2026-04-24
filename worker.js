import manifestJSON from "__STATIC_CONTENT_MANIFEST"

const assetManifest = JSON.parse(manifestJSON)
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co"
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI"

const sessions = new Map()

function parseCookies(header) {
  const cookies = {}
  if (!header) return cookies
  const parts = header.split(";")
  for (const part of parts) {
    const [k, ...v] = part.trim().split("=")
    if (!k) continue
    cookies[k] = v.join("=")
  }
  return cookies
}

function generateUserId() {
  return String(100000 + Math.floor(Math.random() * 900000))
}

function getMimeType(path) {
  const ext = path.split(".").pop().toLowerCase()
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
    ico: "image/x-icon"
  }
  return types[ext] || "application/octet-stream"
}

async function serveIndex(env, userId) {
  const candidate = `${userId}/index.html`
  const mapped = assetManifest[candidate] || assetManifest["index.html"] || "index.html"
  const index = await env.__STATIC_CONTENT.get(mapped, { type: "stream" })
  if (!index) {
    return new Response("<!doctype html><html><head><title>App</title></head><body></body></html>", {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" }
    })
  }
  return new Response(index, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=UTF-8" }
  })
}

async function checkBan(env, userId) {
  const key = assetManifest[`banned/${userId}.html`] || `banned/${userId}.html`
  const asset = await env.__STATIC_CONTENT.get(key, { type: "stream" })
  if (!asset) return null
  return new Response(asset, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=UTF-8" }
  })
}

function loginPageHTML() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Login</title>
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  :root {
    color-scheme: dark;
    --bg: #050509;
    --card-bg: #0b0b12;
    --border: #1f1f2b;
    --accent: #4f46e5;
    --accent-soft: rgba(79,70,229,0.12);
    --text: #f9fafb;
    --muted: #9ca3af;
    --danger: #f97373;
    --radius: 14px;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle at top, #111827 0, #020617 55%, #000 100%);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
    color: var(--text);
  }
  .shell {
    width: 100%;
    max-width: 420px;
    padding: 24px;
  }
  .card {
    background: radial-gradient(circle at top left, rgba(79,70,229,0.18), transparent 55%),
                radial-gradient(circle at bottom right, rgba(15,23,42,0.9), #020617 70%);
    border-radius: var(--radius);
    border: 1px solid rgba(148,163,184,0.18);
    box-shadow:
      0 18px 45px rgba(15,23,42,0.85),
      0 0 0 1px rgba(15,23,42,0.9);
    padding: 24px 22px 22px;
    backdrop-filter: blur(18px);
  }
  .header {
    margin-bottom: 18px;
  }
  .title-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 4px;
  }
  .logo-dot {
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: radial-gradient(circle at 30% 20%, #e5e7eb, #9ca3af 40%, #4b5563 100%);
    box-shadow:
      0 0 0 1px rgba(15,23,42,0.9),
      0 10px 18px rgba(15,23,42,0.9);
    position: relative;
    overflow: hidden;
  }
  .logo-dot::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 30% 20%, rgba(255,255,255,0.7), transparent 55%);
    mix-blend-mode: screen;
  }
  .title {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.03em;
  }
  .subtitle {
    font-size: 12px;
    color: var(--muted);
  }
  .field-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 10px;
  }
  .label-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  label {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
  }
  .input-wrap {
    position: relative;
  }
  input {
    width: 100%;
    padding: 9px 10px;
    border-radius: 9px;
    border: 1px solid rgba(148,163,184,0.35);
    background: rgba(15,23,42,0.9);
    color: var(--text);
    font-size: 13px;
    outline: none;
    transition: border-color 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
  }
  input::placeholder {
    color: rgba(148,163,184,0.7);
  }
  input:focus {
    border-color: rgba(129,140,248,0.9);
    box-shadow: 0 0 0 1px rgba(129,140,248,0.5);
    background: rgba(15,23,42,0.98);
  }
  .error {
    margin-top: 8px;
    font-size: 11px;
    color: var(--danger);
    min-height: 14px;
  }
  .button-row {
    margin-top: 16px;
    display: flex;
    gap: 8px;
    align-items: center;
  }
  button {
    flex: 1;
    border: none;
    border-radius: 999px;
    padding: 9px 12px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    background: linear-gradient(135deg, #4f46e5, #6366f1);
    color: #f9fafb;
    box-shadow:
      0 10px 25px rgba(79,70,229,0.55),
      0 0 0 1px rgba(15,23,42,0.9);
    transition: transform 0.08s ease, box-shadow 0.08s ease, filter 0.08s ease;
  }
  button:hover {
    filter: brightness(1.05);
    transform: translateY(-0.5px);
    box-shadow:
      0 14px 30px rgba(79,70,229,0.7),
      0 0 0 1px rgba(15,23,42,0.9);
  }
  button:active {
    transform: translateY(0.5px);
    box-shadow:
      0 8px 18px rgba(79,70,229,0.6),
      0 0 0 1px rgba(15,23,42,0.9);
  }
  .status {
    font-size: 11px;
    color: var(--muted);
  }
</style>
</head>
<body>
<div class="shell">
  <div class="card">
    <div class="header">
      <div class="title-row">
        <div class="logo-dot"></div>
        <div class="title">Sign in to continue</div>
      </div>
      <div class="subtitle">Access is restricted to registered devices and accounts.</div>
    </div>
    <div class="field-group">
      <div>
        <div class="label-row">
          <label for="username">Username</label>
        </div>
        <div class="input-wrap">
          <input id="username" autocomplete="username" placeholder="your.username" />
        </div>
      </div>
      <div>
        <div class="label-row">
          <label for="password">Password</label>
        </div>
        <div class="input-wrap">
          <input id="password" type="password" autocomplete="current-password" placeholder="••••••••" />
        </div>
      </div>
    </div>
    <div class="error" id="error"></div>
    <div class="button-row">
      <button id="loginBtn">Continue</button>
      <div class="status" id="status"></div>
    </div>
  </div>
</div>
<script>
  const btn = document.getElementById("loginBtn");
  const err = document.getElementById("error");
  const statusEl = document.getElementById("status");
  btn.addEventListener("click", async () => {
    err.textContent = "";
    statusEl.textContent = "Verifying…";
    btn.disabled = true;
    try {
      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value;
      if (!username || !password) {
        err.textContent = "Enter both username and password.";
        statusEl.textContent = "";
        btn.disabled = false;
        return;
      }
      const res = await fetch("/__auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data && data.error === "device_changed") {
          err.textContent = data.message || "Device mismatch. Please contact support.";
        } else if (data && data.error === "access_denied") {
          err.textContent = "Access denied for this account.";
        } else if (data && data.error === "invalid_credentials") {
          err.textContent = "Invalid username or password.";
        } else {
          err.textContent = "Login failed. Try again.";
        }
        statusEl.textContent = "";
        btn.disabled = false;
        return;
      }
      statusEl.textContent = "Success. Loading…";
      location.reload();
    } catch (e) {
      err.textContent = "Network error. Try again.";
      statusEl.textContent = "";
      btn.disabled = false;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") btn.click();
  });
</script>
</body>
</html>`
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const pathname = url.pathname
    const cookies = parseCookies(request.headers.get("Cookie") || "")
    let userId = cookies["userID"]
    const responseHeaders = new Headers()

    if (!userId) {
      userId = generateUserId()
      responseHeaders.append(
        "Set-Cookie",
        `userID=${userId}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax`
      )
    }

    const banned = await checkBan(env, userId)
    if (banned) {
      for (const [k, v] of responseHeaders.entries()) banned.headers.append(k, v)
      return banned
    }

    if (pathname === "/__auth/login" && request.method === "POST") {
      let body
      try {
        body = await request.json()
      } catch {
        return new Response(JSON.stringify({ error: "bad_request" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        })
      }

      const username = String(body.username || "").trim()
      const password = String(body.password || "")

      if (!username || !password) {
        return new Response(JSON.stringify({ error: "missing_credentials" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        })
      }

      const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          email: `${username}@local.user`,
          password
        })
      })

      if (!authRes.ok) {
        return new Response(JSON.stringify({ error: "invalid_credentials" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        })
      }

      const authJson = await authRes.json()
      const user = authJson.user || authJson
      const userUUID = user.id
      if (!userUUID) {
        return new Response(JSON.stringify({ error: "invalid_user" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        })
      }

      const profileRes = await fetch(
        `${SUPABASE_URL}/rest/v1/profiles?select=role,allowed_user_ids&id=eq.${encodeURIComponent(
          userUUID
        )}`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Accept: "application/json"
          }
        }
      )

      if (!profileRes.ok) {
        return new Response(JSON.stringify({ error: "profile_error" }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        })
      }

      const profiles = await profileRes.json()
      const profile = profiles[0]

      if (!profile || profile.role !== "admin") {
        return new Response(JSON.stringify({ error: "access_denied" }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        })
      }

      const allowed = Array.isArray(profile.allowed_user_ids)
        ? profile.allowed_user_ids.map(String)
        : []

      if (!allowed.includes(String(userId))) {
        return new Response(
          JSON.stringify({
            error: "device_changed",
            message: "Please contact sandeors000@gmail.com your device has changed."
          }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" }
          }
        )
      }

      const token = crypto.randomUUID()
      sessions.set(token, {
        userId,
        userUUID,
        createdAt: Date.now()
      })

      responseHeaders.append(
        "Set-Cookie",
        `session=${token}; HttpOnly; Secure; Path=/; SameSite=Lax`
      )

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: responseHeaders
      })
    }

    const sessionToken = cookies["session"]
    const session = sessionToken ? sessions.get(sessionToken) : null

    if (!session) {
      const html = loginPageHTML()
      const res = new Response(html, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=UTF-8" }
      })
      for (const [k, v] of responseHeaders.entries()) res.headers.append(k, v)
      return res
    }

    if (pathname.startsWith("/__api/")) {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    }

    let assetPath = pathname
    if (assetPath === "" || assetPath === "/") {
      assetPath = `/${userId}/index.html`
    } else if (assetPath.endsWith("/")) {
      assetPath = assetPath + "index.html"
    }

    const assetKey = assetPath.startsWith("/") ? assetPath.slice(1) : assetPath
    const mappedKey = assetManifest[assetKey] || assetKey

    try {
      const asset = await env.__STATIC_CONTENT.get(mappedKey, { type: "stream" })
      if (asset) {
        const res = new Response(asset, {
          status: 200,
          headers: { "Content-Type": getMimeType(assetKey) }
        })
        for (const [k, v] of responseHeaders.entries()) res.headers.append(k, v)
        return res
      }
      const indexRes = await serveIndex(env, userId)
      for (const [k, v] of responseHeaders.entries()) indexRes.headers.append(k, v)
      return indexRes
    } catch {
      const indexRes = await serveIndex(env, userId)
      for (const [k, v] of responseHeaders.entries()) indexRes.headers.append(k, v)
      return indexRes
    }
  }
}
