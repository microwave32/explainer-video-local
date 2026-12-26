# Explainer Video Local

A Claude Code project with 132 animated templates, local English Kokoro narration and MP4 export. Derived from [DoorlessAI](https://github.com/doorlessai/explainer-video/tree/54f8e68ff3c52dd3625be3bac966ed9ecfcc5336) under the included MIT license.

## Windows setup

Install Node.js 22 or newer, Python 3.12, Chrome, FFmpeg with ffprobe and Claude Code. Open PowerShell in the extracted project folder. Setup uses internet access for dependencies and about 115 MB of voice files.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --require-hashes -r requirements.txt
.\.venv\Scripts\python.exe get_models.py
npm test
```

Each time you start a new terminal here, run

```powershell
$env:EXPLAINER_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
New-Item -ItemType Directory -Force out | Out-Null
claude
```

Try `/explainer-video Explain how thunderstorms form in 60 seconds for TikTok, 9:16`. Browse [the style index](styles/INDEX.md). The project skill loads inside this folder. On macOS or Linux use python3.12, .venv/bin/python and export EXPLAINER_PYTHON="$PWD/.venv/bin/python". Set CHROME_PATH to your browser executable if discovery fails.

## Smoke tests

From the configured terminal, run these separately from Claude.

```sh
node core/build-film.mjs 3d-globe-network --aspect 9:16 --fps 24 --out out/demo.mp4 --no-voice
```

For speech, use an English scene with --require-voice instead of --no-voice. Voice defaults to af_heart. Set KOKORO_VOICE to another installed English voice ID. Captions use estimated phrase timing. Shorten narration if it exceeds the scene. Background music is off.

## Scope and privacy

The renderer requires sandboxed Chromium. Only trusted templates and scenes should be rendered. The local server limits host, origin and paths, rejects symlink escapes, and sets a content security policy. Browser requests are filtered to the render origin. This is not OS-level network isolation. Claude Code itself may send prompts and project context to its provider. Keep secrets elsewhere. No MCP, paid speech, affiliate integration, upstream bootstrap or repository ingestion is included. Model hashes pin the downloaded release bytes. Review external model licenses for your use.

Tests check all template HTTP responses, metadata and server restrictions. They do not prove every animation renders. Windows setup and the full browser render need local verification.

## Private GitHub upload

Optional, once, from a fresh extracted folder with Git and GitHub CLI installed. Run `gh auth login` then `python publish_private.py`. It creates a new private repository on the signed-in personal account, checks visibility before pushing and stops on conflicts. Local videos, scenes, voice models and dependencies stay excluded.
