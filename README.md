<div align="center">

<a href="https://iwanconysetiadi.github.io/open-lecturer/">
  <img src="packages/website/public/brand/logo-552.webp" alt="Open Lecturer" width="320" />
</a>

# Big ideas need _a little more room._

**An academic desktop workspace where your papers, data, writing and AI assistants finally live together.**

[![Website](https://img.shields.io/badge/website-open--lecturer-245bed?style=for-the-badge&logo=githubpages&logoColor=white)](https://iwanconysetiadi.github.io/open-lecturer/)
[![License](https://img.shields.io/badge/license-Apache%202.0-172838?style=for-the-badge)](LICENSE)
[![Desktop](https://img.shields.io/badge/desktop-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-6d5ef6?style=for-the-badge)](#download)
[![Free](https://img.shields.io/badge/application-free-368170?style=for-the-badge)](#download)

[**Visit the website**](https://iwanconysetiadi.github.io/open-lecturer/) · [Meet the team](#your-ai-team) · [What's inside](#whats-inside) · [Download](#download) · [Bahasa Indonesia](#bahasa-indonesia)

<br />

<img src="packages/website/public/screenshots/home-1600.webp" alt="Open Lecturer workspace" width="900" />

</div>

<br />

## Why Open Lecturer

Research is scattered across a reference manager, a chat window, a plotting script, a word processor and a folder of PDFs. Open Lecturer brings them into one calm workspace, with specialist assistants that know the difference between reading a paper, drafting a section and building a lecture.

|                                                                                                           |                                                                                                                            |                                                                                                                               |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Choose your intelligence**<br />Bring your own API key. Pick a provider and a model for each assistant. | **Make expertise reusable**<br />Academic skills for research, teaching, data and writing, plus your own reusable methods. | **Keep your tools connected**<br />Zotero, files and MCP tools in one place, with control over what each assistant can reach. |

<br />

## Your AI team

Twenty specialist assistants, each with a place in your workflow. You choose the model provider behind every conversation.

<div align="center">
  <img src="packages/website/public/screenshots/assistants-1600.webp" alt="The Open Lecturer assistant team" width="900" />
</div>

| Assistant | Focus                                           |
| --------- | ----------------------------------------------- |
| **Nora**  | Your academic coordinator                       |
| **Cita**  | Literature and references, with Zotero          |
| **Rita**  | Research and reading                            |
| **Tera**  | Writing and LaTeX                               |
| **Gita**  | Scientific plotting with Python                 |
| **Dira**  | Scientific and technical diagrams               |
| **…**     | Statistics, slides, forms, lab manuals and more |

<br />

## What's inside

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="packages/website/public/screenshots/writing-800.webp" alt="Academic writing" />
      <br /><b>Write</b><br />
      Draft manuscripts, work on LaTeX and polish academic prose with an assistant that stays in context.
    </td>
    <td width="50%" valign="top">
      <img src="packages/website/public/screenshots/scientific-data-800.webp" alt="Scientific data" />
      <br /><b>Analyse</b><br />
      Turn data into publication-ready figures and statistics without leaving the workspace.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="packages/website/public/screenshots/teaching-800.webp" alt="Teaching" />
      <br /><b>Teach</b><br />
      Start a lecture from a brief and shape it into notes, slides and a teaching plan.
    </td>
    <td width="50%" valign="top">
      <img src="packages/website/public/screenshots/activity-map-800.webp" alt="Activity map" />
      <br /><b>Stay oriented</b><br />
      Follow what each assistant is reading, running and changing, then review before anything lands.
    </td>
  </tr>
</table>

<br />

## Bring your own models

Use a supported provider or a local model. Add a key, check the connection, and pick the models you want. Open Lecturer lists what your key can reach and preselects popular choices so you can start quickly.

<div align="center">
  <img src="packages/website/public/integrations/openai.svg" alt="OpenAI" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/anthropic.svg" alt="Anthropic" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/googlegemini.svg" alt="Gemini" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/deepseek.svg" alt="DeepSeek" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/xai.svg" alt="xAI" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/mistral.svg" alt="Mistral" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/qwen.svg" alt="Qwen" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/openrouter.svg" alt="OpenRouter" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/groq.svg" alt="Groq" height="30" />&nbsp;&nbsp;&nbsp;
  <img src="packages/website/public/integrations/ollama.svg" alt="Ollama" height="30" />
</div>

<br />

## Download

Open Lecturer is a free desktop application for Windows, macOS and Linux.

> **Status:** installers are not published yet. The website shows the download buttons as soon as a release is available. Watch this repository to be notified.

<br />

## Bahasa Indonesia

**Open Lecturer** adalah workspace akademik desktop yang menyatukan makalah, data, tulisan, dan asisten AI Anda. Aplikasinya gratis, Anda membawa kunci API sendiri, dan Anda memilih model untuk setiap asisten. Ada dua puluh asisten spesialis untuk riset, literatur, penulisan, data, dan pengajaran.

Kunjungi [situs resminya](https://iwanconysetiadi.github.io/open-lecturer/) (tersedia dalam bahasa Indonesia). Installer belum dipublikasikan.

<br />

## Build from source

Open Lecturer is an Electron + React + TypeScript desktop app (Arco Design, UnoCSS) with a Rust backend, **Open Lecturer Core**, that lives in its own repository: [open-lecturer-core](https://github.com/iwanconysetiadi/open-lecturer-core).

```bash
# 1. Get the app and its core
git clone https://github.com/iwanconysetiadi/open-lecturer.git
cd open-lecturer
git clone https://github.com/iwanconysetiadi/open-lecturer-core.git core

# 2. Build the core once (needs a Rust toolchain)
cargo build -p open-lecturer-app --manifest-path core/Cargo.toml

# 3. Install and run the desktop app (needs Bun)
bun install
bun run start
```

`bun run start` finds the local core build in `core/target/debug` automatically.

```bash
bun run test        # unit tests (Vitest)
bunx tsc --noEmit   # type check
bun run lint        # Oxlint
```

Conventions, architecture and contribution rules: [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/architecture/overview.md](docs/architecture/overview.md). The public website lives on the [`site/landing`](https://github.com/iwanconysetiadi/open-lecturer/tree/site/landing) branch.

## Attribution

Open Lecturer is based on [AionUI by iOfficeAI](https://github.com/iofficeai/aionui). Upstream license terms and copyright notices are retained in [LICENSE](LICENSE) and in source headers.

## License

Released under the [Apache License 2.0](LICENSE).
