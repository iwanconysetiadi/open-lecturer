# Open Lecturer website

Standalone marketing website with a white background, editorial typography, a custom research desk illustration, and an interactive workspace showcase. Includes English and Indonesian copy, responsive navigation with active section tracking, keyboard navigation and progressive section reveals that respect reduced motion.

From the repository root:

```powershell
bun run --cwd packages/website dev
```

Open the local URL printed by Vite (normally `http://127.0.0.1:4173`).

```powershell
bun run --cwd packages/website build
bun run --cwd packages/website preview
```

The static build is written to `packages/website/dist/` and can be hosted independently of the desktop application. It does not modify the desktop build or runtime.

Copy and translations live in `src/copy.ts`. All website strings use that catalogue; the website has its own English/Indonesian language switch and does not load Electron's translation runtime. Demo paper titles, authors, and manuscript text are illustrative fixtures. The showcase makes no AI requests.

Public installer URLs have not been provided. The compact download section shows the build version and dark pill buttons for Windows, macOS, and Linux. Buttons remain disabled until their HTTPS installer URLs are configured and the release is published. Installation and system requirement details are omitted from the landing page. Set verified HTTPS installer URLs in `release.json` and mark `published` true only when the release is available. The version comes from the root application package; minimum system requirements are not claimed before validation. This page makes no subscription, user-count, or benchmark claims.

The header and footer use the complete official Open Lecturer logo from `public/open-lecturer-logo.png`; avatar artwork is reused from the desktop application. DM Sans and Source Serif 4 load from Google Fonts, with system/Georgia fallbacks. For a deployment without external font requests, self-host those font files and update `src/styles.css`.

Visual direction references: <https://www.aionui.com/en> for the assistant presentation and <https://www.apple.com> for concise product storytelling. The final presentation uses a light background. FAQ and the decorative moving avatar strip are omitted. Product content and branding are specific to Open Lecturer.

## Product showcases

- `public/screenshots/`: nine real desktop screenshots captured from a clean, isolated profile. Home; Research, Teaching, Writing; Activity Map; Skills; Assistants; LaTeX; Presentation. The workspace views contain sample briefs, and the studios use demonstration source files; they are not completed AI runs.
- All 20 built-in assistants appear in a five-column chooser next to an original companion card, with circular avatars and friendly English/Indonesian introductions. Each card includes a dedicated name badge, when-to-use guidance, and six illustrative skills. The selected companion rotates every 1.8 seconds with a 180 ms card-dealing transition and respects reduced motion. The desktop chooser and card share the same top and bottom edges; no pause button is shown. Regenerate the inventory and avatar copies with `node packages/website/scripts/prepare-assistants.cjs` from the repository root.
- A compact automatic product slider combines nine application views and four Python figures with matching briefs, assistant pills, and clearly illustrative skill chips using lightning icons. Slides advance every 3 seconds, pause on hover, and provide a pause control. Reduced motion starts the slideshow paused.
- Teaching is integrated into the product slider, with six English brief variations and matching specialists. Each variation advances with the slider; a short preview and its active topic appear beside the screenshot without an internal scrollbar. The complete brief opens in a dialog that pauses playback. There is no duplicate Teaching section or copy button. The actual Quick Start model run and recording are deferred; no generated teaching files or execution video are claimed.
- The hero reuses the desktop Cony pet SVG artwork in a compact vignette with automatic relaxing, working, and celebrating states and no status tabs. The SVG assets respect reduced motion. They are copied from `public/pet-states/` with a tighter view box for the website.
- Zotero copy describes metadata and indexed passage access. Direct annotation/highlight access is not advertised as implemented.

## Python figure examples

Run `python packages/website/scripts/generate-plots.py` from the repository root with NumPy and Matplotlib installed. It recreates spectra, regression, correlation, and distribution figures in PNG/SVG and the downloadable source script. The fixed-seed synthetic data are explicitly labeled as illustrative. The figure source and SVG files remain in the static assets; download links are omitted from the showcase. Chart titles and subtitles are omitted so the visuals take focus; axes, units, legends, and uncertainty labels remain in the figures.

Provider and Zotero logos are bundled from [Simple Icons 13.21.0](https://github.com/simple-icons/simple-icons/tree/13.21.0/icons) in `public/integrations/`. They identify supported integrations and do not imply endorsement.

Additional provider marks (DeepSeek, OpenRouter, Mistral, and Groq) are bundled from `@lobehub/icons-static-svg`. The integration panels use a consistent white surface with visual previews above the copy.
