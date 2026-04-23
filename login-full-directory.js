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
    return getCookie("login_id_su5278ahjk27shi88") === "true";
}

const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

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
    const { createClient } = window.supabase;
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

function injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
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

        /* Loading screen */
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

        /* Auth box */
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
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(6px); }
            to   { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);
}

function showOverlay() {
    injectStyles();

    const overlay = document.createElement('div');
    overlay.id = 'auth-overlay';
    overlay.innerHTML = `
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
        </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
}

function showAuthForm(overlay) {
    overlay.querySelector('#auth-loading').style.display = 'none';
    const box = overlay.querySelector('#auth-box');
    box.style.display = 'block';
    box.style.animation = 'fadeIn 0.3s ease';
}

function setupEventListeners(supabaseClient, overlay) {
    const tabs = overlay.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            overlay.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            const content = overlay.querySelector('#' + tab.getAttribute('data-tab'));
            if (content) content.classList.add('active');
            overlay.querySelectorAll('.message').forEach(m => { m.textContent = ''; m.className = 'message'; });
        });
    });

    overlay.querySelector('#signup-button').addEventListener('click', async () => {
        const msg = overlay.querySelector('#signup-message');
        msg.textContent = ''; msg.className = 'message';
        const username = overlay.querySelector('#signup-username').value.trim();
        const password = overlay.querySelector('#signup-password').value;
        if (!username || !password) {
            msg.textContent = 'Username and password are required.';
            msg.classList.add('error'); return;
        }
        const email = username + '@local.user';
        const currentID = getCookie('userID');
        try {
            const { data: signUpData, error: signUpError } = await supabaseClient.auth.signUp({ email, password });
            if (signUpError) throw signUpError;
            const user = signUpData.user;
            if (!user) throw new Error('No user returned from sign up.');
            const { error: profileError } = await supabaseClient.from('profiles').insert({
                id: user.id,
                username: username,
                role: 'user',
                allowed_user_ids: currentID ? [currentID] : []
            });
            if (profileError) throw profileError;
            msg.textContent = 'Access Request Pending';
            msg.classList.add('success');
        } catch (err) {
            msg.textContent = err.message || 'Unexpected error';
            msg.classList.add('error');
        }
    });

    overlay.querySelector('#login-button').addEventListener('click', async () => {
        const msg = overlay.querySelector('#login-message');
        msg.textContent = ''; msg.className = 'message';
        const username = overlay.querySelector('#login-username').value.trim();
        const password = overlay.querySelector('#login-password').value;
        if (!username || !password) {
            msg.textContent = 'Username and password are required.';
            msg.classList.add('error'); return;
        }
        const email = username + '@local.user';
        try {
            const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({ email, password });
            if (signInError) throw signInError;
            const user = signInData.user;
            if (!user) throw new Error('No user returned from login.');
            const { data: profiles, error: profileError } = await supabaseClient
                .from('profiles')
                .select('role, allowed_user_ids')
                .eq('username', username)
                .limit(1);
            if (profileError || !profiles?.length) throw new Error('Profile not found.');
            const role = profiles[0].role || 'user';
            const allowedIds = profiles[0].allowed_user_ids || [];
            const currentID = getCookie('userID');
            if (role === 'admin' && allowedIds.includes(currentID)) {
                setCookie('login_id_su5278ahjk27shi88', 'true', 365);
                msg.textContent = 'Access granted. Loading...';
                msg.classList.add('success');
                overlay.remove();
                document.body.style.overflow = '';
            } else {
                msg.textContent = "Access Denied - your admin request has not been approved";
                msg.classList.add('error');
            }
        } catch (err) {
            msg.textContent = err.message || 'Unexpected error';
            msg.classList.add('error');
        }
    });
}

async function main() {
    const cookieVal = getCookie("login_id_su5278ahjk27shi88");
    if (cookieVal !== null && cookieVal !== "true") {
        deleteCookie("login_id_su5278ahjk27shi88");
    }

    if (checkVerificationCookie()) {
        return;
    }

    document.body.style.overflow = 'hidden';

    const overlay = showOverlay();

    try {
        const supabaseClient = await initAuthClient();
        showAuthForm(overlay);
        setupEventListeners(supabaseClient, overlay);
    } catch (err) {
        overlay.querySelector('.loading-sub').textContent = 'Network error — please refresh.';
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
} else {
    main();
}
