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

const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

const sessions = new Map();
const SESSION_TIMEOUT_MS = 10 * 60 * 1000;
const STATIC_ROOT = __dirname;

app.use(express.json());
app.use(cookieParser());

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

function isForbiddenFile(assetPath) {
    const lower = assetPath.toLowerCase();
    const forbidden = ['server.js', '.env', 'package.json', 'package-lock.json', 'tsconfig.json', 'readme.md', 'dockerfile', 'storage'];
    return forbidden.some(f => lower.endsWith(f) || lower.includes('/' + f));
}

function forbiddenPageHTML() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>403 - Access Denied</title>
    <style>
        body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8f9fa; color: #202124; text-align: center; padding: 120px 20px; }
        h1 { font-size: 120px; margin: 0; color: #d93025; font-weight: 300; }
        p { font-size: 24px; margin: 16px 0 32px; }
        .btn { display: inline-block; padding: 14px 28px; background: #1a73e8; color: white; text-decoration: none; border-radius: 8px; font-size: 16px; }
        .btn:hover { background: #1557b0; }
    </style>
</head>
<body>
    <h1>403</h1>
    <p><strong>Access Denied</strong></p>
    <p>You don't have permission to view this page.</p>
    <a href="/" class="btn">Return to Homepage</a>
</body>
</html>`;
}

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
    msg.textContent = "Welcome - Loading...";
    msg.className = "message success";
    setTimeout(() => location.reload(), 800);
});
window.addEventListener("load", () => {
    document.getElementById("auth-loading").style.display = "none";
    document.getElementById("auth-box").style.display = "block";
});
</script>
</body>
</html>`;
}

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

    const allowed = profile.allowed_user_ids;
    const isEmptyAllowed = !allowed || allowed.length === 0;

    if (!isEmptyAllowed) {
        const allowedStr = allowed.map(String);
        if (!allowedStr.includes(String(userId))) {
            return res.status(403).json({ error: "Different Device Detected. If you are on an authorized device and seeing this error, please contact sandeors000@student.evergreenps.org or sandeors000@gmail.com." });
        }
    }

    const token = crypto.randomUUID();
    sessions.set(token, { userUUID, userId, lastActive: Date.now() });

    res.cookie("session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        sameSite: "lax"
    });
    res.json({ ok: true });
}

// ====================== PROXY ======================
app.use("/proxy/*", async (req, res) => {
    const session = getSession(req, res);
    if (!session) return res.send(loginPageHTML());

    let target = req.originalUrl.substring(req.originalUrl.indexOf("/proxy/") + 7);
    if (!target.startsWith("http")) target = "https://" + target.replace(/^\/+/, '');

    try {
        const targetUrl = new URL(target);
        const baseProxy = `/proxy/${targetUrl.origin}`;

        const protocol = targetUrl.protocol === "https:" ? https : http;

        const proxyReq = protocol.request(targetUrl, {
            method: req.method,
            headers: {
                ...req.headers,
                host: targetUrl.host,
                "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            }
        }, (proxyRes) => {
            res.status(proxyRes.statusCode);

            Object.keys(proxyRes.headers).forEach(key => {
                const k = key.toLowerCase();
                if (["content-security-policy", "x-frame-options", "strict-transport-security"].includes(k)) return;
                res.set(key, proxyRes.headers[key]);
            });

            if (proxyRes.headers["location"]) {
                let loc = proxyRes.headers["location"];
                res.set("location", loc.startsWith("http") ? `/proxy/${loc}` : `${baseProxy}${loc}`);
            }

            if (proxyRes.headers["content-type"]?.includes("text/html")) {
                let body = "";
                proxyRes.on("data", chunk => body += chunk);
                proxyRes.on("end", () => {
                    body = body.replace(/(src|href|action|data|srcset|formaction|poster)=["']?([^"'\s>]+)["']?/gi, (match, attr, url) => {
                        if (url.startsWith("http")) return `${attr}="/proxy/${url}"`;
                        if (url.startsWith("//")) return `${attr}="/proxy/https:${url}"`;
                        if (url.startsWith("/")) return `${attr}="${baseProxy}${url}"`;
                        return match;
                    });
                    res.set("Content-Type", "text/html; charset=UTF-8");
                    res.send(body);
                });
            } else {
                proxyRes.pipe(res);
            }
        });

        req.pipe(proxyReq);

        proxyReq.on("error", () => res.status(502).send("Proxy Error"));
    } catch (e) {
        res.status(400).send("Invalid URL");
    }
});

app.post("/__auth/signup", handleSignup);
app.post("/__auth/login", handleLogin);

app.get("/banned/:userId.html", async (req, res) => {
    const content = await checkBan(req.params.userId);
    if (!content) return res.status(404).send("Not banned");
    res.send(content);
});

app.get("/__api/*", (req, res) => res.json({ ok: true }));

// ====================== MAIN HANDLER WITH AUTO PROXY REWRITE ======================
app.use(async (req, res) => {
    const { userId } = assignUserIDAndCheckBan(req, res);

    const banContent = await checkBan(userId);
    if (banContent) return res.send(banContent);

    const session = getSession(req, res);
    if (!session) return res.send(loginPageHTML());

    const pathname = req.path;
    const assetKey = resolveAssetPath(pathname, userId);
    const assetPath = path.join(STATIC_ROOT, assetKey);

    if (isForbiddenFile(assetPath)) return res.status(403).send(forbiddenPageHTML());

    if (!assetPath.startsWith(STATIC_ROOT + path.sep) && assetPath !== STATIC_ROOT) {
        return res.status(403).send(forbiddenPageHTML());
    }

    try {
        await fs.access(assetPath);
        const mime = getMimeType(assetKey);
        const isHTML = mime.includes("text/html");

        if (isHTML) {
            let content = await fs.readFile(assetPath, "utf-8");
            // Auto route all external assets through proxy
            content = content.replace(/(src|href|action|data|srcset)=["']?([^"'\s>]+)["']?/gi, (match, attr, url) => {
                if (url.startsWith("http")) return `${attr}="/proxy/${url}"`;
                if (url.startsWith("//")) return `${attr}="/proxy/https:${url}"`;
                return match;
            });
            res.set("Content-Type", mime);
            return res.send(content);
        } else {
            res.set("Content-Type", mime);
            return res.sendFile(assetPath);
        }
    } catch {
        let content = await serveUserIndex(userId);
        content = content.replace(/(src|href|action|data|srcset)=["']?([^"'\s>]+)["']?/gi, (match, attr, url) => {
            if (url.startsWith("http")) return `${attr}="/proxy/${url}"`;
            if (url.startsWith("//")) return `${attr}="/proxy/https:${url}"`;
            return match;
        });
        res.set("Content-Type", "text/html; charset=UTF-8");
        res.send(content);
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
