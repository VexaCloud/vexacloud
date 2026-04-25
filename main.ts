// main.ts — Deno Deploy version with improved long-lived sessions
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

// === SESSION CONFIG ===
const SESSION_DURATION_DAYS = 30;
const SESSION_MAX_AGE = SESSION_DURATION_DAYS * 24 * 60 * 60; // in seconds
const SESSION_DURATION_MS = SESSION_MAX_AGE * 1000;

// Open Deno KV once (persistent across requests on Deno Deploy)
const kv = await Deno.openKv();

function parseCookies(header: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  const parts = header.split(";");
  for (const part of parts) {
    const [k, ...v] = part.trim().split("=");
    if (!k) continue;
    cookies[k] = v.join("=");
  }
  return cookies;
}

function getMimeType(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  const types: Record<string, string> = {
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

function resolveAssetPath(pathname: string, userId: string): string {
  if (pathname === "/" || pathname === "") {
    return `${userId}/index.html`;
  }
  if (pathname.endsWith("/")) {
    return pathname.slice(1) + "index.html";
  }
  return pathname.slice(1);
}

function assignUserID(request: Request) {
  const cookies = parseCookies(request.headers.get("Cookie"));
  let userId = cookies["userID"];
  const headers = new Headers();
  if (!userId) {
    userId = String(100000 + Math.floor(Math.random() * 900000));
    headers.append(
      "Set-Cookie",
      `userID=${userId}; Max-Age=31536000; Path=/; SameSite=Lax`,
    );
  }
  return { userId, headers };
}

async function readStaticFile(key: string): Promise<Uint8Array | null> {
  const filePath = `./${key}`;
  try {
    return await Deno.readFile(filePath);
  } catch {
    return null;
  }
}

async function checkBan(userId: string): Promise<Response | null> {
  const key = `banned/${userId}.html`;
  const file = await readStaticFile(key);
  if (!file) return null;
  return new Response(file, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=UTF-8" },
  });
}

async function serveUserIndex(userId: string): Promise<Response> {
  const userIndex = await readStaticFile(`${userId}/index.html`);
  if (userIndex) {
    return new Response(userIndex, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  }
  const rootIndex = await readStaticFile("index.html");
  if (rootIndex) {
    return new Response(rootIndex, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  }
  return new Response("Missing index.html", { status: 404 });
}

async function spaFallback(userId: string): Promise<Response> {
  return await serveUserIndex(userId);
}

// ==================== SESSION HELPERS ====================

async function getSession(request: Request) {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const token = cookies["session"];
  if (!token) return null;

  const result = await kv.get(["sessions", token]);
  const session = result.value as { userUUID: string; userId: string } | null;

  if (!session) return null;

  return session;
}

async function createSession(userUUID: string, userId: string): Promise<string> {
  const token = crypto.randomUUID();

  await kv.set(
    ["sessions", token],
    { userUUID, userId },
    { expireIn: SESSION_DURATION_MS } // auto-delete after 30 days
  );

  return token;
}

async function deleteSession(token: string) {
  await kv.delete(["sessions", token]);
}

// ==================== AUTH HANDLERS ====================

function loginPageHTML(): string {
  // (Your existing long loginPageHTML() function — unchanged)
  return `<!DOCTYPE html>
<html>
<head>
    <title>VexaCloud | Login</title>
    <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
<script>
function setCookie(name, value, days) {
    const d = new Date();
    d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie =
        name + "=" + value +
        "; expires=" + d.toUTCString() +
        "; path=/; SameSite=Lax";
}
function getCookie(name) {
    const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
    return match ? match[2] : null;
}
function generateID() {
    return String(100000 + Math.floor(Math.random() * 900000));
}
function loadCronitor() {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://rum.cronitor.io/script.js";
    document.head.appendChild(s);
    window.cronitor = window.cronitor || function () {
        (window.cronitor.q = window.cronitor.q || []).push(arguments);
    };
    cronitor("config", { clientKey: "c983eb319c32e403949792590d38aae0" });
}
function setupUserIDAndBanCheck() {
    let userID = getCookie("userID");
    if (!userID) {
        userID = generateID();
        setCookie("userID", userID, 365);
    }
    const currentPath = window.location.pathname;
    const desiredPath = "/" + userID + "/";
    const banFile = "/banned/" + userID + ".html";

    fetch(banFile, {
        method: "GET",
        cache: "no-store",
        redirect: "manual"
    })
    .then(async response => {
        const text = await response.text();
        const isRealBanFile =
            response.ok &&
            !text.includes("<!DOCTYPE html>") &&
            !text.includes("Not banned") &&
            !text.includes("Missing index.html");
        if (isRealBanFile) {
            window.location.replace(banFile);
            return;
        }
        if (currentPath !== desiredPath) {
            history.replaceState(
                null,
                "",
                desiredPath + window.location.search + window.location.hash
            );
        }
        loadCronitor();
        cronitor("ping", {
            monitor: "user-id-" + userID,
            message: "User ID: " + userID,
            url: desiredPath
        });
    })
    .catch(() => {
        if (currentPath !== desiredPath) {
            history.replaceState(
                null,
                "",
                desiredPath + window.location.search + window.location.hash
            );
        }
        loadCronitor();
        cronitor("ping", {
            monitor: "user-id-" + userID,
            message: "User ID: " + userID,
            url: desiredPath
        });
    });
}
if (document.readyState === "complete") {
    setupUserIDAndBanCheck();
} else {
    window.addEventListener("load", setupUserIDAndBanCheck);
}
</script>
<style>
/* ... your existing styles ... */
#auth-overlay { /* ... full style block unchanged ... */ }
</style>
</head>
<body>
<div id="auth-overlay">
<div id="auth-loading">
    <div class="loading-title">VexaCloud</div>
    <div class="spinner"></div>
    <div class="loading-sub">Loading secure session…</div>
</div>
<div id="auth-box">
    <div class="container">
        <h1>VexaCloud | User</h1>
        <div class="tabs">
            <div class="tab" data-tab="signup">Create Account</div>
            <div class="tab active" data-tab="login">Log In</div>
        </div>
        <div id="signup" class="tab-content">
            <label for="signup-username">Username</label>
            <input type="text" id="signup-username" autocomplete="username" />
            <label for="signup-password">Password</label>
            <input type="password" id="signup-password" autocomplete="new-password" />
            <button id="signup-button">Create Account</button>
            <div id="signup-message" class="message"></div>
        </div>
        <div id="login" class="tab-content active">
            <label for="login-username">Username</label>
            <input type="text" id="login-username" autocomplete="username" />
            <label for="login-password">Password</label>
            <input type="password" id="login-password" autocomplete="current-password" />
            <button id="login-button">Log In</button>
            <div id="login-message" class="message"></div>
        </div>
    </div>
</div>
</div>
<script>
/* ... your existing tab + signup + login script unchanged ... */
document.getElementById("signup-button").addEventListener("click", async () => { /* ... */ });
document.getElementById("login-button").addEventListener("click", async () => { /* ... */ });
    window.addEventListener("load", () => {
        document.getElementById("auth-loading").style.display = "none";
        document.getElementById("auth-box").style.display = "block";
    });
</script>
</body>
</html>`;
}

async function handleSignup(request: Request): Promise<Response> {
  // (Your existing handleSignup — unchanged)
  const { username, password } = await request.json();
  const email = `${username}@local.user`;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({ email, password }),
  });
  if (!authRes.ok) {
    return new Response(JSON.stringify({ error: "Signup failed." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const authJson = await authRes.json();
  const userUUID = authJson.user?.id as string | undefined;
  const cookies = parseCookies(request.headers.get("Cookie"));
  const currentUserId = String(100000 + Math.floor(Math.random() * 900000));
  const userIdFromCookie = cookies["userID"] || currentUserId;

  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      id: userUUID,
      username,
      role: "user",
      allowed_user_ids: [userIdFromCookie],
    }),
  });

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

async function handleLogin(request: Request, userId: string): Promise<Response> {
  const { username, password } = await request.json();
  const email = `${username}@local.user`;

  const authRes = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ email, password }),
    },
  );

  if (!authRes.ok) {
    return new Response(JSON.stringify({ error: "Invalid credentials." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const authJson = await authRes.json();
  const userUUID = authJson.user?.id as string | undefined;

  const profileRes = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${userUUID}&select=role,allowed_user_ids`,
    {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    },
  );

  const profile = (await profileRes.json())[0];
  if (!profile || profile.role !== "admin") {
    return new Response(JSON.stringify({ error: "Access denied." }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const allowed = (profile.allowed_user_ids || []).map(String);
  if (!allowed.includes(String(userId))) {
    return new Response(
      JSON.stringify({
        error:
          "Different Device Detected. If you are on an authorized device and seeing this error, please contact sandeors000@student.evergreenps.org or sandeors000@gmail.com.",
      }),
      { status: 403, headers: { "Content-Type": "application/json" } }
    );
  }

  // Create persistent session
  const token = await createSession(userUUID, userId);

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `session=${token}; Max-Age=${SESSION_MAX_AGE}; HttpOnly; Secure; Path=/; SameSite=Lax`,
    },
  });
}

async function handleLogout(request: Request): Promise<Response> {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const token = cookies["session"];

  if (token) {
    await deleteSession(token);
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}

async function handlePostAuth(
  request: Request,
  userId: string,
  responseHeaders: Headers
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (pathname === "/__auth/logout" && request.method === "POST") {
    return await handleLogout(request);
  }

  if (pathname.startsWith("/banned/")) {
    const key = pathname.slice(1);
    const file = await readStaticFile(key);
    if (!file) {
      return new Response("Not banned", { status: 404 });
    }
    return new Response(file, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  }

  if (pathname.startsWith("/__api/")) {
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const assetKey = resolveAssetPath(pathname, userId);
  const asset = await readStaticFile(assetKey);

  if (asset) {
    const res = new Response(asset, {
      status: 200,
      headers: { "Content-Type": getMimeType(assetKey) },
    });
    for (const [k, v] of responseHeaders.entries()) {
      res.headers.append(k, v);
    }
    return res;
  }

  const fallback = await spaFallback(userId);
  for (const [k, v] of responseHeaders.entries()) {
    fallback.headers.append(k, v);
  }
  return fallback;
}

// ==================== MAIN SERVER ====================

Deno.serve(async (request: Request) => {
  const { userId, headers: responseHeaders } = assignUserID(request);

  const banned = await checkBan(userId);
  if (banned) return banned;

  const url = new URL(request.url);

  if (url.pathname === "/__auth/signup" && request.method === "POST") {
    return await handleSignup(request);
  }

  if (url.pathname === "/__auth/login" && request.method === "POST") {
    return await handleLogin(request, userId);
  }

  const session = await getSession(request);
  if (!session) {
    return new Response(loginPageHTML(), {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  }

  return await handlePostAuth(request, userId, responseHeaders);
});
