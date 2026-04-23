import manifestJSON from "__STATIC_CONTENT_MANIFEST";

const assetManifest = JSON.parse(manifestJSON);
const COOKIE_NAME = "login_id_su5278ahjk27shi88";
const COOKIE_VALUE = "true";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

function parseCookies(header = "") {
    const cookies = {};
    for (const part of header.split(";")) {
        const [k, ...v] = part.trim().split("=");
        if (k) cookies[decodeURIComponent(k.trim())] = decodeURIComponent(v.join("=").trim());
    }
    return cookies;
}

function isAuthenticated(request) {
    const cookies = parseCookies(request.headers.get("Cookie") || "");
    return cookies[COOKIE_NAME] === COOKIE_VALUE;
}

function getMimeType(path) {
    const ext = path.split('.').pop().toLowerCase();
    const types = {
        html: "text/html", js: "application/javascript", css: "text/css",
        png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml",
        json: "application/json", woff2: "font/woff2"
    };
    return types[ext] || "application/octet-stream";
}

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);

        // Security Handshake
        if (url.pathname === "/__auth/set-cookie" && request.method === "POST") {
            let body;
            try { body = await request.json(); } catch { return new Response("Bad request", { status: 400 }); }
            if (body.grant !== COOKIE_VALUE) return new Response("Forbidden", { status: 403 });

            const headers = new Headers({ "Content-Type": "application/json" });
            headers.append("Set-Cookie", `${COOKIE_NAME}=${COOKIE_VALUE}; Max-Age=${COOKIE_MAX_AGE}; Path=/; HttpOnly; SameSite=Strict; Secure`);
            return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
        }

        if (url.pathname === "/__auth/logout") {
            const headers = new Headers({ Location: "/" });
            headers.append("Set-Cookie", `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict; Secure`);
            return new Response(null, { status: 302, headers });
        }

        if (!isAuthenticated(request)) {
            return serveLoginPage();
        }

        let path = url.pathname;
        if (path.endsWith("/")) path += "index.html";
        const assetKey = path.startsWith("/") ? path.substring(1) : path;

        try {
            const asset = await env.__STATIC_CONTENT.get(assetKey, { type: "stream" });
            if (asset === null) {
                const indexFallback = await env.__STATIC_CONTENT.get("index.html", { type: "stream" });
                return new Response(indexFallback, { headers: { "Content-Type": "text/html" } });
            }
            return new Response(asset, { headers: { "Content-Type": getMimeType(assetKey) } });
        } catch (e) {
            return new Response("Internal Server Error", { status: 500 });
        }
    }
};

