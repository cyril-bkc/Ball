# Repository Guidelines

## Project Structure & Module Organization

This repository is a small Phaser/Vite browser game:

- `src/main.js` contains the Phaser scene, expanded-map camera, WASD and multi-touch input, movement inertia, weapon/reload/damage logic, enemy spawning/AI and health, health/money/round HUD, merchant shop, weapon inventory and switching, bullet ownership/bounce, coins, wall colliders, sparks, and responsive resizing.
- `src/style.css` provides the full-viewport page layout.
- `index.html` is the browser entry point and contains only the game mount element.
- `docs/` contains local development and deployment notes.
- `启动本地服务器.bat`, `启动本地测试.bat`, and `构建并打开预览.bat` are Windows quick-start shortcuts.
- `dist/` is generated output; never edit it directly.

## Documentation Conventions

- Project documentation under `docs/` must be written in Simplified Chinese.
- Keep project-specific status, controls, mechanics, deployment notes, and known issues in Chinese Markdown documents under `docs/`.
- Keep code identifiers and command names unchanged when documenting them; explain their meaning in Chinese.

Keep runtime code under `src/`, static assets under `public/` or `src/assets/`, and future tests under `tests/`.

## Build, Test, and Development Commands

Run these from the repository root:

```bash
pnpm install      # install dependencies
pnpm run dev      # start Vite development server
pnpm run build    # create the production bundle in dist/
pnpm run preview  # serve the built bundle locally
```

On Windows, double-click `启动本地测试.bat` to start the dev server and open the first available port from `5173-5182`. Use `构建并打开预览.bat` to build and open the production preview on the first available port from `4173-4182`. The shortcuts can use the Codex-bundled Node.js runtime when `node` is not on PATH.

## Coding Style & Naming Conventions

Use two-space indentation in JavaScript and CSS. Use `camelCase` for variables and functions, `PascalCase` for classes, and descriptive constants in `UPPER_SNAKE_CASE`. Keep game behavior in `src/main.js`; keep layout-only changes in `src/style.css`.

## Testing Guidelines

No automated test framework or coverage threshold is configured. Validate changes with `pnpm run build`, then manually check random non-wall spawning, camera/map bounds, W/A/S/D movement, mouse and multi-touch shooting, weapon reloads, weapon switching, wall bounce and hit sparks, enemy entry and weapon-dependent health/damage, coin pickup/money HUD, the 01:00 countdown, end-of-round rest button, merchant prompt, shop selection/purchase/exit, health reduction, browser console errors, and both wide and narrow viewports.

## Commit & Pull Request Guidelines

No Git history is available, so use concise imperative messages such as `game: tune wall bounce`. Pull requests should describe the behavior change, list affected files, include validation commands, and attach a screenshot or deployed URL for visual changes.
