#!/usr/bin/env python3
"""Compiles a theme's colors.toml into the universal Omarchy Live Themes
runtime contract (theme.json, theme.css) and every derived app theme
(t3code.json, t3code.css, btop.theme, shell.toml, shell.bar.toml, gtk.css,
folders.json), enforcing contrast, glass-gap, control, and elevation invariants.

    tools/theme-build.py <theme-dir>...
    tools/theme-build.py --contract <theme-dir>...
    tools/theme-build.py --check <theme-dir>...
    tools/theme-build.py --check --app <css> --theme <theme-dir>
"""

import argparse
import colorsys
import copy
import json
import os
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATES = ROOT / "templates"

ANSI_KEYS = (
    "background", "red", "green", "yellow", "blue", "magenta", "cyan", "foreground",
    "muted", "bright_red", "bright_green", "bright_yellow", "bright_blue",
    "bright_magenta", "bright_cyan", "bright_foreground",
)
MOTION_PRESETS = {
    "glide": (120, 200, 320, "cubic-bezier(0.22, 1, 0.36, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.4, 0, 1, 1)"),
    "snap": (80, 140, 220, "cubic-bezier(0.15, 0.9, 0.2, 1)", "cubic-bezier(0.12, 0.95, 0.2, 1)", "cubic-bezier(0.4, 0, 1, 1)"),
    "spring": (140, 240, 360, "cubic-bezier(0.34, 1.36, 0.64, 1)", "cubic-bezier(0.22, 1.28, 0.36, 1)", "cubic-bezier(0.4, 0, 0.85, 1)"),
    "step": (70, 130, 200, "steps(4, end)", "steps(3, end)", "steps(2, end)"),
}
HEX_RE = re.compile(r"#[0-9a-fA-F]{6}\b")
RGBA_RE = re.compile(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)")
BTOP_LINE = re.compile(r'^theme\[(\w+)\]="([^"]*)"', re.M)
BTOP_TEXT = ("main_fg", "title", "hi_fg", "inactive_fg", "graph_text", "proc_misc")
BTOP_BOXES = ("cpu_box", "mem_box", "net_box", "proc_box")
BTOP_GRAPHS = tuple(
    f"{graph}_{stop}"
    for graph in ("temp", "cpu", "free", "cached", "available", "used", "download", "upload", "process")
    for stop in ("start", "mid", "end")
)
# The contrast each btop color keeps on main_bg (selected_fg: on selected_bg),
# on top of the 10/255 gap from every glass shade that all of them keep.
BTOP_FLOORS = {
    "selected_bg": 0, "meter_bg": 0, **{f"gradient_color_{i}": 0 for i in range(8)},
    **dict.fromkeys(BTOP_TEXT, 4.5), "selected_fg": 4.5,
    **dict.fromkeys(BTOP_BOXES, 3.0), "div_line": 2.5,
    **dict.fromkeys(BTOP_GRAPHS, 3.0),
}
GTK_WINDOW_BGS = {
    "--window-bg-color",
    "--view-bg-color",
    "--headerbar-bg-color",
    "--sidebar-bg-color",
    "--secondary-sidebar-bg-color",
    "--headerbar-backdrop-color",
}


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return "#{:02x}{:02x}{:02x}".format(*(max(0, min(255, round(c))) for c in rgb))


def blend(a, b, t):
    ra, rb = hex_to_rgb(a), hex_to_rgb(b)
    return rgb_to_hex(tuple(x + (y - x) * t for x, y in zip(ra, rb)))


def max_channel_diff(a, b):
    return max(abs(x - y) for x, y in zip(hex_to_rgb(a), hex_to_rgb(b)))


def luminance(h):
    lin = []
    for c in hex_to_rgb(h):
        v = c / 255.0
        lin.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def glass_gap(h, glasses):
    return min(max_channel_diff(h, g) for g in glasses)


def step_until(start, toward, predicate, steps=120):
    for i in range(steps + 1):
        c = blend(start, toward, i / steps)
        if predicate(c):
            return c
    return toward


def parse_colors_toml(path):
    raw = {}
    for line in path.read_text().splitlines():
        m = re.match(r'^\s*([a-zA-Z0-9_]+)\s*=\s*"([^"]*)"', line)
        if m:
            raw[m.group(1)] = m.group(2)
    return raw


def normalize_hex(val, fallback):
    if val and re.fullmatch(r"#[0-9a-fA-F]{6}", val.strip()):
        return val.strip().lower()
    return fallback


