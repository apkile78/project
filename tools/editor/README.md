# Local Development Editor

A browser-native, local-first editor for this repository.

## v0.5 capabilities

- Open a local project folder using the browser File System Access API.
- Browse files and subfolders.
- Open multiple files in tabs; unsaved edits remain in each tab while switching between files.
- Syntax-aware editing with line numbers, indentation, bracket matching, and automatic bracket pairing.
- Find and replace using Ctrl/⌘+F and Ctrl/⌘+H.
- Save the active file using the Save button or Ctrl/⌘+S.
- Run HTML entry points in an isolated preview.
- Navigate between local HTML pages using relative links.
- Bundle local CSS, images, fonts, media, and classic JavaScript assets.
- Experimental support for JavaScript ES modules with local relative imports and exports.
- Report JavaScript runtime errors and unhandled promise rejections in the preview status.
- Read-only directory-upload fallback when the native folder picker is unavailable.

## Editor language support

The bundled editor currently provides syntax modes for HTML, JavaScript, CSS, JSON, Markdown, Python, XML, and SVG. TypeScript currently uses JavaScript highlighting; YAML, Rust, GLSL, and other unlisted formats open as plain text until their language modes are added.

The editor uses a locally vendored CodeMirror 5 distribution and selected language modes/addons. These assets are stored under `vendor/codemirror/`, so the editor does not need a CDN or network connection to load its editing component. CodeMirror is distributed under the MIT license; its license is included beside the vendored files.

## Project runner behavior and limits

The project runner reads files from the selected local folder and builds an isolated iframe preview. It does not upload project contents.

### Supported in v0.5

- Local HTML entry points and relative navigation between HTML pages.
- Local CSS, images, fonts, media, and classic JavaScript assets.
- Experimental JavaScript ES modules: `<script type="module">`, static imports, re-exports, and literal dynamic imports that point to local project files.
- Relative module resolution for explicit `.js` and `.mjs` paths, plus extensionless paths that resolve to `.js`, `.mjs`, or `index.js` / `index.mjs`.
- Runtime errors and unhandled promise rejections are shown in the preview status.

### Experimental module limitations

- Module sources are loaded into Blob URLs created inside the sandboxed preview. Browser behavior must still be tested on the target Chromebook/Chrome version.
- Only local relative or project-root imports are supported. Bare package imports such as `three`, package managers, import maps, and CDN dependency resolution are not supported.
- Circular module dependencies are not supported yet.
- TypeScript, JSX/TSX, JSON modules, CSS modules, Web Workers, and `import.meta.glob` are not supported.
- Dynamic imports must use a literal local path; computed import expressions cannot be resolved.
- The lightweight import scanner is not a full JavaScript parser. Complex syntax, unusual formatting, or import-like text inside comments/strings may cause false matches or missed imports.
- Asset URLs created relative to `import.meta.url` are not remapped to project files yet.

### General limitations

- Relative `fetch()`, XMLHttpRequest, and runtime file requests are not mounted.
- Navigation is limited to relative links targeting local HTML pages. Query strings and fragment identifiers are not yet restored after navigation.
- Package managers, build tools, server-side code, backend services, and WebSocket servers are not supported.
- Individual resources above 12 MiB and total prepared resources above 40 MiB are skipped.
- The preview is sandboxed and does not receive the editor's filesystem permission. It cannot write project files.
- The browser folder picker requires a supported browser and secure context (such as HTTPS). The upload fallback is read-only.
- Folder handles, open tabs, and unsaved edits are held in memory and must be reopened after a reload. Save important edits before refreshing or closing the page.

## Privacy and safety

The editor reads files only after the user selects a folder. It writes only when the user explicitly saves. Preview code runs in a sandboxed iframe without same-origin permission. The editor does not synchronize with GitHub or send project contents to a server.

## Next steps

1. Test the module runtime on the target Chromebook and improve module graph handling.
2. Add relative runtime asset loading and module-aware fetch support.
3. Add an in-browser test runner with visible results.
4. Add explicit GitHub import/export or synchronization as a separate operation.
5. Revisit CodeMirror 6 when a local bundling workflow exists.
