import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import crypto from "crypto";
import https from "https";
import http from "http";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Supabase config
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

const sessions = new Map();
const SESSION_TIMEOUT_MS = 10 * 60 * 1000;
const STATIC_ROOT = __dirname;

// ====================== MIDDLEWARE ======================
app.use(express.json());
app.use(cookieParser());

// ====================== HELPERS ======================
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
        res.cookie("userID", userId, { maxAge: 31536000 * 1000, path: "/", sameSite: "lax" });
    }
    return { userId };
}

async function checkBan(userId) {
    try {
        return await fs.readFile(path.join(STATIC_ROOT, `banned/${userId}.html`), "utf-8");
    } catch {
        return null;
    }
}

async function serveUserIndex(userId) {
    const userIndex = path.join(STATIC_ROOT, `${userId}/index.html`);
    const fallback = path.join(STATIC_ROOT, "index.html");
    try {
        await fs.access(userIndex);
        return await fs.readFile(userIndex, "utf-8");
    } catch {
        return await fs.readFile(fallback, "utf-8");
    }
}

function getSession(req, res) {
    const token = req.cookies.session;
    if (!token) return null;
    const session = sessions.get(token);
    if (!session) return null;

    if (Date.now() - session.lastActive > SESSION_TIMEOUT_MS) {
        sessions.delete(token);
        res.clearCookie("session", { path: "/" });
        return null;
    }
    session.lastActive = Date.now();
    return session;
}

setInterval(() => {
    const now = Date.now();
    for (const [token, s] of sessions) {
        if (now - s.lastActive > SESSION_TIMEOUT_MS) sessions.delete(token);
    }
}, SESSION_TIMEOUT_MS);

// ====================== ANTI-PIRACY ======================
function isForbiddenFile(assetPath) {
    const lower = assetPath.toLowerCase();
    const forbidden = ['server.js', '.env', 'package.json', 'package-lock.json', 'tsconfig.json', 'readme.md', 'dockerfile'];
    return forbidden.some(f => lower.endsWith(f) || lower.includes('/' + f));
}

// ====================== HTML REWRITER ======================
function rewriteExternalUrls(html) {
    return html.replace(
        /(src|href|action|data|srcset)=["']?(https?:\/\/[^"'\s>]+)/gi,
        (match, attr, url) => `${attr}="/proxy/${url}"`
    );
}

// ====================== PROXY ======================
app.get("/proxy/*", async (req, res) => {
    let targetUrl = req.path.slice(7);
    if (!targetUrl.startsWith("http")) return res.status(400).send("Invalid proxy URL");

    try {
        const protocol = targetUrl.startsWith("https:") ? https : http;
        const proxyReq = protocol.get(targetUrl, (proxyRes) => {
            res.set("Content-Type", proxyRes.headers["content-type"] || "application/octet-stream");
            res.set("Cache-Control", "public, max-age=7200");
            proxyRes.pipe(res);
        });
        proxyReq.on("error", () => res.status(502).send("Proxy error"));
    } catch (e) {
        res.status(502).send("Proxy failed");
    }
});

// ====================== FULL LOGIN PAGE ======================
function loginPageHTML() {
    return `<!DOCTYPE html>
<html>
<head>
    <title>VexaCloud | Login</title>
    <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script>
    // ... (your existing cookie, ID, ban check, cronitor code remains unchanged)
    function setCookie(name, value, days) { /* ... */ }
    function getCookie(name) { /* ... */ }
    function generateID() { /* ... */ }
    function loadCronitor() { /* ... */ }
    function setupUserIDAndBanCheck() { /* ... */ }

    if (document.readyState === "complete") {
        setupUserIDAndBanCheck();
    } else {
        window.addEventListener("load", setupUserIDAndBanCheck);
    }
    </script>
    <style>
    /* Your existing styles ... */
    #auth-overlay { /* ... all your styles unchanged */ }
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
            <!-- signup form unchanged -->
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
document.querySelectorAll(".tab").forEach(tab => { /* ... */ });

document.getElementById("signup-button").addEventListener("click", async () => { /* unchanged */ });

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

    // === CHANGE 1: Welcome - Loading ===
    msg.textContent = "Welcome - Loading...";
    msg.className = "message success";
    setTimeout(() => location.reload(), 800);
});
</script>
</body>
</html>`;
}

// ====================== AUTH HANDLERS ======================
async function handleSignup(req, res) { /* your original code */ 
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

    const allowed = profile.allowed_user_ids;
    const isEmptyAllowed = !allowed || allowed.length === 0;

    if (!isEmptyAllowed) {
        const allowedStr = allowed.map(String);
        if (!allowedStr.includes(String(userId))) {
            return res.status(403).json({ error: "Different Device Detected..." });
        }
    }

    const token = crypto.randomUUID();
    sessions.set(token, { userUUID, userId, lastActive: Date.now() });

    res.cookie("session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/", sameSite: "lax" });
    res.json({ ok: true });
}

// ====================== ROUTES ======================
app.post("/__auth/signup", handleSignup);
app.post("/__auth/login", handleLogin);

app.get("/banned/:userId.html", async (req, res) => {
    const content = await checkBan(req.params.userId);
    if (!content) return res.status(404).send("Not banned");
    res.send(content);
});

app.get("/__api/*", (req, res) => res.json({ ok: true }));

// ====================== MAIN HANDLER ======================
app.use(async (req, res) => {
    const { userId } = assignUserIDAndCheckBan(req, res);

    const banContent = await checkBan(userId);
    if (banContent) return res.send(banContent);

    const session = getSession(req, res);
    if (!session) return res.send(loginPageHTML());

    const pathname = req.path;
    const assetKey = resolveAssetPath(pathname, userId);
    const assetPath = path.join(STATIC_ROOT, assetKey);

    if (isForbiddenFile(assetPath)) {
        return res.status(403).send("Access Denied");
    }

    if (!assetPath.startsWith(STATIC_ROOT + path.sep) && assetPath !== STATIC_ROOT) {
        return res.status(403).send("Forbidden");
    }

    try {
        await fs.access(assetPath);
        const mime = getMimeType(assetKey);
        const isHTML = mime.includes("text/html");

        if (isHTML) {
            let content = await fs.readFile(assetPath, "utf-8");
            content = rewriteExternalUrls(content);
            res.set("Content-Type", mime);
            return res.send(content);
        } else {
            res.set("Content-Type", mime);
            return res.sendFile(assetPath);
        }
    } catch {
        const indexContent = await serveUserIndex(userId);
        const rewritten = rewriteExternalUrls(indexContent);
        res.set("Content-Type", "text/html; charset=UTF-8");
        res.send(rewritten);
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
