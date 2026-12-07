(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { root: null, files: new Map(), activePath: null, activeHandle: null, originalText: "", dirty: false, fallbackFiles: null };
  const els = {
    open: $("open-folder"), welcomeOpen: $("welcome-open"), save: $("save-file"), refresh: $("refresh-files"),
    tree: $("file-tree"), project: $("project-label"), folderStatus: $("folder-status"),
    welcome: $("welcome"), codeArea: $("code-area"), editor: $("code-editor"),
    tab: $("active-tab"), dirty: $("dirty-indicator"), fileMeta: $("file-meta"),
    cursor: $("cursor-meta"), saveStatus: $("save-status"), run: $("run-preview"),
    preview: $("preview-content"), previewStatus: $("preview-status"), fallback: $("fallback-folder")
  };

  function setDirty(value) {
    state.dirty = value;
    els.dirty.hidden = !value;
    els.save.disabled = !state.activeHandle || !value;
    els.saveStatus.textContent = value ? "Unsaved changes" : "All changes saved";
  }
  function confirmDiscard() { return !state.dirty || window.confirm("You have unsaved changes. Discard them?"); }
  function showEditor() { els.welcome.hidden = true; els.codeArea.hidden = false; }
  function showWelcome() { els.welcome.hidden = false; els.codeArea.hidden = true; }
  function fileType(path) {
    const ext = path.split(".").pop().toLowerCase();
    const map = {html:"HTML",htm:"HTML",js:"JavaScript",mjs:"JavaScript",ts:"TypeScript",css:"CSS",json:"JSON",md:"Markdown",txt:"Text",xml:"XML",svg:"SVG",yaml:"YAML",yml:"YAML",py:"Python",rs:"Rust",glsl:"Shader"};
    return map[ext] || "Plain text";
  }
  function renderTree() {
    els.tree.replaceChildren();
    const paths = [...state.files.keys()].sort((a,b) => a.localeCompare(b,undefined,{numeric:true}));
    if (!paths.length) {
      const p = document.createElement("div"); p.className="empty-state"; p.textContent="This folder contains no readable files."; els.tree.append(p); return;
    }
    for (const path of paths) {
      const row = document.createElement("button"); row.className = "tree-row" + (path===state.activePath ? " active" : "");
      row.style.paddingLeft = (8 + (path.split("/").length-1)*13) + "px";
      const icon = document.createElement("span"); icon.className="tree-icon"; icon.textContent = /\.html?$/i.test(path) ? "◇" : "·";
      const name = document.createElement("span"); name.className="tree-name"; name.textContent=path.split("/").pop(); name.title=path;
      row.append(icon,name); row.addEventListener("click",()=>openFile(path)); els.tree.append(row);
    }
  }
  async function collectDirectory(dir, prefix="") {
    for await (const [name, handle] of dir.entries()) {
      const path = prefix ? prefix + "/" + name : name;
      if (handle.kind === "directory") await collectDirectory(handle,path);
      else if (handle.kind === "file" && !name.startsWith(".")) state.files.set(path,handle);
    }
  }
  async function openFolder() {
    if (!confirmDiscard()) return;
    if (!("showDirectoryPicker" in window)) { els.fallback.click(); return; }
    try {
      const root = await window.showDirectoryPicker({mode:"readwrite"});
      state.root=root; state.files.clear(); state.activePath=null; state.activeHandle=null; state.fallbackFiles=null;
      await collectDirectory(root);
      els.project.textContent=root.name; els.folderStatus.textContent=state.files.size+" files found · local folder";
      els.refresh.disabled=false; renderTree(); showWelcome(); setDirty(false);
    } catch (error) {
      if (error.name !== "AbortError") alert("Could not open that folder: " + error.message);
    }
  }
  async function openFile(path) {
    if (!confirmDiscard()) return;
    try {
      const handle=state.files.get(path);
      const file=await handle.getFile();
      const text=await file.text();
      state.activePath=path; state.activeHandle=state.root ? handle : null; state.originalText=text;
      els.editor.value=text; els.editor.disabled=false; els.tab.textContent=path;
      els.fileMeta.textContent=fileType(path)+" · "+file.size.toLocaleString()+" bytes";
      els.run.disabled=!(/\.html?$/i.test(path));
      els.previewStatus.textContent=/\.html?$/i.test(path) ? "Ready to preview this HTML entry point." : "Select an HTML file to preview.";
      showEditor(); setDirty(false); renderTree(); updateCursor();
    } catch(error) { alert("Could not read file: "+error.message); }
  }
  async function saveFile() {
    if (!state.activeHandle || !state.dirty) return;
    try {
      const writable=await state.activeHandle.createWritable();
      await writable.write(els.editor.value); await writable.close();
      state.originalText=els.editor.value; setDirty(false);
      els.fileMeta.textContent=fileType(state.activePath)+" · "+new Blob([state.originalText]).size.toLocaleString()+" bytes";
    } catch(error) { alert("Could not save this file. Check that folder permission is still available. "+error.message); }
  }
  async function refreshFiles() {
    if (!state.root) return;
    try {
      const previous=state.activePath; state.files.clear(); await collectDirectory(state.root); renderTree();
      els.folderStatus.textContent=state.files.size+" files found · local folder";
      if (previous && !state.files.has(previous)) { state.activePath=null; state.activeHandle=null; els.editor.value=""; showWelcome(); setDirty(false); }
    } catch(error) { alert("Could not refresh folder: "+error.message); }
  }
  async function runPreview() {
    if (!state.activePath || !/\.html?$/i.test(state.activePath)) return;
    if (!window.ProjectPreview) { alert("The preview runtime did not load. Refresh the editor and try again."); return; }
    els.run.disabled=true; els.run.textContent="Building…";
    els.previewStatus.textContent="Preparing local files for preview…";
    try {
      const result=await window.ProjectPreview.buildPreview(state.files,state.activePath,els.editor.value);
      const frame=document.createElement("iframe");
      frame.title="Local project preview";
      frame.setAttribute("sandbox","allow-scripts");
      frame.srcdoc=result.html;
      els.preview.replaceChildren(frame);
      const notes=result.warnings.length ? " · " + result.warnings.join(" ") : "";
      els.previewStatus.textContent=result.resourceCount+" local resources loaded · "+(result.totalBytes/1024).toFixed(1)+" KB prepared"+notes;
    } catch(error) {
      els.previewStatus.textContent="Preview failed: "+error.message;
      const message=document.createElement("div"); message.className="empty-state";
      const strong=document.createElement("strong"); strong.textContent="Could not build preview";
      const detail=document.createElement("p"); detail.textContent=error.message;
      message.append(strong,detail); els.preview.replaceChildren(message);
    } finally { els.run.disabled=false; els.run.textContent="Run HTML"; }
  }
  function updateCursor() {
    const before=els.editor.value.slice(0,els.editor.selectionStart);
    const lines=before.split("\n");
    els.cursor.textContent="Line "+lines.length+", Column "+(lines[lines.length-1].length+1);
  }
  els.open.addEventListener("click",openFolder); els.welcomeOpen.addEventListener("click",openFolder);
  els.save.addEventListener("click",saveFile); els.refresh.addEventListener("click",refreshFiles);
  els.run.addEventListener("click",runPreview);
  els.editor.addEventListener("input",()=>setDirty(els.editor.value!==state.originalText));
  els.editor.addEventListener("keyup",updateCursor); els.editor.addEventListener("click",updateCursor);
  els.editor.addEventListener("keydown",(event)=>{
    if ((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==="s") { event.preventDefault(); saveFile(); }
    if (event.key==="Tab") { event.preventDefault(); const start=els.editor.selectionStart,end=els.editor.selectionEnd; els.editor.setRangeText("  ",start,end,"end"); setDirty(els.editor.value!==state.originalText); }
  });
  document.addEventListener("keydown",(event)=>{
    if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="s") { event.preventDefault(); saveFile(); }
  });
  els.fallback.addEventListener("change",async()=>{
    if (!els.fallback.files.length) return;
    state.files.clear(); state.fallbackFiles=new Map();
    for (const file of els.fallback.files) {
      const path=file.webkitRelativePath.split("/").slice(1).join("/");
      state.files.set(path,{getFile:async()=>file}); state.fallbackFiles.set(path,file);
    }
    state.root=null; state.activeHandle=null; state.activePath=null;
    els.project.textContent=els.fallback.files[0].webkitRelativePath.split("/")[0]+" (read-only fallback)";
    els.folderStatus.textContent=state.files.size+" files · upload fallback (read-only)";
    els.refresh.disabled=true; renderTree(); showWelcome(); setDirty(false);
  });
})();