def resolve_material(raw, slug):
    mode = "light" if raw.get("mode", "dark").strip().lower() == "light" else "dark"
    is_light = mode == "light"

    bg = normalize_hex(raw.get("background"), "#f4f5f7" if is_light else "#12151a")
    fg = normalize_hex(raw.get("foreground"), "#12161c" if is_light else "#eaeef4")
    accent_raw = normalize_hex(raw.get("accent"), "#0c7eb3" if is_light else "#39c8ff")
    muted_raw = normalize_hex(raw.get("muted"), blend(bg, fg, 0.62))
    bright_fg = normalize_hex(raw.get("bright_foreground"), "#000000" if is_light else "#ffffff")

    def shade(key, fallback_t):
        return normalize_hex(raw.get(key), blend(bg, fg, fallback_t))

    glass_base = bg
    glass_raised = shade("lighter_background", 0.04 if is_light else 0.06)
    glass_sunken = shade("dark_background", 0.08 if is_light else 0.02)
    glass_deep = shade("darker_background", 0.14 if is_light else 0.01)
    glasses = (glass_base, glass_raised, glass_sunken, glass_deep)
    glass_amount = float(raw.get("glass", "0.85"))

    def color_key(k, default_light, default_dark):
        return normalize_hex(raw.get(k), default_light if is_light else default_dark)

    red = color_key("red", "#b52828", "#ff5a52")
    yellow = color_key("yellow", "#7a5600", "#ffd15c")
    orange = color_key("orange", "#9e4400", "#ff8a26")
    green = color_key("green", "#0f6e40", "#3cffb4")
    cyan = color_key("cyan", "#00698c", "#5ad1e6")
    blue = color_key("blue", "#165ba6", "#4da3ff")
    magenta = color_key("magenta", "#7240ad", "#b98cff")
    brown = color_key("brown", "#6e4a2b", "#b07238")

    # Material tokens (10 optional flat keys in colors.toml)
    radius_present = "radius" in raw and raw["radius"].strip() != ""
    radius = max(0, min(24, int(float(raw["radius"])))) if radius_present else 0
    control_shape = raw.get("control_shape", "match").strip().lower()
    if control_shape not in ("match", "pill"):
        control_shape = "match"
    line_source = raw.get("line", "foreground").strip().lower()
    if line_source not in ("foreground", "accent"):
        line_source = "foreground"
    line_width = 2 if str(raw.get("line_width", "1")).strip() == "2" else 1
    elevation = raw.get("elevation", "flat").strip().lower()
    if elevation not in ("flat", "bevel", "shadow", "glow"):
        elevation = "flat"
    label_font = raw.get("label_font", "mono").strip().lower()
    if label_font not in ("mono", "sans"):
        label_font = "mono"
    label_case = raw.get("label_case", "none").strip().lower()
    if label_case not in ("none", "upper"):
        label_case = "none"
    label_tracking = max(0.0, min(0.2, float(raw.get("label_tracking", "0"))))
    label_weight = max(300, min(800, int(float(raw.get("label_weight", "400")))))
    motion_style = raw.get("motion", "glide").strip().lower()
    if motion_style not in MOTION_PRESETS:
        motion_style = "glide"
    reduced_motion = (Path.home() / ".local/state/omarchy/toggles/hypr/no-animations.lua").is_file()
    m_fast, m_normal, m_slow, ease_std, ease_enter, ease_exit = MOTION_PRESETS[motion_style]
    if reduced_motion:
        m_fast = m_normal = m_slow = 0
    alert_key = raw.get("alert", "red").strip().lower()
    palette_map = {
        "red": red, "yellow": yellow, "orange": orange, "green": green,
        "cyan": cyan, "blue": blue, "magenta": magenta, "brown": brown,
        "accent": accent_raw, "foreground": fg,
    }
    alert_raw = palette_map.get(alert_key, red)

    # Derive guaranteed solid surfaces (>= 10/255 from all 4 glass shades)
    if is_light:
        surface_base = step_until(glass_base, "#ffffff", lambda c: glass_gap(c, glasses) >= 10)
        if glass_gap(surface_base, glasses) < 10:
            surface_base = step_until(glass_base, "#000000", lambda c: glass_gap(c, glasses) >= 10)
        surface_hover = step_until(blend(surface_base, accent_raw, 0.10), accent_raw, lambda c: glass_gap(c, glasses) >= 10)
        surface_selected = step_until(blend(surface_base, accent_raw, 0.18), accent_raw, lambda c: glass_gap(c, glasses) >= 10)
        surface_muted = step_until(blend(glass_deep, "#000000", 0.08), "#000000", lambda c: glass_gap(c, glasses) >= 10)
        surface_overlay = surface_base
    else:
        surface_base = step_until(glass_raised, fg, lambda c: glass_gap(c, glasses) >= 12)
        surface_hover = step_until(blend(surface_base, fg, 0.07), fg, lambda c: glass_gap(c, glasses) >= 14 and max_channel_diff(c, surface_base) >= 6)
        surface_selected = step_until(blend(surface_base, accent_raw, 0.22), accent_raw, lambda c: glass_gap(c, glasses) >= 12)
        surface_muted = step_until(blend(surface_base, fg, 0.05), fg, lambda c: glass_gap(c, glasses) >= 14)
        surface_overlay = surface_base

    all_planes = (*glasses, surface_base, surface_hover, surface_selected, surface_muted, surface_overlay)
    text_pole = "#000000" if is_light else "#ffffff"
    light_ink = "#ffffff" if glass_gap("#ffffff", glasses) >= 10 else step_until("#f5f5f5", "#000000", lambda c: glass_gap(c, glasses) >= 10)
    dark_ink = "#07090d" if glass_gap("#07090d", glasses) >= 10 else step_until("#10141a", "#ffffff", lambda c: glass_gap(c, glasses) >= 12)

    text_base = step_until(fg, text_pole, lambda c: all(contrast(c, p) >= 7.0 for p in (glass_base, surface_base)) and all(contrast(c, p) >= 4.5 for p in all_planes))
    text_muted = step_until(muted_raw, text_base, lambda c: all(contrast(c, p) >= 4.5 for p in all_planes))

    # Accent fill & onAccent (>= 4.5:1 and >= 10/255 off glass shades)
    def pick_on_accent(fill):
        cw, cb = contrast(light_ink, fill), contrast(dark_ink, fill)
        if cw >= 4.5 and (is_light or cw >= cb):
            return light_ink
        if cb >= 4.5:
            return dark_ink
        return None

    accent_fill = accent_raw
    text_on_accent = pick_on_accent(accent_fill)
    if text_on_accent is None:
        accent_fill = step_until(accent_raw, "#000000" if is_light else "#ffffff", lambda c: pick_on_accent(c) is not None)
        text_on_accent = pick_on_accent(accent_fill) or (light_ink if is_light else dark_ink)

    accent_soft = step_until(
        blend(surface_base, accent_raw, 0.16 if is_light else 0.20),
        accent_raw if is_light else fg,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(text_base, c) >= 4.5,
    )
    text_accent = step_until(
        accent_raw,
        text_base,
        lambda c: all(contrast(c, p) >= 4.5 for p in (*glasses, surface_base, accent_soft)),
    )
    focus = step_until(
        accent_raw,
        text_base,
        lambda c: contrast(c, glass_base) >= 3.0 and contrast(c, surface_base) >= 3.0 and glass_gap(c, glasses) >= 10,
    )
    alert_fg = step_until(
        alert_raw,
        text_base,
        lambda c: contrast(c, glass_sunken) >= 4.5 and contrast(c, glass_base) >= 4.5,
    )

    line_anchor = accent_raw if line_source == "accent" else text_base
    line_base = step_until(
        blend(surface_base, line_anchor, 0.18 if is_light else 0.22),
        text_base,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(c, surface_base) >= 1.45,
    )
    line_control = step_until(
        blend(surface_base, line_anchor, 0.36 if is_light else 0.42),
        text_base,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(c, glass_base) >= 3.0 and contrast(c, surface_base) >= 3.0,
    )

    def make_status(base_col):
        surf = step_until(
            blend(surface_base, base_col, 0.12 if is_light else 0.16),
            surface_base,
            lambda c: glass_gap(c, glasses) >= 10 and contrast(text_base, c) >= 4.5,
        )
        col = step_until(
            base_col,
            text_base,
            lambda c: all(contrast(c, p) >= 4.5 for p in (glass_base, surface_base, surf)),
        )
        return {"color": col, "surface": surf}

    status_error = make_status(red)
    status_warning = make_status(yellow)
    status_success = make_status(green)

    # The CPU gradient anchors on the accent so the top of the graph never
    # flashes an unrelated hue on load spikes. fit_btop holds every btop color
    # to its BTOP_FLOORS row.
    btop_meter_bg = blend(glass_deep, text_base, 0.14 if is_light else 0.18)
    btop_cpu_start = step_until(
        blend(accent_fill, text_muted, 0.42),
        text_base,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(c, glass_base) >= 3.0,
    )
    btop_cpu_mid = step_until(
        accent_fill,
        text_base,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(c, glass_base) >= 3.5,
    )
    btop_cpu_end = step_until(
        blend(accent_fill, text_base, 0.36 if not is_light else 0.42),
        text_base,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(c, glass_base) >= 4.5,
    )
    btop_grad = [
        surface_base,
        btop_meter_bg,
        blend(btop_meter_bg, text_muted, 0.35),
        blend(btop_meter_bg, text_muted, 0.70),
        text_muted,
        blend(text_muted, text_base, 0.35),
        blend(text_muted, text_base, 0.70),
        text_base,
    ]

    # Elevation tokens (strictly inset or zero-blur rings so glass never gets outer halos)
    if elevation == "bevel":
        hi = "#ffffff" if is_light else blend(surface_base, "#ffffff", 0.22)
        lo = line_base
        elev_raised = f"inset 0 1px 0 {hi}, inset 0 -1px 0 {lo}"
        elev_overlay = f"inset 0 1px 0 {hi}, 0 0 0 {line_width}px {line_control}"
    elif elevation == "glow":
        elev_raised = f"inset 0 0 0 {line_width}px {line_base}"
        elev_overlay = f"0 0 0 {line_width}px {focus}"
    elif elevation == "shadow":
        elev_raised = f"inset 0 1px 0 {surface_base}, 0 0 0 1px {line_base}"
        elev_overlay = f"0 0 0 {line_width}px {line_control}"
    else:
        elev_raised = f"inset 0 0 0 {line_width}px {line_base}"
        elev_overlay = f"0 0 0 {line_width}px {line_control}"

    control_radius = 9999 if control_shape == "pill" else min(radius, 10)
    ansi = [normalize_hex(raw.get(k), text_base if "foreground" in k else bg) for k in ANSI_KEYS]

    # Folder icon defaults (light: neutral silver-slate; dark: glowing accent)
    folder_stroke = line_control if is_light else accent_raw
    folder_fill = surface_muted if is_light else accent_raw
    folder_fill_top = 0.85 if is_light else 0.24
    folder_fill_bot = 0.42 if is_light else 0.04
    folder_glyph = text_base
    folder_glow = line_base if is_light else accent_raw
    folder_accent = focus if is_light else (orange if alert_key == "orange" else accent_raw)
    folder_inherits = "Yaru,Adwaita,hicolor" if is_light else "Yaru-dark,Yaru,hicolor"
    folder_outline = (
        "M6 15a5 5 0 0 1 5-5h11c2.5 0 3.5 1.2 5 3s2.5 3 5 3h21a5 5 0 0 1 5 5v26a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7z"
        if radius >= 8
        else "M6 9h18l5 5h29v34l-6 6H6z"
    )

    display_name = slug.replace("-", " ").title()
    hypr_active = raw.get("hyprland_active_border", f"rgba({accent_raw[1:]}ee)")
    hypr_inactive = raw.get("hyprland_inactive_border", f"rgba({line_control[1:]}aa)")
    selection = step_until(
        normalize_hex(raw.get("selection"), accent_soft),
        accent_soft,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(text_base, c) >= 4.5,
    )
    search_bg = step_until(
        blend(surface_base, yellow, 0.26 if is_light else 0.22),
        surface_base,
        lambda c: glass_gap(c, glasses) >= 10 and contrast(text_base, c) >= 4.5,
    )
    search_active_bg = status_warning["color"]
    search_active_fg = light_ink if contrast(light_ink, search_active_bg) >= 4.5 else dark_ink

    contract = {
        "contract": 1,
        "name": slug,
        "mode": mode,
        "glass": {
            "base": glass_base,
            "raised": glass_raised,
            "sunken": glass_sunken,
            "deep": glass_deep,
            "amount": glass_amount,
        },
        "surface": {
            "base": surface_base,
            "hover": surface_hover,
            "selected": surface_selected,
            "muted": surface_muted,
            "overlay": surface_overlay,
        },
        "text": {
            "base": text_base,
            "muted": text_muted,
            "accent": text_accent,
            "onAccent": text_on_accent,
        },
        "accent": {
            "fill": accent_fill,
            "soft": accent_soft,
        },
        "focus": focus,
        "line": {
            "base": line_base,
            "control": line_control,
            "width": line_width,
        },
        "status": {
            "error": status_error["color"],
            "errorSurface": status_error["surface"],
            "warning": status_warning["color"],
            "warningSurface": status_warning["surface"],
            "success": status_success["color"],
            "successSurface": status_success["surface"],
        },
        "ansi": ansi,
        "shape": {
            "radius": radius,
            "control": control_radius,
        },
        "elevation": {
            "style": elevation,
            "raised": elev_raised,
            "overlay": elev_overlay,
        },
        "label": {
            "font": label_font,
            "case": label_case,
            "tracking": label_tracking,
            "weight": label_weight,
        },
        "motion": {
            "style": motion_style,
            "reduced": reduced_motion,
            "fast": m_fast,
            "normal": m_normal,
            "slow": m_slow,
            "easeStandard": ease_std,
            "easeEnter": ease_enter,
            "easeExit": ease_exit,
        },
    }

    flat = {
        "name": slug,
        "display_name": display_name,
        "mode": mode,
        "color_scheme": mode,
        "glass_base": glass_base,
        "glass_raised": glass_raised,
        "glass_sunken": glass_sunken,
        "glass_deep": glass_deep,
        "glass_amount": f"{glass_amount:g}",
        "surface_base": surface_base,
        "surface_hover": surface_hover,
        "surface_selected": surface_selected,
        "surface_muted": surface_muted,
        "surface_overlay": surface_overlay,
        "text_base": text_base,
        "text_bright": bright_fg,
        "text_muted": text_muted,
        "text_accent": text_accent,
        "text_on_accent": text_on_accent,
        "ink_light": light_ink,
        "ink_dark": dark_ink,
        "accent_fill": accent_fill,
        "accent_soft": accent_soft,
        "accent_hover": step_until(blend(accent_fill, text_pole, 0.14), text_pole, lambda c: contrast(text_on_accent, c) >= 4.5),
        "focus": focus,
        "line_base": line_base,
        "line_control": line_control,
        "line_width": str(line_width),
        "status_error": status_error["color"],
        "status_error_surface": status_error["surface"],
        "status_warning": status_warning["color"],
        "status_warning_surface": status_warning["surface"],
        "status_success": status_success["color"],
        "status_success_surface": status_success["surface"],
        "alert": alert_fg,
        "selection": selection,
        "search_bg": search_bg,
        "search_active_bg": search_active_bg,
        "search_active_fg": search_active_fg,
        "radius": str(radius),
        "control_radius": str(control_radius),
        "card_radius": str(max(radius, 0)),
        "elev_style": elevation,
        "elev_raised": elev_raised,
        "elev_overlay": elev_overlay,
        "label_font": '"JetBrainsMono Nerd Font", monospace' if label_font == "mono" else '"Adwaita Sans", sans-serif',
        "label_case": "uppercase" if label_case == "upper" else "none",
        "label_tracking": f"{label_tracking:g}em",
        "label_weight": str(label_weight),
        "motion_style": motion_style,
        "motion_fast": f"{m_fast}ms",
        "motion_normal": f"{m_normal}ms",
        "motion_slow": f"{m_slow}ms",
        "ease_standard": ease_std,
        "ease_enter": ease_enter,
        "ease_exit": ease_exit,
        "dim_opacity": "76%" if is_light else "72%",
        "bar_bg": glass_sunken if is_light else glass_base,
        "hypr_active": hypr_active,
        "hypr_inactive": hypr_inactive,
        "scrim": "#12161c" if is_light else glass_deep,
        "scrim_alpha": "0.28" if is_light else "0.52",
        "shell_selected_alpha": "0.18" if is_light else "0.22",
        "btop_meter_bg": btop_meter_bg,
        "btop_cpu_start": btop_cpu_start,
        "btop_cpu_mid": btop_cpu_mid,
        "btop_cpu_end": btop_cpu_end,
        "btop_g0": btop_grad[0],
        "btop_g1": btop_grad[1],
        "btop_g2": btop_grad[2],
        "btop_g3": btop_grad[3],
        "btop_g4": btop_grad[4],
        "btop_g5": btop_grad[5],
        "btop_g6": btop_grad[6],
        "btop_g7": btop_grad[7],
        **{f"palette_{k}": v for k, v in palette_map.items()},
        "palette_muted": muted_raw,
        "folder_stroke": folder_stroke,
        "folder_fill": folder_fill,
        "folder_fill_top": f"{folder_fill_top:g}",
        "folder_fill_bot": f"{folder_fill_bot:g}",
        "folder_glyph": folder_glyph,
        "folder_glow": folder_glow,
        "folder_accent": folder_accent,
        "folder_inherits": folder_inherits,
        "folder_outline": folder_outline,
        "t3_icon_stroke": "1.9" if is_light else "1.75",
    }
    return contract, flat


