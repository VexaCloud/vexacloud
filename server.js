import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Supabase config (unchanged)
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

const sessions = new Map();
const SESSION_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes idle timeout
const STATIC_ROOT = __dirname;

// Middleware
app.use(express.json());
app.use(cookieParser());
// NOTE: express.static is intentionally removed here.
// All file serving now happens inside the authenticated route handler below,
// so no file can be accessed without a valid session.

function getMimeType(filePath) {
    const ext = path.extname(filePath).toLowerCase().slice(1);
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
    };
    return types[ext] || "application/octet-stream";
}

function resolveAssetPath(pathname, userId) {
    if (pathname === "/" || pathname === "") return `${userId}/index.html`;
    if (pathname.endsWith("/")) return pathname.slice(1) + "index.html";
    return pathname.slice(1);
}

function assignUserIDAndCheckBan(req, res) {
    let userId = req.cookies.userID;
    if (!userId) {
        userId = String(100000 + Math.floor(Math.random() * 900000));
        res.cookie("userID", userId, {
            maxAge: 31536000 * 1000,
            path: "/",
            sameSite: "lax"
        });
    }
    return { userId };
}

async function checkBan(userId) {
    const banPath = path.join(STATIC_ROOT, `banned/${userId}.html`);
    try {
        await fs.access(banPath);
        return await fs.readFile(banPath, "utf-8");
    } catch {
        return null;
    }
}

async function serveUserIndex(userId) {
    const userIndex = path.join(STATIC_ROOT, `${userId}/index.html`);
    const fallbackIndex = path.join(STATIC_ROOT, "index.html");
    try {
        await fs.access(userIndex);
        return await fs.readFile(userIndex, "utf-8");
    } catch {
        return await fs.readFile(fallbackIndex, "utf-8");
    }
}

// Returns the session if it exists AND has been active within the last 10 minutes.
// If valid, resets the idle timer (sliding expiry).
// If expired, removes it from the map so it cannot be reused.
function getSession(req, res) {
    const token = req.cookies.session;
    if (!token) return null;

    const session = sessions.get(token);
    if (!session) return null;

    const now = Date.now();
    if (now - session.lastActive > SESSION_TIMEOUT_MS) {
        // Session has been idle for more than 10 minutes — invalidate it.
        sessions.delete(token);
        // Clear the cookie so the browser doesn't keep sending it.
        res.clearCookie("session", { path: "/" });
        return null;
    }

    // Reset the idle timer on every authenticated request.
    session.lastActive = now;
    return session;
}

// Periodically sweep the sessions map to clean up entries that were never
// refreshed (e.g. from users who closed the tab without further requests).
setInterval(() => {
    const now = Date.now();
    for (const [token, session] of sessions) {
        if (now - session.lastActive > SESSION_TIMEOUT_MS) {
            sessions.delete(token);
        }
    }
}, SESSION_TIMEOUT_MS);

// ====================== FULL ORIGINAL LOGIN PAGE ======================
function loginPageHTML() {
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
        document.cookie = name + "=" + value + "; expires=" + d.toUTCString() + "; path=/; SameSite=Lax";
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
        window.cronitor = window.cronitor || function () { (window.cronitor.q = window.cronitor.q || []).push(arguments); };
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
        fetch(banFile, { method: "HEAD", cache: "no-store", redirect: "manual" })
        .then(response => {
            const isRealBanFile = response.ok && response.type === "basic" && response.redirected === false;
            if (isRealBanFile) {
                window.location.replace(banFile);
                return;
            }
            if (currentPath !== desiredPath) {
                history.replaceState(null, "", desiredPath + window.location.search + window.location.hash);
            }
            loadCronitor();
            cronitor("ping", { monitor: "user-id-" + userID, message: "User ID: " + userID, url: desiredPath });
        })
        .catch(() => {
            if (currentPath !== desiredPath) {
                history.replaceState(null, "", desiredPath + window.location.search + window.location.hash);
            }
            loadCronitor();
            cronitor("ping", { monitor: "user-id-" + userID, message: "User ID: " + userID, url: desiredPath });
        });
    }
    if (document.readyState === "complete") {
        setupUserIDAndBanCheck();
    } else {
        window.addEventListener("load", setupUserIDAndBanCheck);
    }
    </script>
    <style>
    #auth-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; min-height: 100vh; min-height: 100dvh; background: #0b1020; z-index: 2147483647; isolation: isolate; transform: translateZ(0); display: flex; justify-content: center; align-items: center; overflow: auto; font-family: Arial, sans-serif; color: #f5f5f5; }
    #auth-loading { display: flex; flex-direction: column; align-items: center; gap: 20px; }
    #auth-loading .loading-title { font-size: 24px; font-weight: bold; color: #4f8cff; letter-spacing: 2px; text-transform: uppercase; }
    #auth-loading .loading-sub { font-size: 14px; color: #556; letter-spacing: 1px; }
    #auth-loading .spinner { width: 44px; height: 44px; border: 4px solid #1e2a45; border-top-color: #4f8cff; border-radius: 50%; animation: spin 0.8s linear infinite; }
    #auth-box { display: none; width: 100%; }
    #auth-box .container { background: #151a2b; padding: 20px 24px; border-radius: 8px; width: 100%; max-width: 420px; box-shadow: 0 0 20px rgba(0,0,0,0.4); margin: 20px auto; }
    #auth-overlay h1 { text-align: center; margin-bottom: 16px; font-size: 20px; }
    #auth-overlay .tabs { display: flex; margin-bottom: 16px; border-bottom: 1px solid #333; }
    #auth-overlay .tab { flex: 1; text-align: center; padding: 8px 0; cursor: pointer; border-bottom: 2px solid transparent; color: #aaa; user-select: none; }
    #auth-overlay .tab.active { border-bottom-color: #4f8cff; color: #fff; font-weight: bold; }
    #auth-overlay .tab-content { display: none; }
    #auth-overlay .tab-content.active { display: block; }
    #auth-overlay label { display: block; margin-top: 10px; margin-bottom: 4px; font-size: 14px; }
    #auth-overlay input[type="text"], #auth-overlay input[type="password"] { width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #333; background: #0f1422; color: #f5f5f5; box-sizing: border-box; font-size: 14px; }
    #auth-overlay button { margin-top: 16px; width: 100%; padding: 10px; border: none; border-radius: 4px; background: #4f8cff; color: #fff; font-size: 15px; cursor: pointer; }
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

