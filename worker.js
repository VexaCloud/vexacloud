import manifestJSON from "__STATIC_CONTENT_MANIFEST"

const assetManifest = JSON.parse(manifestJSON)
const sessions = new Map()
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co"
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI"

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

async function serveIndex(env) {
  const mapped = assetManifest["index.html"] || "index.html"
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

function serveLoginPage() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>VexaCloud | User</title>
<style>
#auth-overlay{position:fixed;inset:0;background:#0b1020;display:flex;justify-content:center;align-items:center;font-family:Arial,sans-serif;color:#f5f5f5;z-index:2147483647}
#auth-loading{display:flex;flex-direction:column;align-items:center;gap:20px}
.spinner{width:44px;height:44px;border:4px solid #1e2a45;border-top-color:#4f8cff;border-radius:50%;animation:spin .8s linear infinite}
#auth-box{display:none;width:100%;max-width:420px}
.container{background:#151a2b;padding:24px;border-radius:8px;box-shadow:0 0 20px rgba(0,0,0,.4)}
h1{text-align:center;margin-bottom:16px}
.tabs{display:flex;margin-bottom:16px;border-bottom:1px solid #333}
.tab{flex:1;text-align:center;padding:8px;cursor:pointer;color:#aaa}
.tab.active{border-bottom:2px solid #4f8cff;color:#fff;font-weight:bold}
.tab-content{display:none}
.tab-content.active{display:block}
label{display:block;margin:10px 0 4px;font-size:14px}
input{width:100%;padding:8px;border:1px solid #333;border-radius:4px;background:#0f1422;color:#f5f5f5;box-sizing:border-box}
button{margin-top:16px;width:100%;padding:10px;background:#4f8cff;color:#fff;border:none;border-radius:4px;cursor:pointer}
button:hover{background:#3a6fd1}
.message{margin-top:10px;min-height:18px;font-size:14px}
.error{color:#ff6b6b}
.success{color:#4cd964}
@keyframes spin{to{transform:rotate(360deg)}}
</style>
</head>
<body>
<script>
${loginScript()}
</script>
</body>
</html>`
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self' https://unpkg.com https://rum.cronitor.io 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co https://rum.cronitor.io; img-src 'self' data:; frame-ancestors 'none';"
    }
  })
}

function loginScript() {
  return `(async function(){
    let sessionToken = window.__vexaSession
    if(sessionToken){
      const r = await fetch("/__auth/check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:sessionToken})})
      if(r.ok){window.location.href="/";return}
    }
    const SUPABASE_URL="${SUPABASE_URL}"
    const SUPABASE_ANON_KEY="${SUPABASE_ANON_KEY}"
    await new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://unpkg.com/@supabase/supabase-js@2";s.onload=res;s.onerror=rej;document.head.appendChild(s)})
    const supabase=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY)
    const overlay=document.createElement("div")
    overlay.id="auth-overlay"
    overlay.innerHTML='<div id="auth-loading"><div style="font-size:24px;font-weight:bold;color:#4f8cff">VexaCloud</div><div class="spinner"></div><div>Loading secure session...</div></div><div id="auth-box" class="container"><h1>VexaCloud | User</h1><div class="tabs"><div class="tab" data-tab="signup">Create Account</div><div class="tab active" data-tab="login">Log In</div></div><div id="signup" class="tab-content"><label>Username</label><input type="text" id="signup-username"><label>Password</label><input type="password" id="signup-password"><button id="signup-button">Create Account</button><div id="signup-message" class="message"></div></div><div id="login" class="tab-content active"><label>Username</label><input type="text" id="login-username"><label>Password</label><input type="password" id="login-password"><button id="login-button">Log In</button><div id="login-message" class="message"></div></div></div>'
    document.body.appendChild(overlay)
    document.getElementById("auth-loading").style.display="none"
    document.getElementById("auth-box").style.display="block"
    overlay.querySelectorAll(".tab").forEach(t=>{t.onclick=()=>{overlay.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));overlay.querySelectorAll(".tab-content").forEach(x=>x.classList.remove("active"));t.classList.add("active");overlay.querySelector("#"+t.dataset.tab).classList.add("active")}})
    overlay.querySelector("#signup-button").onclick=async()=>{const msg=overlay.querySelector("#signup-message");const u=overlay.querySelector("#signup-username").value.trim();const p=overlay.querySelector("#signup-password").value;msg.textContent="";msg.className="message";try{const{data,error}=await supabase.auth.signUp({email:u+"@local.user",password:p});if(error)throw error;await supabase.from("profiles").insert({id:data.user.id,username:u,role:"user"});msg.textContent="Access request sent — pending approval";msg.classList.add("success")}catch(e){msg.textContent=e.message||"Signup failed";msg.classList.add("error")}}
    overlay.querySelector("#login-button").onclick=async()=>{const msg=overlay.querySelector("#login-message");const u=overlay.querySelector("#login-username").value.trim();const p=overlay.querySelector("#login-password").value;msg.textContent="";msg.className="message";try{const{data,error}=await supabase.auth.signInWithPassword({email:u+"@local.user",password:p});if(error)throw error;const{data:profile,error:pErr}=await supabase.from("profiles").select("role").eq("username",u).single();if(pErr||!profile)throw new Error("Profile not approved.");if(profile.role!=="admin")throw new Error("Access Denied — pending admin approval");const r=await fetch("/__auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({})});const j=await r.json();window.__vexaSession=j.token;msg.textContent="Success — loading...";msg.classList.add("success");setTimeout(()=>window.location.href="/",600)}catch(e){msg.textContent=e.message||"Login failed";msg.classList.add("error")}}
  })()`
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const pathname = url.pathname

    if (pathname === "/__auth/login" && request.method === "POST") {
      const token = crypto.randomUUID()
      sessions.set(token, Date.now())
      return new Response(JSON.stringify({ token }), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    if (pathname === "/__auth/check" && request.method === "POST") {
      const body = await request.json()
      if (sessions.has(body.token)) return new Response("ok", { status: 200 })
      return new Response("no", { status: 401 })
    }

    if (pathname.startsWith("/download/")) {
      const file = pathname.replace("/download/", "")
      const key = assetManifest[file] || file
      const asset = await env.__STATIC_CONTENT.get(key, { type: "stream" })
      if (!asset) return new Response("File not found", { status: 404 })
      const filename = file.split("/").pop() || "download"
      return new Response(asset, {
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${filename}"`
        }
      })
    }

    if (pathname.startsWith("/banned/")) {
      const key = assetManifest[pathname.slice(1)] || pathname.slice(1)
      const asset = await env.__STATIC_CONTENT.get(key, { type: "stream" })
      if (!asset) return new Response("Not Found", { status: 404 })
      return new Response(asset, {
        status: 200,
        headers: { "Content-Type": getMimeType(key) }
      })
    }

    const token = request.headers.get("X-Vexa-Session")
    if (!token || !sessions.has(token)) return serveLoginPage()

    let assetPath = pathname
    if (assetPath === "" || assetPath === "/") assetPath = "/index.html"
    if (assetPath.endsWith("/")) assetPath += "index.html"
    const assetKey = assetPath.slice(1)
    const mappedKey = assetManifest[assetKey] || assetKey

    try {
      const asset = await env.__STATIC_CONTENT.get(mappedKey, { type: "stream" })
      if (asset) {
        return new Response(asset, {
          status: 200,
          headers: { "Content-Type": getMimeType(assetKey) }
        })
      }
      return await serveIndex(env)
    } catch {
      return await serveIndex(env)
    }
  }
}