def render_template(name, flat):
    text = (TEMPLATES / name).read_text()
    return re.sub(r"\{\{\s*([a-zA-Z0-9_]+)\s*\}\}", lambda m: flat[m.group(1)], text)


def deep_merge_json(base, override):
    out = copy.deepcopy(base)
    for k, v in override.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = deep_merge_json(out[k], v)
        else:
            out[k] = v
    return out


def merge_toml_text(base_text, override_text):
    # Minimal flat/section TOML override merge: overrides keys inside matching [section]
    def parse_sections(src):
        sections = {"": []}
        cur = ""
        for line in src.splitlines():
            sm = re.match(r"^\s*\[([^\]]+)\]\s*$", line)
            if sm:
                cur = sm.group(1).strip()
                sections.setdefault(cur, [])
            else:
                sections[cur].append(line)
        return sections

    over = parse_sections(override_text)
    kv_over = {}
    for sec, lines in over.items():
        for line in lines:
            km = re.match(r"^\s*([a-zA-Z0-9_-]+)\s*=", line)
            if km:
                kv_over[(sec, km.group(1))] = line

    out = []
    cur = ""
    seen = set()
    for line in base_text.splitlines():
        sm = re.match(r"^\s*\[([^\]]+)\]\s*$", line)
        if sm:
            cur = sm.group(1).strip()
            out.append(line)
            continue
        km = re.match(r"^\s*([a-zA-Z0-9_-]+)\s*=", line)
        if km and (cur, km.group(1)) in kv_over:
            out.append(kv_over[(cur, km.group(1))])
            seen.add((cur, km.group(1)))
        else:
            out.append(line)
    for (sec, key), line in kv_over.items():
        if (sec, key) not in seen:
            if sec:
                out.append(f"\n[{sec}]")
            out.append(line)
    return "\n".join(out) + "\n"


