(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const state = {
    root: null,
    files: new Map(),
    documents: new Map(),
    openPaths: [],
    activePath: null,
    previewFiles: null,
    previewFrame: null,
    previewEntry: null
  };
  const els = {
    open: $("open-folder"), welcomeOpen: $("welcome-open"), save: $("save-file"),
    refresh: $("refresh-files"), tree: $("file-tree"), project: $("project-label"),
    folderStatus: $("folder-status"), welcome: $("welcome"), codeArea: $("code-area"),
    editor: $("code-editor"), tabs: $("open-tabs"), dirty: $("dirty-indicator"),
    fileMeta: $("file-meta"), cursor: $("cursor-meta"), saveStatus: $("save-status"),
    run: $("run-preview"), preview: $("preview-content"),
    previewStatus: $("preview-status"), fallback: $("fallback-folder")
  };

  const editor = CodeMirror.fromTextArea(els.editor, {
    theme: "project-dark",
    lineNumbers: true,
    matchBrackets: true,
    autoCloseBrackets: true,
    indentUnit: 2,
    tabSize: 2,
    indentWithTabs: false,
    lineWrapping: false,
    autofocus: false,
    extraKeys: {
      "Ctrl-S": saveFile,
      "Cmd-S": saveFile,
      "Tab": "indentMore",
      "Shift-Tab": "indentLess"
    }
  });

  function currentDocument() {
    return state.activePath ? state.documents.get(state.activePath) : null;
  }

  function syncActiveDocument() {
    const doc = currentDocument();
    if (doc) doc.text = editor.getValue();
    return doc;
  }

  function setDirty() {
    const doc = syncActiveDocument();
    const dirty = !!doc && doc.text !== doc.savedText;
    els.dirty.hidden = !dirty;
    els.dirty.textContent = dirty ? "Unsaved changes" : "";
    els.save.disabled = !doc || !doc.handle || !dirty;
    els.saveStatus.textContent = dirty ? "Unsaved changes" : (doc ? "All changes saved" : "Open a file to begin");
    renderTabs();
  }

  function hasUnsavedChanges() {
    for (const doc of state.documents.values()) {
      if (doc.text !== doc.savedText) return true;
    }
    return false;
  }

  function confirmDiscardAll() {
    return !hasUnsavedChanges() || window.confirm("You have unsaved changes in one or more tabs. Discard them?");
  }

  function showEditor() {
    els.welcome.hidden = true;
    els.codeArea.hidden = false;
    requestAnimationFrame(() => editor.refresh());
  }

  function showWelcome() {
    els.welcome.hidden = false;
    els.codeArea.hidden = true;
  }

  function fileType(path) {
    const ext = path.split(".").pop().toLowerCase();
    const map = {
      html: "HTML", htm: "HTML", js: "JavaScript", mjs: "JavaScript",
      ts: "TypeScript", css: "CSS", json: "JSON", md: "Markdown",
      txt: "Text", xml: "XML", svg: "SVG", yaml: "YAML", yml: "YAML",
      py: "Python", rs: "Rust", glsl: "Shader"
    };
    return map[ext] || "Plain text";
  }

  function modeForPath(path) {
    const ext = path.split(".").pop().toLowerCase();
    const modes = {
      html: "htmlmixed", htm: "htmlmixed", js: "javascript", mjs: "javascript",
      ts: "javascript", css: "css", json: "application/json", md: "markdown",
      markdown: "markdown", xml: "xml", svg: "xml", py: "python"
    };
    return modes[ext] || "text/plain";
  }

  function renderTree() {
    els.tree.replaceChildren();
    const paths = [...state.files.keys()].sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));
    if (!paths.length) {
      const p = document.createElement("div");
      p.className = "empty-state";
      p.textContent = "This folder contains no readable files.";
      els.tree.append(p);
      return;
    }
    for (const path of paths) {
      const row = document.createElement("button");
      row.className = "tree-row" + (path === state.activePath ? " active" : "");
      row.style.paddingLeft = (8 + (path.split("/").length - 1) * 13) + "px";
      const icon = document.createElement("span");
      icon.className = "tree-icon";
      icon.textContent = /\.html?$/i.test(path) ? "◇" : "·";
      const name = document.createElement("span");
      name.className = "tree-name";
      name.textContent = path.split("/").pop();
      name.title = path;
      row.append(icon, name);
      row.addEventListener("click", () => openFile(path));
      els.tree.append(row);
    }
  }

  function renderTabs() {
    els.tabs.replaceChildren();
    if (!state.openPaths.length) {
      const welcome = document.createElement("div");
      welcome.className = "file-tab welcome-tab";
      welcome.textContent = "Welcome";
      els.tabs.append(welcome);
      return;
    }
    for (const path of state.openPaths) {
      const doc = state.documents.get(path);
      if (!doc) continue;
      const tab = document.createElement("div");
      tab.className = "editor-tab" + (path === state.activePath ? " active" : "");
      const name = document.createElement("span");
      name.className = "editor-tab-name";
      name.textContent = path.split("/").pop();
      name.title = path;
      if (doc.text !== doc.savedText) {
        const dot = document.createElement("span");
        dot.className = "editor-tab-dirty";
        dot.textContent = "●";
        dot.title = "Unsaved changes";
        tab.append(name, dot);
      } else {
        tab.append(name);
      }
      const close = document.createElement("button");
      close.className = "editor-tab-close";
      close.type = "button";
      close.textContent = "×";
      close.title = "Close " + path;
      close.setAttribute("aria-label", "Close " + path);
      tab.append(close);
      tab.addEventListener("click", () => activateFile(path));
      close.addEventListener("click", (event) => {
        event.stopPropagation();
        closeTab(path);
      });
      els.tabs.append(tab);
    }
  }

  async function collectDirectory(dir, prefix = "") {
    for await (const [name, handle] of dir.entries()) {
      const path = prefix ? prefix + "/" + name : name;
      if (handle.kind === "directory") {
        if (!name.startsWith(".")) await collectDirectory(handle, path);
      } else if (handle.kind === "file" && !name.startsWith(".")) {
        state.files.set(path, handle);
      }
    }
  }

  async function openFolder() {
    if (!confirmDiscardAll()) return;
    if (!("showDirectoryPicker" in window)) {
      els.fallback.click();
      return;
    }
    try {
      const root = await window.showDirectoryPicker({mode: "readwrite"});
      state.root = root;
      state.files.clear();
      state.documents.clear();
      state.openPaths = [];
      state.activePath = null;
      els.run.disabled = true;
      els.preview.replaceChildren();
      els.previewStatus.textContent = "Open an HTML file to preview.";
      await collectDirectory(root);
      els.project.textContent = root.name;
      els.folderStatus.textContent = state.files.size + " files found · local folder";
      els.refresh.disabled = false;
      editor.setValue("");
      editor.setOption("readOnly", true);
      renderTree();
      renderTabs();
      showWelcome();
      setDirty();
    } catch (error) {
      if (error.name !== "AbortError") alert("Could not open that folder: " + error.message);
    }
  }

  async function openFile(path) {
    if (state.documents.has(path)) {
      activateFile(path);
      return;
    }
    try {
      const handle = state.files.get(path);
      if (!handle) throw new Error("That file is no longer available in the selected folder.");
      const file = await handle.getFile();
      const text = await file.text();
      const doc = {
        handle: state.root ? handle : null,
        text,
        savedText: text,
        size: file.size,
        type: file.type || "text/plain"
      };
      state.documents.set(path, doc);
      state.openPaths.push(path);
      activateFile(path);
    } catch (error) {
      alert("Could not read file: " + error.message);
    }
  }

  function activateFile(path) {
    const doc = state.documents.get(path);
    if (!doc) return;
    if (state.activePath) syncActiveDocument();
    state.activePath = path;
    editor.setValue(doc.text);
    editor.setOption("mode", modeForPath(path));
    editor.setOption("readOnly", !doc.handle);
    els.fileMeta.textContent = fileType(path) + " · " + doc.size.toLocaleString() + " bytes";
    els.run.disabled = !(/\.html?$/i.test(path));
    els.previewStatus.textContent = /\.html?$/i.test(path)
      ? "Ready to preview this HTML entry point."
      : "Select an HTML file to preview.";
    showEditor();
    updateCursor();
    renderTree();
    setDirty();
    editor.focus();
  }

  async function saveFile() {
    const doc = syncActiveDocument();
    if (!doc || !doc.handle || doc.text === doc.savedText) return;
    try {
      const writable = await doc.handle.createWritable();
      await writable.write(doc.text);
      await writable.close();
      doc.savedText = doc.text;
      doc.size = new Blob([doc.text]).size;
      els.fileMeta.textContent = fileType(state.activePath) + " · " + doc.size.toLocaleString() + " bytes";
      setDirty();
    } catch (error) {
      alert("Could not save this file. Check that folder permission is still available. " + error.message);
    }
  }

  function closeTab(path) {
    const doc = state.documents.get(path);
    if (doc && doc.text !== doc.savedText && !window.confirm("Discard unsaved changes in " + path + "?")) return;
    state.documents.delete(path);
    state.openPaths = state.openPaths.filter(item => item !== path);
    if (state.activePath === path) {
      state.activePath = null;
      const next = state.openPaths[state.openPaths.length - 1];
      if (next) {
        activateFile(next);
      } else {
        editor.setValue("");
        editor.setOption("readOnly", true);
        showWelcome();
        els.run.disabled = true;
        els.previewStatus.textContent = "Open an HTML file to preview.";
        renderTree();
        setDirty();
      }
    } else {
      renderTabs();
    }
  }

  async function refreshFiles() {
    if (!state.root) return;
    try {
      state.files.clear();
      await collectDirectory(state.root);
      renderTree();
      els.folderStatus.textContent = state.files.size + " files found · local folder";
      if (state.activePath && !state.files.has(state.activePath)) {
        els.save.disabled = true;
        els.saveStatus.textContent = "File is no longer in the selected folder";
      }
    } catch (error) {
      alert("Could not refresh folder: " + error.message);
    }
  }

  async function runPreview() {
    if (!state.activePath || !/\\.html?$/i.test(state.activePath)) return;
    if (!window.ProjectPreview) {
      alert("The preview runtime did not load. Refresh the editor and try again.");
      return;
    }
    syncActiveDocument();
    state.previewFiles = new Map(state.files);
    for (const [path, doc] of state.documents) {
      const name = path.split("/").pop();
      state.previewFiles.set(path, { getFile: async () => new File([doc.text], name, {type: doc.type || "text/plain"}) });
    }
    els.run.disabled = true;
    els.run.textContent = "Starting…";
    els.previewStatus.textContent = "Starting local project…";
    try {
      await renderPreviewPage(state.activePath);
    } finally {
      els.run.disabled = false;
      els.run.textContent = "Run Project";
    }
  }

  async function renderPreviewPage(path) {
    if (!state.previewFiles || !state.previewFiles.has(path)) {
      els.previewStatus.textContent = "Local page not found: " + path;
      return;
    }
    try {
      const file = await state.previewFiles.get(path).getFile();
      const doc = state.documents.get(path);
      const text = doc ? doc.text : await file.text();
      const result = await window.ProjectPreview.buildPreview(state.previewFiles, path, text);
      const frame = document.createElement("iframe");
      frame.title = "Local project preview";
      frame.setAttribute("sandbox", "allow-scripts");
      frame.srcdoc = result.html;
      state.previewFrame = frame;
      state.previewEntry = path;
      els.preview.replaceChildren(frame);
      const notes = result.warnings.length ? " · " + result.warnings.join(" ") : "";
      els.previewStatus.textContent = path + " · " + result.resourceCount + " local resources · " +
        (result.totalBytes / 1024).toFixed(1) + " KB prepared" + notes;
    } catch (error) {
      state.previewFrame = null;
      els.previewStatus.textContent = "Preview failed: " + error.message;
    }
  }

  function resolvePreviewPath(path) {
    let decoded;
    try { decoded = decodeURIComponent(path); } catch (_) { return null; }
    const parts = [];
    for (const part of decoded.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") { if (!parts.length) return null; parts.pop(); }
      else parts.push(part);
    }
    return parts.join("/");
  }

  window.addEventListener("message", (event) => {
    if (!state.previewFrame || event.source !== state.previewFrame.contentWindow) return;
    const data = event.data;
    if (!data || data.channel !== "project-editor-preview") return;
    if (data.type === "navigate" && data.detail && typeof data.detail.path === "string") {
      const path = resolvePreviewPath(data.detail.path);
      if (path) renderPreviewPage(path);
    } else if (data.type === "error") {
      els.previewStatus.textContent = "Runtime error in " + (data.entry || "preview") + ": " + String(data.detail || "Unknown error");
    }
  });

    function updateCursor() {
    const cursor = editor.getCursor();
    els.cursor.textContent = "Line " + (cursor.line + 1) + ", Column " + (cursor.ch + 1);
  }

  editor.on("change", () => setDirty());
  editor.on("cursorActivity", updateCursor);
  els.open.addEventListener("click", openFolder);
  els.welcomeOpen.addEventListener("click", openFolder);
  els.save.addEventListener("click", saveFile);
  els.refresh.addEventListener("click", refreshFiles);
  els.run.addEventListener("click", runPreview);

  els.fallback.addEventListener("change", async () => {
    if (!els.fallback.files.length) return;
    state.files.clear();
    state.documents.clear();
    state.openPaths = [];
    state.activePath = null;
    els.run.disabled = true;
    els.preview.replaceChildren();
    els.previewStatus.textContent = "Open an HTML file to preview.";
    for (const file of els.fallback.files) {
      const path = file.webkitRelativePath.split("/").slice(1).join("/");
      state.files.set(path, {getFile: async () => file});
    }
    state.root = null;
    els.project.textContent = els.fallback.files[0].webkitRelativePath.split("/")[0] + " (read-only fallback)";
    els.folderStatus.textContent = state.files.size + " files · upload fallback (read-only)";
    els.refresh.disabled = true;
    editor.setValue("");
    editor.setOption("readOnly", true);
    renderTree();
    renderTabs();
    showWelcome();
    setDirty();
  });

  renderTree();
  renderTabs();
  setDirty();
})();
