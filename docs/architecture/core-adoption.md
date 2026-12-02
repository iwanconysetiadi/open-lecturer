# Open Lecturer Core Adoption

Open Lecturer uses a separate local Rust backend. The current backend binary and API
contract come from OpenLecturerCore. This application is preparing to use a maintained
Open Lecturer Core fork while keeping the desktop client usable during the transition.

## Compatibility boundary

The Electron main process starts one backend binary and gives its local HTTP port to the
renderer. The renderer calls the backend through the shared HTTP adapter. A replacement
backend must preserve the startup contract and the API routes and response shapes used by
the current client before it can replace OpenLecturerCore as the default.

For local development, point the application at a compatible fork build:

```powershell
$env:OPEN_LECTURER_CORE_BIN = 'D:\path\to\open-lecturer-core.exe'
bun run start
```

The binary can keep the `open-lecturer-core.exe` filename during the first migration. The explicit
environment path also allows a differently named binary. `OPEN_LECTURER_BACKEND_BIN` remains a
compatibility alias for older development scripts.

## Adoption sequence

1. Keep the upstream source in a separate fork/repository and retain its Apache-2.0
   license, notices, and attribution.
2. Build the fork without changing the backend startup flags, local bind behavior, or
   existing HTTP/WebSocket contracts used by this application.
3. Add academic services in separate backend domains: research projects, references,
   paper metadata and annotations, datasets, figures, and LaTeX build jobs.
4. Add the client API contracts and UI integrations for each domain before removing
   unrelated upstream capabilities.
5. Once the fork is stable, update the release artifact source and bundled binary
   configuration together. The current package build still downloads the pinned OpenLecturerCore
   release; `OPEN_LECTURER_CORE_BIN` only selects a local development binary today.

## Data ownership

The core should own structured records and durable application state in SQLite. Original
papers, datasets, figures, and LaTeX project files should remain ordinary files in the
user's academic project folders, with database records referring to their paths and
metadata. This keeps files usable by external research tools while letting the core manage
search, relationships, annotations, and background jobs.