def merge_btop_text(base_text, override_text):
    over = dict(BTOP_LINE.findall(override_text))
    unknown = over.keys() - dict(BTOP_LINE.findall(base_text)).keys()
    if unknown:
        raise SystemExit(f"overrides/btop.theme: unknown keys {sorted(unknown)}")
    return BTOP_LINE.sub(lambda m: f'theme[{m.group(1)}]="{over.get(m.group(1), m.group(2))}"', base_text)


def fit_btop(text, flat):
    glasses = tuple(flat[f"glass_{k}"] for k in ("base", "raised", "sunken", "deep"))
    colors = {k: v.lower() for k, v in BTOP_LINE.findall(text)}
    colors["main_bg"] = flat["glass_base"]
    for key, floor in BTOP_FLOORS.items():
        ground = colors["selected_bg"] if key == "selected_fg" else colors["main_bg"]
        inks = (flat["ink_light"], flat["ink_dark"])
        toward = max(inks, key=lambda ink: contrast(ink, ground)) if key == "selected_fg" else flat["text_base"]
        colors[key] = step_until(
            colors[key], toward, lambda c: glass_gap(c, glasses) >= 10 and contrast(c, ground) >= floor,
        )
    return BTOP_LINE.sub(lambda m: f'theme[{m.group(1)}]="{colors[m.group(1)]}"', text)


