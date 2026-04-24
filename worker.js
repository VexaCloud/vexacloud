import manifestJSON from "__STATIC_CONTENT_MANIFEST"

const assetManifest = JSON.parse(manifestJSON)

// Supabase config
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co"
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI"

// In-memory session store (Worker lifetime only)
const sessions = new Map()

function parseCookies(header) {
  const cookies = {}
  if (!header) return cookies
  const parts = header.split(";")
  for (const part of parts) {
    const [k, ...v] = part.trim().split("=")
    if (!k) continue
    cookies[decodeURIComponent(k.trim())] = decodeURIComponent(v.join("=").trim())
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

async function checkBan(env, userId) {
  const key = assetManifest[`banned/${userId}.html`] || `banned/${userId}.html`
  const asset = await env.__STATIC_CONTENT.get(key, { type: "stream" })
  if (!asset) return null
  return new Response(asset, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=UTF-8" }
  })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const pathname = url.pathname
    const cookies = parseCookies(request.headers.get("Cookie") || "")
    let userId = cookies["userID"]
    const responseHeaders = new Headers()

    // Ensure device ID cookie exists (only cookie we use)
    if (!userId) {
      userId = generateUserId()
      responseHeaders.append(
        "Set-Cookie",
        `userID=${encodeURIComponent(userId)}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax`
      )
    }

    // Ban check based on device ID
    const bannedResponse = await checkBan(env, userId)
    if (bannedResponse) {
      for (const [k, v] of responseHeaders.entries()) bannedResponse.headers.append(k, v)
      return bannedResponse
    }

    // Auth: login endpoint (username + password + device ID in allowed_user_ids)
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

      // Supabase password login (email derived from username)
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

      // Fetch profile: role + allowed_user_ids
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

      // Device ID must be in allowed_user_ids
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

      // All checks passed: create in-memory session token
      const token = crypto.randomUUID()
      sessions.set(token, {
        userId,
        userUUID,
        createdAt: Date.now()
      })

      return new Response(JSON.stringify({ token }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    }

    // Example protected API route (requires X-Vexa-Session)
    if (pathname.startsWith("/__api/")) {
      const sessionToken = request.headers.get("X-Vexa-Session") || ""
      const session = sessions.get(sessionToken)
      if (!session) {
        return new Response(JSON.stringify({ error: "unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        })
      }

      // At this point, you know:
      // - session.userId (device ID)
      // - session.userUUID (Supabase user)
      // Implement your API logic here as needed.
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    }

    // Static/bundled assets + SPA fallback
    if (pathname.startsWith("/banned/")) {
      const key = assetManifest[pathname.slice(1)] || pathname.slice(1)
      const asset = await env.__STATIC_CONTENT.get(key, { type: "stream" })
      if (!asset) {
        const res = new Response("Not Found", { status: 404 })
        for (const [k, v] of responseHeaders.entries()) res.headers.append(k, v)
        return res
      }
      const res = new Response(asset, {
        status: 200,
        headers: { "Content-Type": getMimeType(key) }
      })
      for (const [k, v] of responseHeaders.entries()) res.headers.append(k, v)
      return res
    }

    let assetPath = pathname
    if (assetPath === "" || assetPath === "/") assetPath = `/${userId}/`
    if (assetPath.endsWith("/")) assetPath += "index.html"
    const assetKey = assetPath.slice(1)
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
      const res = await serveIndex(env)
      for (const [k, v] of responseHeaders.entries()) res.headers.append(k, v)
      return res
    } catch {
      const res = await serveIndex(env)
      for (const [k, v] of responseHeaders.entries()) res.headers.append(k, v)
      return res
    }
  }
}
