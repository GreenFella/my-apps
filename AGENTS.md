# Working on Grove

Grove is a personal, installable app hub. These rules apply to every app, including future additions.

## Platform and UI

- Keep the runtime plain HTML, CSS and JavaScript. Serve the repository root directly on GitHub Pages. Use project-relative paths in HTML, modules, CSS, the manifest and service worker. Keep assets local and licensed. No build requirement, Firebase, Vercel, third-party analytics or additional backends.
- Keep the home screen mobile-friendly, searchable, accessible by keyboard and usable offline. Use native controls with accessible names, visible focus and readable contrast. Respect reduced motion. Test at 320px and on desktop.
- Treat every saved, imported or remote value as untrusted. Use textContent or input.value for data. Never interpolate it into markup. Restrict user-provided external links to safe HTTP(S) URLs without credentials and isolate new windows.
- Do not weaken the content security policy. Never commit user data, backups, credentials, environment files or local test profiles.

## Add an app

1. Choose a unique permanent lowercase kebab-case ID. Copy apps/template.js to apps/<id>.js. Export valid(data) and mount(root, { read, write }). Scope styles to the app. Return cleanup for timers and global listeners.
2. Import the module in registry.js and add its id, display name, description and app module. Supply a local assets/<id>.svg icon with a 64×64 viewBox. The hub handles navigation, favorites, settings, backups and syncing.
3. Include the ID in sw.js. Include any additional CSS and static files in both the page and offline shell as needed. Bump the sw.js cache version for every release that changes cached files, even if filenames stay the same. Scope cache cleanup to Grove and its project path. Never cache GitHub requests.
4. Add validation and browser coverage. Check the new app offline after a fresh online install, after reload, and against existing saves.

## Protect progress and secrets

- Use only the provided read and write functions for app progress. No per-app storage, cloud clients, timers for uploading or alternate credentials. Keep app data separate, small, JSON-safe, versioned and free of tokens. A missing save returns null. Never write default data on mount or replace unreadable data.
- Write immediately on every meaningful edit, including text input. The hub shows write errors. The provided write(data) returns true on success and false on failure. Update success indicators only after write succeeds. Keep unsaved input available for recovery.
- Never rename or reuse IDs, change existing storage keys, clear site data, or reset progress during an update. Keep validators backward compatible with older local, cloud and backup formats. For schema changes test a lossless migration, retain unknown fields and a recoverable prior copy, and fail safely on unsupported newer formats.
- Keep GitHub REST access in saves.js. Target only the user’s private my-app-saves repository, default branch, one saves/<id>.json per app. Verify repository identity and privacy before touching files. Preserve immediate local durability, dirty state across reloads, periodic change batching, serial writes, revision checks, offline retry and in-flight edits. Never overwrite divergent saves automatically. Retain both versions, require an explicit choice and preserve the other in snapshots.
- Keep Settings, visible sync state, manual sync, conflict review, backup export and restore available. Validate backup ID, version and data before replacement. Never include credentials or settings in a backup.
- Never hardcode, log, publish, place in a URL, cache or expose the access token. Keep it in memory by default. Persistence requires explicit opt-in with a clear warning about unencrypted storage, same-origin scripts and device access. Support removing it. Send it only as an Authorization header to api.github.com over HTTPS. Do not print raw request objects, remote errors or tokens in tests.

## Verification

Run node --test tests/*.test.mjs and the Chromium suite in README.md. Use isolated simulated GitHub responses, never a real token or personal save. Exercise offline reloads, failed uploads, conflicting revisions, manual resolution, restoration, progress across upgrades, and both credential modes. Keep deployment static. Do not push or publish unless requested.