def generate_files(theme_dir, contract_only=False):
    theme_dir = Path(theme_dir).resolve()
    slug = theme_dir.name
    name_file = theme_dir.parent / "theme.name"
    if slug == "theme" and name_file.is_file():
        slug = name_file.read_text().strip() or slug
    raw = parse_colors_toml(theme_dir / "colors.toml")
    contract, flat = resolve_material(raw, slug)
    files = {
        "theme.json": json.dumps(contract, indent=2) + "\n",
        "theme.css": render_template("theme.css.tpl", flat),
    }
    if contract_only:
        return contract, files

    targets = (
        ("t3code.json", "t3code.json.tpl"),
        ("t3code.css", "t3code.css.tpl"),
        ("btop.theme", "btop.theme.tpl"),
        ("shell.bar.toml", "shell.bar.toml.tpl"),
        ("shell.toml", "shell.toml.tpl"),
        ("gtk.css", "gtk.css.tpl"),
        ("folders.json", "folders.json.tpl"),
    )
    overrides = theme_dir / "overrides"
    for out_name, tpl_name in targets:
        content = render_template(tpl_name, flat)
        ov = overrides / out_name
        if ov.is_file():
            ov_text = ov.read_text()
            if out_name.endswith(".json"):
                merged = deep_merge_json(json.loads(content), json.loads(ov_text))
                content = json.dumps(merged, indent=2) + "\n"
            elif out_name.endswith(".css"):
                content = content.rstrip() + "\n\n/* Theme override */\n" + ov_text.lstrip()
            elif out_name.endswith(".toml"):
                content = merge_toml_text(content, ov_text)
            elif out_name == "btop.theme":
                content = merge_btop_text(content, ov_text)
        if out_name == "btop.theme":
            content = fit_btop(content, flat)
        files[out_name] = content
    return contract, files


