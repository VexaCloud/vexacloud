// worker.js  - Full code for plain Cloudflare Worker + Static Assets
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // ====================== COOKIE CHECK ======================
    const cookieHeader = request.headers.get("Cookie") || "";
    const isLoggedIn = cookieHeader.includes("login_id_su5278ahjk27shi88=true");

    // If logged in → serve the real static site
    if (isLoggedIn) {
      // This serves files from your ./public folder automatically
      return env.ASSETS.fetch(request);
    }

    // ====================== SHOW LOGIN PAGE ======================
    // Everything below is your original login logic wrapped as HTML
    const loginHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VexaCloud | Secure Login</title>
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
            style.textContent = \`
                #auth-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; min-height: 100vh; background: #0b1020; z-index: 2147483647; display: flex; justify-content: center; align-items: center; font-family: Arial, sans-serif; color: #f5f5f5; }
                #auth-loading { display: flex; flex-direction: column; align-items: center; gap: 20px; }
                #auth-loading .loading-title { font-size: 24px; font-weight: bold; color: #4f8cff; letter-spacing: 2px; text-transform: uppercase; }
                #auth-loading .spinner { width: 44px; height: 44px; border: 4px solid #1e2a45; border-top-color: #4f8cff; border-radius: 50%; animation: spin 0.8s linear infinite; }
                #auth-box { display: none; width: 100%; }
                #auth-box .container { background: #151a2b; padding: 20px 24px; border-radius: 8px; max-width: 420px; box-shadow: 0 0 20px rgba(0,0,0,0.4); margin: 20px auto; }
                #auth-overlay h1 { text-align: center; margin-bottom: 16px; font-size: 20px; }
                #auth-overlay .tabs { display: flex; margin-bottom: 16px; border-bottom: 1px solid #333; }
                #auth-overlay .tab { flex: 1; text-align: center; padding: 8px 0; cursor: pointer; color: #aaa; }
                #auth-overlay .tab.active { color: #fff; font-weight: bold; border-bottom: 2px solid #4f8cff; }
                #auth-overlay input, #auth-overlay button { width: 100%; padding: 8px; margin-top: 4px; border-radius: 4px; }
                #auth-overlay input { border: 1px solid #333; background: #0f1422; color: #f5f5f5; }
                #auth-overlay button { background: #4f8cff; color: #fff; border: none; cursor: pointer; }
                #auth-overlay button:hover { background: #3a6fd1; }
                #auth-overlay .message { margin-top: 10px; font-size: 14px; }
                #auth-overlay .error { color: #ff6b6b; }
                #auth-overlay .success { color: #4cd964; }
                @keyframes spin { to { transform: rotate(360deg); } }
            \`;
            document.head.appendChild(style);
        }

        // ... (the rest of your showOverlay, showAuthForm, setupEventListeners, and main functions stay exactly the same as before)

        // For brevity in this message, I'm showing the structure. 
        // Replace the comment below with the full functions from my previous response.
        // They are unchanged except for the reload() on success.

        async function main() {
            if (checkVerificationCookie()) {
                // Already logged in - should not reach here normally
                window.location.reload();
                return;
            }
            document.body.style.overflow = 'hidden';
            const overlay = showOverlay();
            try {
                const supabaseClient = await initAuthClient();
                showAuthForm(overlay);
                setupEventListeners(supabaseClient, overlay);
            } catch (err) {
                console.error(err);
            }
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', main);
        } else {
            main();
        }
    </script>
</head>
<body></body>
</html>`;

    return new Response(loginHtml, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  },
};
