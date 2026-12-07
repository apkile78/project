# Local Development Editor

A browser-native, local-first editor for this repository. Open `index.html` in a compatible browser or serve this folder from a static host.

## v0.1 capabilities

- Open a local project folder using the browser File System Access API.
- Browse files and subfolders.
- Read and edit text files.
- Save changes to selected local files with explicit folder permission.
- Preview the current contents of a standalone HTML file in a sandboxed iframe.
- Use Ctrl/⌘+S to save and Tab to insert indentation.

## Important limitations

- The native folder picker requires a supported browser and a secure context (for example, HTTPS or localhost). It may be unavailable in embedded previews.
- If the folder picker is unavailable, a directory-upload fallback can browse and read selected files, but cannot save changes back to them.
- Folder handles and open-file state are held in memory; reopening the editor requires selecting the folder again.
- The first preview runs only the selected HTML document. Relative project assets, local module imports, development servers, and full multi-file applications are not mounted yet.
- The editor currently uses a native text area: no syntax highlighting, language services, terminal, Git client, or automated test runner yet.

## Privacy and permissions

Files are read only after the user selects a folder. Saving writes only to the selected file handle. The editor does not upload project contents or synchronize with GitHub. Browser permission and support rules still apply.

## Next steps

1. Add a proper lightweight code editor with syntax highlighting.
2. Design a local project preview/runtime that resolves relative files safely.
3. Add an in-browser test runner and visible test output.
4. Add explicit GitHub import/export or synchronization as a separate operation.