def check_css_against_contract(css_text, contract, label, allow_window_bg_props=False):
    problems = []
    glasses = tuple(contract["glass"][k] for k in ("base", "raised", "sunken", "deep"))
    clean = re.sub(r"/\*.*?\*/", "", css_text, flags=re.S)
    for lineno, line in enumerate(clean.splitlines(), 1):
        prop = line.split(":", 1)[0].strip() if ":" in line else ""
        if allow_window_bg_props and prop in GTK_WINDOW_BGS:
            continue
        if "backdrop-filter" in line and "none" not in line:
            problems.append(f"{label}:{lineno}: backdrop-filter over compositor glass is forbidden")
        if prop == "box-shadow" and "none" not in line:
            # Flag blurred outer box-shadows (non-inset with 3rd length > 0)
            for part in line.split(":", 1)[1].split(","):
                p = part.strip()
                if p.startswith("inset"):
                    continue
                nums = re.findall(r"(-?\d+(?:\.\d+)?)px", p)
                if len(nums) >= 3 and float(nums[2]) > 0:
                    problems.append(f"{label}:{lineno}: blurred outer box-shadow over glass ({p})")
        if prop.startswith("--omarchy-glass"):
            continue
        for m in HEX_RE.finditer(line):
            h = m.group(0).lower()
            if glass_gap(h, glasses) < 10 and prop not in ("background", "--background") and "glass" not in line:
                # For gtk.css / t3code.css solid properties, check exact glass collision (< 10/255)
                if prop in ("color", "border-color", "outline-color"):
                    continue
                problems.append(f"{label}:{lineno}: {h} is {glass_gap(h, glasses)}/255 from a glass shade")
        for m in RGBA_RE.finditer(line):
            r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
            a = float(m.group(4)) if m.group(4) is not None else 1.0
            fg_hex = rgb_to_hex((r, g, b))
            if a >= 0.99:
                if glass_gap(fg_hex, glasses) < 10:
                    problems.append(f"{label}:{lineno}: {m.group(0)} is within 10/255 of a glass shade")
            elif prop in ("background", "background-color"):
                # Composite translucent fills over glass.base and glass.sunken
                for gname in ("base", "sunken"):
                    comp = blend(contract["glass"][gname], fg_hex, a)
                    if glass_gap(comp, glasses) <= 3:
                        problems.append(f"{label}:{lineno}: {m.group(0)} over glass.{gname} composites to {comp} (within 3/255 of glass)")
    return problems


