# Local Development Editor

A browser-native, local-first editor for this repository.

## v0.2 capabilities

- Open a local project folder using the browser File System Access API.
- Browse files and subfolders.
- Read and edit text files; save changes to selected local files.
- Preview an HTML entry point with local CSS, images, fonts, media, and classic JavaScript assets bundled into the sandboxed preview.
- Use Ctrl/⌘+S to save and Tab to insert indentation.
- Read-only directory-upload fallback when the native folder picker is unavailable.

## Preview behavior and limits

The preview builder reads referenced local resources from the selected folder and converts them to data URLs or inline styles/scripts. It runs the resulting document in a sandboxed iframe. The editor itself does not upload the project.

This is a static preview, not a local web server. Current limitations:

- JavaScript ES modules and module-style imports are skipped and reported.
- Relative `fetch()`, XMLHttpRequest, workers, and runtime file requests are not mounted.
- Local navigation between HTML pages is not yet implemented.
- Package managers, build tools, server-side code, backend services, and WebSocket servers are not supported.
- Very large files and projects are limited to protect browser memory; individual resources above 12 MiB and total prepared resources above 40 MiB are skipped.
- The preview is sandboxed and does not receive the editor's filesystem permission. It cannot write project files.
- The browser folder picker requires a supported browser and secure context (such as HTTPS). The upload fallback is read-only.
- Folder handles and editor state are held in memory and must be reopened after a reload.

## Privacy and safety

The editor reads files only after the user selects a folder. It writes only when the user explicitly saves. Preview code runs in a sandboxed iframe without same-origin permission. The editor does not synchronize with GitHub or send project contents to a server.

## Next steps

1. Add a lightweight syntax-aware editor.
2. Design module-aware preview and multi-page navigation.
3. Add an in-browser test runner with visible results.
4. Add explicit GitHub import/export or synchronization as a separate operation.