function serveLoginPage() {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VexaCloud | User</title>
</head>
<body>
<script>
(function() {
    // --- COOKIE UTILITIES ---
    function setCookie(name, value, days) {
        const d = new Date();
        d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
        document.cookie = name + "=" + value + "; expires=" + d.toUTCString() + "; path=/; SameSite=Lax";
    }
    function getCookie(name) {
        const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
        return match ? match[2] : null;
    }
    function deleteCookie(name) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax";
    }
    function checkVerificationCookie() {
        return getCookie("${COOKIE_NAME}") === "true";
    }

    const SUPABASE_URL = "${SUPABASE_URL}";
    const SUPABASE_ANON_KEY = "${SUPABASE_ANON_KEY}";

    // --- SCRIPT LOADING ---
    function loadSupabaseScript() {
        return new Promise((resolve, reject) => {
            if (window.supabase) { resolve(); return; }
            const script = document.createElement('script');
            script.src = "https://unpkg.com/@supabase/supabase-js@2";
            script.onload = () => resolve();
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    async function initAuthClient() {
        await loadSupabaseScript();
        return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }

    // --- STYLE INJECTION ---
    function injectStyles() {
        const style = document.createElement('style');
        style.textContent = \`
            #auth-overlay {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                min-height: 100vh; min-height: 100dvh; background: #0b1020;
                z-index: 2147483647; isolation: isolate; transform: translateZ(0);
                display: flex; justify-content: center; align-items: center;
                overflow: auto; font-family: Arial, sans-serif; color: #f5f5f5;
            }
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
            #auth-overlay input[type="text"], #auth-overlay input[type="password"] {
                width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #333;
                background: #0f1422; color: #f5f5f5; box-sizing: border-box; font-size: 14px;
            }
            #auth-overlay button { margin-top: 16px; width: 100%; padding: 10px; border: none; border-radius: 4px; background: #4f8cff; color: #fff; font-size: 15px; cursor: pointer; }
            #auth-overlay button:hover { background: #3a6fd1; }
            #auth-overlay .message { margin-top: 10px; font-size: 14px; min-height: 18px; }
            #auth-overlay .error { color: #ff6b6b; }
            #auth-overlay .success { color: #4cd964; }
            @keyframes spin { to { transform: rotate(360deg); } }
            @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        \`;
        document.head.appendChild(style);
    }

    // --- UI INJECTION ---
    function showOverlay() {
        injectStyles();
        const overlay = document.createElement('div');
        overlay.id = 'auth-overlay';
        overlay.innerHTML = \`
            <div id="auth-loading">
                <div class="loading-title">VexaCloud</div>
                <div class="spinner"></div>
                <div class="loading-sub">Loading secure session&hellip;</div>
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
            </div>\`;
        document.body.appendChild(overlay);
        return overlay;
    }

    // --- TRACKING & BAN SYSTEM ---
    function generateID() { return String(100000 + Math.floor(Math.random() * 900000)); }
    
    function loadCronitor() {
        const s = document.createElement('script');
        s.async = true; s.src = "https://rum.cronitor.io/script.js";
        document.head.appendChild(s);
        window.cronitor = window.cronitor || function() { (window.cronitor.q = window.cronitor.q || []).push(arguments); };
        cronitor('config', { clientKey: 'c983eb319c32e403949792590d38aae0' });
    }

    function setupUserIDAndBanCheck() {
        let userID = getCookie("userID") || generateID();
        if (!getCookie("userID")) setCookie("userID", userID, 365);
        
        const desiredPath = "/" + userID + "/";
        const banFile = "/banned/" + userID + ".html";

        fetch(banFile, { method: "HEAD", cache: "no-store" }).then(res => {
            if (res.ok) { window.location.replace(banFile); return; }
            if (window.location.pathname !== desiredPath) history.replaceState(null, "", desiredPath);
            loadCronitor();
            cronitor('ping', { monitor: 'user-id-' + userID, message: 'User ID: ' + userID, url: desiredPath });
        }).catch(() => {
             if (window.location.pathname !== desiredPath) history.replaceState(null, "", desiredPath);
        });
    }

    // --- MAIN EXECUTION ---
    async function main() {
        const cookieVal = getCookie("${COOKIE_NAME}");
        if (cookieVal !== null && cookieVal !== "true") deleteCookie("${COOKIE_NAME}");
        if (checkVerificationCookie()) return;

        document.body.style.overflow = 'hidden';
        const overlay = showOverlay();

        try {
            const supabaseClient = await initAuthClient();
            overlay.querySelector('#auth-loading').style.display = 'none';
            const box = overlay.querySelector('#auth-box');
            box.style.display = 'block';
            box.style.animation = 'fadeIn 0.3s ease';

            setupUserIDAndBanCheck();

            // Tabs setup
            const tabs = overlay.querySelectorAll('.tab');
            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    tabs.forEach(t => t.classList.remove('active'));
                    overlay.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                    tab.classList.add('active');
                    overlay.querySelector('#' + tab.getAttribute('data-tab')).classList.add('active');
                });
            });

            // Signup logic
            overlay.querySelector('#signup-button').addEventListener('click', async () => {
                const msg = overlay.querySelector('#signup-message');
                const user = overlay.querySelector('#signup-username').value.trim();
                const pass = overlay.querySelector('#signup-password').value;
                msg.className = 'message';
                try {
                    const { data, error } = await supabaseClient.auth.signUp({ email: user + '@local.user', password: pass });
                    if (error) throw error;
                    await supabaseClient.from('profiles').insert({ id: data.user.id, username: user, role: 'user', allowed_user_ids: [getCookie('userID')] });
                    msg.textContent = 'Access Request Pending'; msg.classList.add('success');
                } catch (e) { msg.textContent = e.message; msg.classList.add('error'); }
            });

            // Login logic
            overlay.querySelector('#login-button').addEventListener('click', async () => {
                const msg = overlay.querySelector('#login-message');
                const user = overlay.querySelector('#login-username').value.trim();
                const pass = overlay.querySelector('#login-password').value;
                msg.className = 'message';
                try {
                    const { data, error } = await supabaseClient.auth.signInWithPassword({ email: user + '@local.user', password: pass });
                    if (error) throw error;
                    const { data: profiles, error: pErr } = await supabaseClient.from('profiles').select('role, allowed_user_ids').eq('username', user).single();
                    if (pErr) throw new Error('Profile not approved.');

                    const currentID = getCookie('userID');
                    if (profiles.role === 'admin' && (profiles.allowed_user_ids || []).includes(currentID)) {
                        await fetch('/__auth/set-cookie', { method: 'POST', body: JSON.stringify({ grant: 'true' }) });
                        msg.textContent = 'Authenticated...'; msg.classList.add('success');
                        setTimeout(() => location.reload(), 500);
                    } else {
                        throw new Error("Access Denied - Pending Admin approval");
                    }
                } catch (e) { msg.textContent = e.message; msg.classList.add('error'); }
            });

        } catch (err) {
            overlay.querySelector('.loading-sub').textContent = 'Network error — please refresh.';
        }
    }

    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', main); } else { main(); }
})();
</script>
</body>
</html>`;

    return new Response(html, {
        headers: { 
            "Content-Type": "text/html; charset=UTF-8",
            "Content-Security-Policy": "default-src 'self'; script-src 'self' https://unpkg.com https://rum.cronitor.io 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://vyrjjrgykqftryrisdbl.supabase.co https://rum.cronitor.io; img-src 'self' data:;"
        }
    });
}