def verify_theme(theme_dir):
    theme_dir = Path(theme_dir).resolve()
    contract, files = generate_files(theme_dir)
    problems = []
    glasses = tuple(contract["glass"][k] for k in ("base", "raised", "sunken", "deep"))
    surfaces = tuple(contract["surface"][k] for k in ("base", "hover", "selected", "muted", "overlay"))
    planes = (*glasses, *surfaces)

    # Guarantee 1: Glass gap >= 10/255
    for k, v in contract["surface"].items():
        if glass_gap(v, glasses) < 10:
            problems.append(f"{theme_dir.name}: surface.{k} ({v}) gap {glass_gap(v, glasses)} < 10")
    for k in ("base", "control"):
        v = contract["line"][k]
        if glass_gap(v, glasses) < 10:
            problems.append(f"{theme_dir.name}: line.{k} ({v}) gap {glass_gap(v, glasses)} < 10")
    for k in ("soft",):
        v = contract["accent"][k]
        if glass_gap(v, glasses) < 10:
            problems.append(f"{theme_dir.name}: accent.{k} ({v}) gap {glass_gap(v, glasses)} < 10")
    for k, v in contract["status"].items():
        if glass_gap(v, glasses) < 10:
            problems.append(f"{theme_dir.name}: status.{k} ({v}) gap {glass_gap(v, glasses)} < 10")

    # Guarantee 2: Text >= 4.5:1 on every glass & surface
    for tk in ("base", "muted"):
        tv = contract["text"][tk]
        for p in planes:
            if contrast(tv, p) < 4.5:
                problems.append(f"{theme_dir.name}: text.{tk} ({tv}) on {p} = {contrast(tv, p):.2f} < 4.5")
    for p in (*glasses, contract["surface"]["base"], contract["accent"]["soft"]):
        if contrast(contract["text"]["accent"], p) < 4.5:
            problems.append(f"{theme_dir.name}: text.accent on {p} = {contrast(contract['text']['accent'], p):.2f} < 4.5")
    if contrast(contract["text"]["onAccent"], contract["accent"]["fill"]) < 4.5:
        problems.append(f"{theme_dir.name}: text.onAccent on accent.fill = {contrast(contract['text']['onAccent'], contract['accent']['fill']):.2f} < 4.5")

    # Guarantee 3: Controls >= 3:1
    for ck, cv in (("line.control", contract["line"]["control"]), ("focus", contract["focus"])):
        for p in (contract["glass"]["base"], contract["surface"]["base"]):
            if contrast(cv, p) < 3.0:
                problems.append(f"{theme_dir.name}: {ck} ({cv}) on {p} = {contrast(cv, p):.2f} < 3.0")

    # Check emitted t3code.json
    t3 = json.loads(files["t3code.json"])
    cols = t3["colors"]
    for k in ("surface", "surfaceRaised", "surfaceOverlay", "toolbarControl", "toolbarControlHover",
              "secondary", "muted", "codeBackground", "sidebarControlSurface", "sidebarRowHover",
              "sidebarRowActive", "sidebarRowSelected", "messageSurface", "accentSurface",
              "errorSurface", "warningSurface", "updateSurface"):
        if glass_gap(cols[k], glasses) < 10:
            problems.append(f"{theme_dir.name}/t3code.json: {k} ({cols[k]}) gap {glass_gap(cols[k], glasses)} < 10")
    for fg, bg in (
        ("text", "canvas"), ("text", "surface"), ("textMuted", "canvas"), ("textMuted", "surface"),
        ("toolbarForeground", "toolbar"), ("toolbarControlForeground", "toolbarControl"),
        ("secondaryForeground", "secondary"), ("mutedForeground", "muted"),
        ("placeholder", "surface"), ("accentForeground", "accent"),
        ("errorForeground", "errorSurface"), ("warningForeground", "warningSurface"),
        ("updateForeground", "updateSurface"), ("accentSurfaceForeground", "accentSurface"),
        ("messageForeground", "messageSurface"), ("messageActionForeground", "messageAction"),
        ("codeForeground", "codeBackground"), ("searchMatchForeground", "searchMatchBackground"),
        ("searchMatchActiveForeground", "searchMatchActiveBackground"),
        ("sidebarForeground", "sidebar"), ("sidebarMutedForeground", "sidebar"),
        ("terminalForeground", "terminalBackground"),
    ):
        if contrast(cols[fg], cols[bg]) < 4.5:
            problems.append(f"{theme_dir.name}/t3code.json: {fg}/{bg} = {contrast(cols[fg], cols[bg]):.2f} < 4.5")

    # Check emitted btop.theme
    btop = dict(BTOP_LINE.findall(files["btop.theme"]))
    if btop.get("main_bg") != contract["glass"]["base"]:
        problems.append(f"{theme_dir.name}/btop.theme: main_bg {btop.get('main_bg')} is not glass.base")
    for bk, floor in BTOP_FLOORS.items():
        ground = "selected_bg" if bk == "selected_fg" else "main_bg"
        if bk not in btop:
            problems.append(f"{theme_dir.name}/btop.theme: missing {bk}")
            continue
        if glass_gap(btop[bk], glasses) < 10:
            problems.append(f"{theme_dir.name}/btop.theme: {bk} ({btop[bk]}) gap {glass_gap(btop[bk], glasses)} < 10")
        if contrast(btop[bk], btop[ground]) < floor:
            problems.append(f"{theme_dir.name}/btop.theme: {bk}/{ground} = {contrast(btop[bk], btop[ground]):.2f} < {floor}")
    # CPU graph gradient must stay hue-coherent (never jump > 45 deg between stops)
    def _hsv(h):
        r, g, b = hex_to_rgb(h)
        return colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    for a_key, b_key in (("cpu_start", "cpu_mid"), ("cpu_mid", "cpu_end")):
        ha, sa, _ = _hsv(btop[a_key])
        hb, sb, _ = _hsv(btop[b_key])
        if sa > 0.15 and sb > 0.15:
            dh = min(abs(ha - hb), 1.0 - abs(ha - hb)) * 360.0
            if dh > 45.0:
                problems.append(f"{theme_dir.name}/btop.theme: {a_key}->{b_key} hue jump {dh:.1f}deg > 45deg")

    # Check emitted gtk.css and t3code.css
    problems.extend(check_css_against_contract(files["gtk.css"], contract, f"{theme_dir.name}/gtk.css", allow_window_bg_props=True))
    problems.extend(check_css_against_contract(files["t3code.css"], contract, f"{theme_dir.name}/t3code.css", allow_window_bg_props=False))
    return problems