// ====================== AUTH HANDLERS ======================
async function handleSignup(req, res) {
    const { username, password } = req.body;
    const email = `${username}@local.user`;

    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ email, password })
    });

    if (!authRes.ok) return res.status(400).json({ error: "Signup failed." });

    const authJson = await authRes.json();
    const userUUID = authJson.user?.id;
    const userIdFromCookie = req.cookies.userID || String(100000 + Math.floor(Math.random() * 900000));

    await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, Prefer: "return=minimal" },
        body: JSON.stringify({ id: userUUID, username, role: "user", allowed_user_ids: [userIdFromCookie] })
    });

    res.json({ ok: true });
}

async function handleLogin(req, res) {
    const { username, password } = req.body;
    const email = `${username}@local.user`;
    const userId = req.cookies.userID;

    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ email, password })
    });

    if (!authRes.ok) return res.status(401).json({ error: "Invalid credentials." });

    const authJson = await authRes.json();
    const userUUID = authJson.user?.id;

    const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userUUID}&select=role,allowed_user_ids`, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    });

    const profiles = await profileRes.json();
    const profile = profiles[0];

    if (!profile || profile.role !== "admin") return res.status(403).json({ error: "Access denied." });

    const allowed = (profile.allowed_user_ids || []).map(String);
    if (!allowed.includes(String(userId))) {
        return res.status(403).json({
            error: "Different Device Detected. If you are on an authorized device and seeing this error, please contact sandeors000@student.evergreenps.org or sandeors000@gmail.com."
        });
    }

    const token = crypto.randomUUID();
    // Store lastActive timestamp for idle timeout tracking.
    sessions.set(token, { userUUID, userId, lastActive: Date.now() });

    res.cookie("session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        sameSite: "lax"
        // No maxAge — cookie lives until browser close (server-side timeout controls expiry).
    });

    res.json({ ok: true });
}

// ====================== ROUTES ======================
app.post("/__auth/signup", handleSignup);
app.post("/__auth/login", handleLogin);

// Ban file route — unauthenticated intentionally (needed to redirect banned users).
app.get("/banned/:userId.html", async (req, res) => {
    const content = await checkBan(req.params.userId);
    if (!content) return res.status(404).send("Not banned");
    res.set("Content-Type", "text/html; charset=UTF-8");
    res.send(content);
});

app.get("/__api/*", (req, res) => res.json({ ok: true }));

// ====================== MAIN HANDLER ======================
// All other routes — including every static file — go through auth first.
// Without a valid, non-expired session nothing on disk is ever served.
app.use(async (req, res) => {
    const { userId } = assignUserIDAndCheckBan(req, res);

    const banContent = await checkBan(userId);
    if (banContent) return res.send(banContent);

    // Pass res so getSession can clear an expired cookie.
    const session = getSession(req, res);
    if (!session) return res.send(loginPageHTML());

    // Only reach here with a valid, active session.
    const pathname = req.path;
    const assetKey = resolveAssetPath(pathname, userId);
    const assetPath = path.join(STATIC_ROOT, assetKey);

    // Prevent path traversal — ensure the resolved path stays inside STATIC_ROOT.
    if (!assetPath.startsWith(STATIC_ROOT + path.sep) && assetPath !== STATIC_ROOT) {
        return res.status(403).send("Forbidden");
    }

    try {
        await fs.access(assetPath);
        res.set("Content-Type", getMimeType(assetKey));
        return res.sendFile(assetPath);
    } catch {
        const indexContent = await serveUserIndex(userId);
        res.set("Content-Type", "text/html; charset=UTF-8");
        res.send(indexContent);
    }
});

app.listen(PORT, () => {
    console.log(`🚀 VexaCloud server is running on http://localhost:${PORT}`);
    console.log(`All static files are served from: ${STATIC_ROOT}`);
});
