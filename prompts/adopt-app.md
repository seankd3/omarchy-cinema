# Prompt: Add Omarchy Live Themes support to an open-source app

Copy and paste this prompt into Claude Code, Codex, Antigravity, or Cursor inside any open-source application repository.

---

```text
Goal: Make this application automatically inherit Omarchy Live Themes via the
Omarchy Theme Material Protocol v1 in one clean, minimal, upstreamable PR.

Contract location at runtime:
- CSS:  ${XDG_STATE_HOME:-~/.local/state}/omarchy/current/theme/theme.css
- JSON: ${XDG_STATE_HOME:-~/.local/state}/omarchy/current/theme/theme.json
- Generation marker (watch for live reload):
        ${XDG_STATE_HOME:-~/.local/state}/omarchy/current/theme.generation

Rules:
1. Find the app's single theme entry point (CSS tokens, Electron theme loader,
   GTK4 stylesheet, Qt palette/QML singleton, or TUI color table) and locate
   hard-coded colors, corner radii, backdrop filters, grain overlays, and outer
   drop shadows.
2. Map the app's semantic tokens to the Omarchy contract in ONE place (one
   mapping table or stylesheet):
   - Window canvas / main background -> glass.base (--omarchy-glass-base)
   - Sidebar / recessed chrome       -> glass.sunken (--omarchy-glass-sunken)
   - Cards, inputs, code blocks      -> surface.base (--omarchy-surface-base)
   - Hover / selected states         -> surface.hover / surface.selected
   - Popovers, menus, dialogs, tips  -> surface.overlay (--omarchy-surface-overlay)
   - Primary / muted / accent text   -> text.base / text.muted / text.accent
   - Primary action fill + ink       -> accent.fill + text.onAccent
   - Focus rings                     -> focus (--omarchy-focus)
   - Hairline / control borders      -> line.base / line.control / line.width
   - Shape and elevation             -> shape.radius, shape.control,
                                        elevation.raised, elevation.overlay
   - UI labels                       -> label.font, label.case,
                                        label.tracking, label.weight
   - For TUIs: use ansi[0..15] + text/accent/line, and leave the root terminal
     background transparent/unset so compositor glass shines through.
3. When the Omarchy theme is active, disable CSS backdrop-filter, grain
   overlays, blurred outer box-shadows, and semi-transparent washes over glass
   planes (the Hyprland compositor owns blur and outer shadows; CSS blur or
   shadows over color-keyed glass create blotchy halos).
4. Watch theme.css or theme.json (and theme.generation if watching the parent
   directory) so switching themes in Omarchy hot-reloads the app cleanly
   without restarting. In Electron, read theme.css in the main process and
   inject it via webContents.insertCSS rather than a file:// @import.
5. Keep graceful fallback: when the Omarchy files do not exist (non-Omarchy
   Linux, macOS, Windows), the app keeps its existing default theme unchanged.
6. Do NOT add a new settings UI, per-theme conditionals, or hard-coded colors
   of your own.

Verification before finishing:
- If you added a CSS mapping file, run:
    omarchy-live-themes/tools/live-theme check-app <your-css-file>
  (passes against both light `wii` and dark `tron-legacy`).
- Run the repository's existing test and build suite.
- Capture and visually inspect one screenshot in a light Omarchy theme (`wii`)
  and one in a dark Omarchy theme (`tron-legacy`), verifying crisp text
  contrast, clean solid popups/tooltips, and zero patchy glass.
```