def write_atomic(path, content):
    fd, tmp_name = tempfile.mkstemp(prefix=f".{path.name}.", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(content)
        os.chmod(tmp_name, 0o644)
        os.replace(tmp_name, path)
    except BaseException:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def main():
    ap = argparse.ArgumentParser(description="Build and verify Omarchy Live Themes from colors.toml.")
    ap.add_argument("themes", nargs="*", help="Theme directories containing colors.toml")
    ap.add_argument("--contract", action="store_true", help="Emit only theme.json and theme.css")
    ap.add_argument("--check", action="store_true", help="Verify contract guarantees without writing")
    ap.add_argument("--app", help="With --check and --theme, audit a third-party app CSS file")
    ap.add_argument("--theme", help="Theme directory for --app check")
    args = ap.parse_args()

    if args.app:
        if not args.theme:
            ap.error("--app requires --theme <theme-dir>")
        raw = parse_colors_toml(Path(args.theme) / "colors.toml")
        contract, _ = resolve_material(raw, Path(args.theme).resolve().name)
        problems = check_css_against_contract(Path(args.app).read_text(), contract, args.app)
        for p in problems:
            print(p, file=sys.stderr)
        sys.exit(1 if problems else 0)

    if not args.themes:
        ap.error("Provide one or more theme directories")

    failed = False
    for t in args.themes:
        tdir = Path(t)
        if not (tdir / "colors.toml").is_file():
            print(f"{t}: missing colors.toml", file=sys.stderr)
            failed = True
            continue
        if args.check:
            problems = verify_theme(tdir)
            if problems:
                failed = True
                for p in problems:
                    print(p, file=sys.stderr)
            else:
                print(f"{tdir.name}: OK")
        else:
            _, files = generate_files(tdir, contract_only=args.contract)
            for name, content in files.items():
                write_atomic(tdir / name, content)
            print(f"{tdir.name}: wrote {', '.join(files)}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
