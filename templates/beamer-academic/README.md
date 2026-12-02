# Beamer Academic theme

`beamerthemeAcademic.sty` is vendored from [Faust-Donf/beamer-academic](https://github.com/Faust-Donf/beamer-academic) under the MIT License. The upstream package identifies itself as Academic Beamer Theme v1.5 (2026-08-17).

- Upstream asset: `assets/beamerthemeAcademic.sty`
- Upstream license: MIT; see [`LICENSE`](LICENSE)
- Retrieved from the upstream `main` branch on 2026-11-30
- Local SHA-256: `E50D5FC37CD271117B6C6DD593A669B8E590B6DDD1189C185C68252EC409AB58`
- The vendored `.sty` file is unmodified.

When distributing a deck package that includes this theme file, include the MIT `LICENSE` alongside it. Keep generated TeX and assets on relative paths so the deck can be rebuilt on another machine with a compatible XeLaTeX installation.

If a deck built with this theme includes a contents or agenda slide, keep it at section level (`1.1`, `1.2`, ...) and do not list subsections (`1.2.1`, ...). Set `\setcounter{tocdepth}{1}` in the deck source, or use an equivalent restriction in the chosen template.
