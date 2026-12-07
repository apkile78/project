# Local Development Editor

A browser-native, local-first editor for this repository.

## v0.4 capabilities

- Open a local project folder using the browser File System Access API.
- Browse files and subfolders.
- Open multiple files in tabs; unsaved edits remain in each tab while switching between files.
- Syntax-aware editing with line numbers, indentation, bracket matching, and automatic bracket pairing.
- Find and replace using Ctrl/⌘+F and Ctrl/⌘+H.
- Save the active file using the Save button or Ctrl/⌘+S.
- Run an HTML entry point as a local project in an isolated preview.
- Navigate between local HTML pages using relative links.
- Display JavaScript runtime errors and unhandled promise rejections in the preview status.
- Bundle local CSS, images, fonts, media, and classic JavaScript assets into the preview.
- Read-only directory-upload fallback when the native folder picker is unavailable.

## Editor language support

The bundled editor currently provides syntax modes for HTML, JavaScript, CSS, JSON, Markdown, Python, XML, and SVG. TypeScript currently uses JavaScript highlighting; YAML, Rust, GLSL, and other unlisted formats open as plain text until their language modes are added.

The editor uses a locally vendored CodeMirror 5 distribution and selected language modes/addons. These assets are stored under `vendor/codemirror/`, so the editor does not need a CDN or network connection to load its editing component. CodeMirror is distributed under the MIT license; its license is included beside the vendored files.

### Why CodeMirror 5 for this milestone?

The current editor has no package manager or bundling step, and it needs to run directly from local files. CodeMirror 5 can be loaded as ordinary local browser scripts. This is a practical offline-first bridge, not a claim that it is the best long-term editor architecture: CodeMirror 6 is the newer design and should be reconsidered when the project has a reliable local bundling workflow.

## Project runner behavior and limits

The project runner builds a preview from the selected local folder and executes it in a sandboxed iframe. The editor itself does not upload the project.

Supported in v0.4:
- Local HTML entry points.
- Relative navigation between local HTML pages.
- Local CSS, images, fonts, media, and classic JavaScript bundled into the preview.
- JavaScript runtime errors and unhandled promise rejections reported in the preview status.

Current limitations:
- JavaScript ES modules and module-style imports are skipped and reported.
- Relative `fetch()`, XMLHttpRequest, workers, and runtime file requests are not mounted.
- Navigation is limited to relative links targeting local HTML pages. Directory links resolve to `index.html`; query strings and fragment identifiers are not yet restored after navigation.
- Package managers, build tools, server-side code, backend services, and WebSocket servers are not supported.
- Very large files and projects are limited to protect browser memory; individual resources above 12 MiB and total prepared resources above 40 MiB are skipped.
- The preview is sandboxed and does not receive the editor's filesystem permission. It cannot write project files.
- The browser folder picker requires a supported browser and secure context (such as HTTPS). The upload fallback is read-only.
- Folder handles, open tabs, and unsaved edits are held in memory and must be reopened/recovered after a reload. Save important edits before refreshing or closing the page.

## Privacy and safety

The editor reads files only after the user selects a folder. It writes only when the user explicitly saves. Preview code runs in a sandboxed iframe without same-origin permission. The editor does not synchronize with GitHub or send project contents to a server.

## Next steps

1. Add a module-aware runtime and reliable relative resource loading.
2. Add an in-browser test runner with visible results.
3. Add explicit GitHub import/export or synchronization as a separate operation.
4. Revisit CodeMirror 6 when a local bundling workflow exists.
