var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var GIMKIT_ORIGIN = "https://www.gimkit.com";
var BUNDLE_SOURCE = "https://raw.githubusercontent.com/TheLazySquid/GimkitCheat/main/build/bundle.js";
var bundleCache = null;
var bundleCacheTime = 0;
var BUNDLE_TTL_MS = 5 * 60 * 1e3;
async function getBundle() {
  const now = Date.now();
  if (bundleCache && now - bundleCacheTime < BUNDLE_TTL_MS) return bundleCache;
  const resp = await fetch(BUNDLE_SOURCE);
  if (!resp.ok) throw new Error("Failed to fetch bundle.js");
  const text = await resp.text();
  bundleCache = text;
  bundleCacheTime = now;
  return text;
}
__name(getBundle, "getBundle");
function isAsset(pathname) {
  return /\.(png|jpg|jpeg|svg|webm|ico|gif|ttf|otf|atlas|woff|woff2|mp3|mp4|m4a)$/.test(
    pathname
  );
}
__name(isAsset, "isAsset");
function isStaticLike(pathname) {
  return pathname.endsWith(".js") || pathname.endsWith(".css") || pathname.endsWith(".json") || pathname.startsWith("/pages/") || pathname.startsWith("/api/");
}
__name(isStaticLike, "isStaticLike");
async function proxyRequest(request, url) {
  const headers = new Headers(request.headers);
  headers.set("origin", GIMKIT_ORIGIN);
  headers.set("referer", GIMKIT_ORIGIN + "/");
  const init = {
    method: request.method,
    headers,
    redirect: "manual"
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }
  return fetch(url, init);
}
__name(proxyRequest, "proxyRequest");
function rewriteSetCookieHeaders(headers) {
  const cookies = headers.getAll("set-cookie");
  if (!cookies || cookies.length === 0) return;
  headers.delete("set-cookie");
  for (const cookie of cookies) {
    const rewritten = cookie.replace(/Domain=\.?gimkit\.com;?\s*/i, "");
    headers.append("set-cookie", rewritten);
  }
}
__name(rewriteSetCookieHeaders, "rewriteSetCookieHeaders");
function allowIframe(response) {
  const newHeaders = new Headers(response.headers);
  rewriteSetCookieHeaders(newHeaders);
  newHeaders.set("X-Frame-Options", "ALLOWALL");
  newHeaders.set("Content-Security-Policy", "frame-ancestors *");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}
__name(allowIframe, "allowIframe");
var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    if (request.headers.get("upgrade") === "websocket") {
      const target2 = GIMKIT_ORIGIN + pathname + url.search;
      return fetch(target2, {
        method: request.method,
        headers: request.headers
      });
    }
    if (isAsset(pathname)) {
      const target2 = GIMKIT_ORIGIN + pathname + url.search;
      const resp2 = await proxyRequest(request, target2);
      return allowIframe(resp2);
    }
    if (isStaticLike(pathname)) {
      const target2 = GIMKIT_ORIGIN + pathname + url.search;
      const resp2 = await proxyRequest(request, target2);
      return allowIframe(resp2);
    }
    if (pathname === "/join") {
      const target2 = GIMKIT_ORIGIN + "/join" + url.search;
      const resp2 = await proxyRequest(request, target2);
      const contentType = resp2.headers.get("content-type") || "";
      if (!contentType.includes("text/html")) {
        return allowIframe(resp2);
      }
      let html = await resp2.text();
      const bundle = await getBundle();
      html = html.replace(
        "<head>",
        `<head>
    <script>${bundle}<\/script>`
      );
      html = html.replace(
        `content="https://www.gimkit.com">`,
        `content="https://www.gimkit.com"><script>document.querySelector('meta[property="cdn-map-assets-url"]').content = location.origin<\/script>`
      );
      const newHeaders = new Headers(resp2.headers);
      newHeaders.set("content-type", "text/html; charset=utf-8");
      rewriteSetCookieHeaders(newHeaders);
      return allowIframe(
        new Response(html, {
          status: resp2.status,
          statusText: resp2.statusText,
          headers: newHeaders
        })
      );
    }
    const target = GIMKIT_ORIGIN + pathname + url.search;
    const resp = await proxyRequest(request, target);
    return allowIframe(resp);
  }
};

// ../../../../home/codespace/.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../home/codespace/.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-5iQeGE/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../../home/codespace/.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-5iQeGE/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
