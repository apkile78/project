(() => {
  "use strict";

  const MIME = {
    html:"text/html", htm:"text/html", css:"text/css", js:"text/javascript", mjs:"text/javascript",
    json:"application/json", txt:"text/plain", svg:"image/svg+xml", png:"image/png", jpg:"image/jpeg",
    jpeg:"image/jpeg", gif:"image/gif", webp:"image/webp", avif:"image/avif", ico:"image/x-icon",
    woff:"font/woff", woff2:"font/woff2", ttf:"font/ttf", otf:"font/otf",
    mp3:"audio/mpeg", wav:"audio/wav", ogg:"audio/ogg", mp4:"video/mp4", webm:"video/webm",
    pdf:"application/pdf"
  };
  const MAX_FILE_BYTES = 12 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 40 * 1024 * 1024;

  function extension(path) {
    const name = path.split("/").pop();
    const dot = name.lastIndexOf(".");
    return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
  }
  function mimeFor(path) {
    return MIME[extension(path)] || "application/octet-stream";
  }
  function toDataUrl(text, mime) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return "data:" + mime + ";base64," + btoa(binary);
  }
  function bytesToDataUrl(buffer, mime) {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return "data:" + mime + ";base64," + btoa(binary);
  }
  function resolvePath(reference, fromPath) {
    const clean = reference.split("#")[0].split("?")[0];
    if (!clean || /^(?:[a-z]+:|\/\/|data:|blob:|#)/i.test(clean)) return null;
    let decoded;
    try { decoded = decodeURIComponent(clean); } catch { decoded = clean; }
    const base = decoded.startsWith("/") ? [] : fromPath.split("/").slice(0, -1);
    for (const part of decoded.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") {
        if (!base.length) return null;
        base.pop();
      } else {
        base.push(part);
      }
    }
    return base.join("/");
  }

  async function buildPreview(files, entryPath, entryText) {
    let totalBytes = new TextEncoder().encode(entryText).byteLength;
    const warnings = new Set();
    let resourceCount = 0;
    const cache = new Map();

    async function readFile(path) {
      if (cache.has(path)) return cache.get(path);
      const handle = files.get(path);
      if (!handle) return null;
      const file = await handle.getFile();
      if (file.size > MAX_FILE_BYTES) {
        warnings.add("Skipped large file: " + path);
        return null;
      }
      totalBytes += file.size;
      if (totalBytes > MAX_TOTAL_BYTES) {
        warnings.add("Preview resource limit reached; some local files were skipped.");
        return null;
      }
      const result = { file, buffer: await file.arrayBuffer(), text: null };
      cache.set(path, result);
      resourceCount++;
      return result;
    }

    async function assetUrl(path) {
      const item = await readFile(path);
      if (!item) return null;
      return bytesToDataUrl(item.buffer, item.file.type || mimeFor(path));
    }

    async function rewriteCss(cssText, cssPath, depth = 0) {
      if (depth > 8) {
        warnings.add("Stopped deeply nested CSS imports in " + cssPath);
        return cssText;
      }
      let output = cssText.replace(/@import\s+(?:url\()?\s*(['"])([^'"]+)\1\s*\)?\s*([^;]*);/gi,
        (whole, quote, ref) => whole);
      const imports = [...output.matchAll(/@import\s+(?:url\()?\s*(['"])([^'"]+)\1\s*\)?\s*([^;]*);/gi)];
      for (const match of imports) {
        const resolved = resolvePath(match[2], cssPath);
        if (!resolved || !files.has(resolved)) continue;
        const item = await readFile(resolved);
        if (!item) continue;
        const nested = await rewriteCss(await item.file.text(), resolved, depth + 1);
        output = output.replace(match[0], nested);
      }
      const refs = [...output.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)];
      for (const match of refs) {
        const ref = match[2].trim();
        const resolved = resolvePath(ref, cssPath);
        if (!resolved || !files.has(resolved)) continue;
        const url = await assetUrl(resolved);
        if (url) output = output.replace(match[0], "url('" + url + "')");
      }
      return output;
    }

    const parser = new DOMParser();
    const document = parser.parseFromString(entryText, "text/html");
    const assetAttributes = [
      ["img","src"],["source","src"],["video","poster"],["video","src"],["audio","src"],
      ["track","src"],["input","src"],["embed","src"],["object","data"]
    ];
    for (const [selector, attribute] of assetAttributes) {
      for (const node of document.querySelectorAll(selector + "[" + attribute + "]")) {
        const value = node.getAttribute(attribute);
        const path = resolvePath(value, entryPath);
        if (!path || !files.has(path)) continue;
        const url = await assetUrl(path);
        if (url) node.setAttribute(attribute, url);
      }
    }
    for (const node of document.querySelectorAll("[srcset]")) {
      const entries = node.getAttribute("srcset").split(",").map(part => part.trim()).filter(Boolean);
      const rewritten = [];
      for (const entry of entries) {
        const pieces = entry.split(/\s+/);
        const path = resolvePath(pieces[0], entryPath);
        if (path && files.has(path)) {
          const url = await assetUrl(path);
          if (url) pieces[0] = url;
        }
        rewritten.push(pieces.join(" "));
      }
      node.setAttribute("srcset", rewritten.join(", "));
    }
    for (const link of [...document.querySelectorAll('link[rel~="stylesheet"][href]')]) {
      const path = resolvePath(link.getAttribute("href"), entryPath);
      if (!path || !files.has(path)) continue;
      const item = await readFile(path);
      if (!item) continue;
      const style = document.createElement("style");
      style.textContent = await rewriteCss(await item.file.text(), path);
      link.replaceWith(style);
    }
    for (const style of document.querySelectorAll("style")) {
      style.textContent = await rewriteCss(style.textContent, entryPath);
    }
    for (const script of [...document.querySelectorAll('script[type="module"]')]) {
      warnings.add("JavaScript module scripts are not supported by this preview yet.");
      script.remove();
    }
    for (const script of [...document.querySelectorAll("script[src]")]) {
      const ref = script.getAttribute("src");
      const path = resolvePath(ref, entryPath);
      if (!path || !files.has(path)) continue;
      const type = (script.getAttribute("type") || "").toLowerCase();
      if (type === "module") {
        warnings.add("JavaScript module scripts are not bundled yet: " + path);
        script.remove();
        continue;
      }
      const item = await readFile(path);
      if (!item) { script.remove(); continue; }
      const code = await item.file.text();
      if (/\b(?:import\s*(?:\(|[{*]|[\w$]+\s+from)|export\s+(?:default|\{|const|let|var|function|class))/.test(code)) {
        warnings.add("A script with module syntax was skipped: " + path);
        script.remove();
        continue;
      }
      if (/\bfetch\s*\(|XMLHttpRequest|importScripts\s*\(/.test(code)) {
        warnings.add("A script may request additional relative files that the preview cannot resolve: " + path);
      }
      script.removeAttribute("src");
      script.textContent = code;
    }
    for (const node of document.querySelectorAll("[style]")) {
      node.setAttribute("style", await rewriteCss(node.getAttribute("style"), entryPath));
    }
    const runtime = `(function(){
      "use strict";
      const entry = ${JSON.stringify(entryPath)};
      function report(type, detail) {
        try { parent.postMessage({ channel: "project-editor-preview", type, detail, entry }, "*"); } catch (_) {}
      }
      window.addEventListener("error", function(event) {
        report("error", (event.message || "Script error") + (event.filename ? " (" + event.filename.split("/").pop() + ")" : ""));
      });
      window.addEventListener("unhandledrejection", function(event) {
        const reason = event.reason;
        report("error", "Unhandled promise rejection: " + (reason && reason.message ? reason.message : String(reason)));
      });
      document.addEventListener("click", function(event) {
        const anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
        if (!anchor || anchor.hasAttribute("download") || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const raw = anchor.getAttribute("href");
        if (!raw || raw.charAt(0) === "#" || /^(?:[a-z][a-z0-9+.-]*:|\\/\\/)/i.test(raw)) return;
        let url;
        try { url = new URL(raw, "https://project.local/" + entry); } catch (_) { return; }
        if (url.origin !== "https://project.local") return;
        if (!/\\.html?$/i.test(url.pathname) && !url.pathname.endsWith("/")) return;
        let path;
        try { path = decodeURIComponent(url.pathname).replace(/^\\/+/, ""); } catch (_) { return; }
        if (!path || url.pathname.endsWith("/")) path += "index.html";
        event.preventDefault();
        report("navigate", { path, search: url.search, hash: url.hash });
      }, true);
    })();`;
    const runtimeScript = document.createElement("script");
    runtimeScript.textContent = runtime;
    (document.head || document.documentElement).prepend(runtimeScript);
    const doctype = "<!doctype html>\\n";
    return {
      html: doctype + document.documentElement.outerHTML,
      warnings: [...warnings],
      resourceCount,
      totalBytes
    };
  }

  window.ProjectPreview = { buildPreview };
})();