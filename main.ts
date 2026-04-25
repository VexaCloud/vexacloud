// main.ts — Full version with 1-day persistent sessions
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

// === SESSION CONFIG — 1 DAY ===
const SESSION_MAX_AGE = 24 * 60 * 60;        // 1 day in seconds
const SESSION_DURATION_MS = SESSION_MAX_AGE * 1000;

const sessions = new Map<string, { 
  userUUID: string; 
  userId: string; 
  expiresAt: number; 
}>();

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

function cleanupSessions() {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt < now) {
      sessions.delete(token);
    }
  }
}

function getSession(request: Request) {
  cleanupSessions();
  const cookies = parseCookies(request.headers.get("Cookie"));
  const token = cookies["session"];
  if (!token) return null;

  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessions.delete(token);
    return null;
  }
  return session;
}

function createSession(userUUID: string, userId: string): string {
  const token = crypto.randomUUID();
  sessions.set(token, {
    userUUID,
    userId,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  });
  return token;
}

function deleteSession(token: string) {
  sessions.delete(token);
}

// ==================== YOUR ORIGINAL LOGIN PAGE HTML ====================

function loginPageHTML(): string {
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
#auth-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    min-height: 100vh;
    min-height: 100dvh;
    background: #0b1020;
    z-index: 2147483647;
    isolation: isolate;
    transform: translateZ(0);
    display: flex;
    justify-content: center;
    align-items: center;
    overflow: auto;
    font-family: Arial, sans-serif;
    color: #f5f5f5;
}
#auth-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
}
#auth-loading .loading-title {
    font-size: 24px;
    font-weight: bold;
    color: #4f8cff;
    letter-spacing: 2px;
    text-transform: uppercase;
}
#auth-loading .loading-sub {
    font-size: 14px;
    color: #556;
    letter-spacing: 1px;
}
#auth-loading .spinner {
    width: 44px;
    height: 44px;
    border: 4px solid #1e2a45;
    border-top-color: #4f8cff;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
}
#auth-box {
    display: none;
    width: 100%;
}
#auth-box .container {
    background: #151a2b;
    padding: 20px 24px;
    border-radius: 8px;
    width: 100%;
    max-width: 420px;
    box-shadow: 0 0 20px rgba(0,0,0,0.4);
    margin: 20px auto;
}
#auth-overlay h1 { text-align: center; margin-bottom: 16px; font-size: 20px; }
#auth-overlay .tabs { display: flex; margin-bottom: 16px; border-bottom: 1px solid #333; }
#auth-overlay .tab { flex: 1; text-align: center; padding: 8px 0; cursor: pointer; border-bottom: 2px solid transparent; color: #aaa; user-select: none; }
#auth-overlay .tab.active { border-bottom-color: #4f8cff; color: #fff; font-weight: bold; }
#auth-overlay .tab-content { display: none; }
#auth-overlay .tab-content.active { display: block; }
#auth-overlay label { display: block; margin-top: 10px; margin-bottom: 4px; font-size: 14px; }
#auth-overlay input[type="text"],
#auth-overlay input[type="password"] {
    width: 100%; padding: 8px; border-radius: 4px;
    border: 1px solid #333; background: #0f1422;
    color: #f5f5f5; box-sizing: border-box; font-size: 14px;
}
#auth-overlay button {
    margin-top: 16px; width: 100%; padding: 10px;
    border: none; border-radius: 4px; background: #4f8cff;
    color: #fff; font-size: 15px; cursor: pointer;
}
#auth-overlay button:hover { background: #3a6fd1; }
#auth-overlay .message { margin-top: 10px; font-size: 14px; min-height: 18px; }
#auth-overlay .error { color: #ff6b6b; }
#auth-overlay .success { color: #4cd964; }
@keyframes spin { to { transform: rotate(360deg); } }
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
document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById(tab.dataset.tab).classList.add("active");
    });
});
document.getElementById("signup-button").addEventListener("click", async () => {
    const username = document.getElementById("signup-username").value.trim();
    const password = document.getElementById("signup-password").value;
    const msg = document.getElementById("signup-message");
    msg.textContent = "";
    if (!username || !password) {
        msg.textContent = "Enter username and password.";
        msg.className = "message error";
        return;
    }
    const res = await fetch("/__auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
        msg.textContent = data.error || "Signup failed.";
        msg.className = "message error";
        return;
    }
    msg.textContent = "Signup request submitted. Your account is pending approval.";
    msg.className = "message success";
});
document.getElementById("login-button").addEventListener("click", async () => {
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;
    const msg = document.getElementById("login-message");
    msg.textContent = "";
    if (!username || !password) {
        msg.textContent = "Enter username and password.";
        msg.className = "message error";
        return;
    }
    const res = await fetch("/__auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
        msg.textContent = data.error || "Login failed.";
        msg.className = "message error";
        return;
    }
    location.reload();
});
    window.addEventListener("load", () => {
        document.getElementById("auth-loading").style.display = "none";
        document.getElementById("auth-box").style.display = "block";
    });
</script>
</body>
</html>`;
}

// ==================== YOUR ORIGINAL AUTH HANDLERS ====================

async function handleSignup(request: Request): Promise<Response> {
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

async function handleLogin(
  request: Request,
  userId: string,
): Promise<Response> {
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
      {
        status: 403,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const token = createSession(userUUID, userId);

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
    deleteSession(token);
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
  responseHeaders: Headers,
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
  const { userId, headers: userIdHeaders } = assignUserID(request);

  const banned = await checkBan(userId);
  if (banned) return banned;

  const url = new URL(request.url);

  if (url.pathname === "/__auth/signup" && request.method === "POST") {
    return await handleSignup(request);
  }
  if (url.pathname === "/__auth/login" && request.method === "POST") {
    return await handleLogin(request, userId);
  }

  const session = getSession(request);
  if (!session) {
    return new Response(loginPageHTML(), {
      status: 200,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  }

  // CRITICAL: Re-apply the session cookie on EVERY response (this fixes the 1-minute logout)
  const responseHeaders = new Headers(userIdHeaders);
  const cookies = parseCookies(request.headers.get("Cookie"));
  const currentToken = cookies["session"];
  if (currentToken) {
    responseHeaders.set(
      "Set-Cookie",
      `session=${currentToken}; Max-Age=${SESSION_MAX_AGE}; HttpOnly; Secure; Path=/; SameSite=Lax`
    );
  }

  return await handlePostAuth(request, userId, responseHeaders);
});
