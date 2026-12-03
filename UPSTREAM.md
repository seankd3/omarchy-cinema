# Upstream proposal: Live and Material Themes for Omarchy

**One sentence:** let any Omarchy theme declare its material and an optional
live reactive backdrop as pure data in its theme directory, with zero new
settings menus and zero executable code in themes.

## Why

Today, an Omarchy theme is mostly a color palette, a static wallpaper, and a
border radius. Making a desktop truly feel like the future requires two things
that belong together:

1. **A living world behind and around real windows** drawn in the same frame as
   Hyprland's windows, with color-keyed glass that keeps text 100% opaque and
   holds still at zero cost when *No animations* is on.
2. **Deeper, unified app theming without M x N maintenance:** one small set of
   declarative material tokens in `colors.toml` compiled into a universal
   runtime contract (`theme.json` + `theme.css`) and Omarchy's app templates,
   so every app (Files, btop, T3 Code, Quickshell, and any open-source app that
   imports `theme.css`) inherits the theme's true material automatically.

## How it fits Omarchy's conventions

- **Zero new settings menus.** Omarchy's existing toggles remain the single
  authority: *Glassy windows* / *Opaque windows*, *No animations*, *No gaps*,
  and *Corners* (`corners-rounded` / `corners-sharp`) all work out of the box.
- **Zero executable code in themes.** Themes stay pure data directories safe
  for `omarchy theme install`. Omarchy's existing `INSTALLED_THEME_DENIED`
  list in `/usr/share/omarchy/bin/omarchy-theme-set` stays untouched. Live
  backdrops are sandboxed GLSL ES 3.00 fragment shaders validated against a
  versioned contract (`plugin/contract.glsl`).
- **Backwards-compatible `colors.toml`.** The 10 optional material tokens
  (`radius`, `control_shape`, `line`, `line_width`, `elevation`, `label_font`,
  `label_case`, `label_tracking`, `label_weight`, `alert`) are flat quoted
  keys. `omarchy-theme-color` parses them unchanged, and omitting all 10 yields
  Omarchy's exact stock defaults.
- **Proven across all 24 stock Omarchy themes + 7 live themes.**
  `tools/theme-build.py --check` passes 31/31 themes (including `vantablack`,
  `white`, `tokyo-night`, `catppuccin`, `nord`, `wii`, `tron-legacy`,
  `oblivion`), mathematically guaranteeing:
  - every solid surface, border, and meter stays >= 10/255 off all 4 glass shades
  - every text pair meets WCAG 4.5:1
  - every interactive border and focus ring meets 3:1
  - zero outer blur halos over compositor glass

## Upstream integration (three small seams)

1. **`omarchy-pkgs`: ship the Hyprland backdrop plugin in lockstep.**
   The C++ plugin (`plugin/main.cpp`) depends on Hyprland internals and pins
   the exact `hyprland=` version. Building it in `omarchy-pkgs` in the same
   push as each Hyprland release keeps `omarchy update` atomic and never blocks
   upgrades. When a theme has no `backdrop.frag`, the plugin is completely idle
   (0 draws, 0 frame requests).
2. **`omarchy-theme-set-templates`: emit `theme.json` + `theme.css` and
   material-aware defaults.**
   Integrate `tools/theme-build.py`'s derivation step into Omarchy's template
   pipeline so every theme switch writes `~/.local/state/omarchy/current/theme/`
   `theme.json` and `theme.css`, and drives `gtk.css`, `btop.theme`,
   `shell.toml`, `t3code.json`, `t3code.css`, and folder icons from one source
   of truth. This also fixes light-mode T3 Code contrast and glass-leak bugs
   across the board.
3. **Open ecosystem protocol (`docs/theme-protocol.md` + `prompts/`).**
   Publish the 1-page `theme.json` / `theme.css` protocol and drop-in coding
   agent prompts (`prompts/adopt-app.md`, `prompts/create-theme.md`) so third-
   party app authors and contributors can adopt unified Omarchy theming in one
   small PR without tracking Omarchy internals.
