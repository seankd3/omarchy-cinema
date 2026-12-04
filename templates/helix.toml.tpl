# {{ display_name }} for Helix ({{ mode }}): generated from colors.toml by
# tools/theme-build.py. The editor background stays unset so the terminal's
# glass (glass_base) shows through; every fill is a solid surface >= 10/255 off
# every glass shade, and every ink keeps 4.5:1 on the plane it sits on.

"keyword" = "magenta"
"keyword.control" = { fg = "magenta", modifiers = ["italic"] }
"function" = "blue"
"function.builtin" = "blue"
"function.macro" = "magenta"
"type" = "yellow"
"type.builtin" = "yellow"
"type.enum.variant" = "cyan"
"constructor" = "blue"
"constant" = "orange"
"constant.builtin" = "orange"
"constant.numeric" = "orange"
"constant.character" = "cyan"
"constant.character.escape" = "magenta"
"string" = "green"
"string.regexp" = "cyan"
"string.special" = "blue"
"comment" = { fg = "muted", modifiers = ["italic"] }
"variable" = "text"
"variable.parameter" = { fg = "cyan", modifiers = ["italic"] }
"variable.builtin" = "red"
"variable.other.member" = "cyan"
"label" = "blue"
"punctuation" = "muted"
"punctuation.special" = "cyan"
"operator" = "cyan"
"tag" = "red"
"namespace" = { fg = "yellow", modifiers = ["italic"] }
"special" = "magenta"
"attribute" = "yellow"

"markup.heading.1" = { fg = "red", modifiers = ["bold"] }
"markup.heading.2" = { fg = "orange", modifiers = ["bold"] }
"markup.heading.3" = { fg = "yellow", modifiers = ["bold"] }
"markup.heading.4" = "green"
"markup.heading.5" = "blue"
"markup.heading.6" = "magenta"
"markup.list" = "cyan"
"markup.list.unchecked" = "muted"
"markup.list.checked" = "green"
"markup.bold" = { modifiers = ["bold"] }
"markup.italic" = { modifiers = ["italic"] }
"markup.strikethrough" = { modifiers = ["crossed_out"] }
"markup.link.url" = { fg = "accent", modifiers = ["underlined"] }
"markup.link.text" = "magenta"
"markup.link.label" = "blue"
"markup.raw" = "green"
"markup.quote" = { fg = "muted", modifiers = ["italic"] }

"diff.plus" = "success"
"diff.minus" = "error"
"diff.delta" = "warning"

"ui.background" = { }
"ui.text" = "text"
"ui.text.focus" = { fg = "text", bg = "hover", modifiers = ["bold"] }
"ui.text.inactive" = "muted"
"ui.text.directory" = "accent"
"ui.linenr" = "muted"
"ui.linenr.selected" = { fg = "text", modifiers = ["bold"] }
"ui.cursorline.primary" = { bg = "surface" }
"ui.highlight" = { bg = "selected" }
"ui.selection" = { bg = "selection" }
"ui.selection.primary" = { bg = "selection" }
"ui.cursor" = { fg = "base", bg = "text" }
"ui.cursor.primary" = { fg = "base", bg = "text" }
"ui.cursor.primary.insert" = { fg = "on_accent", bg = "accent_fill" }
"ui.cursor.primary.select" = { fg = "base", bg = "text" }
"ui.cursor.match" = { fg = "accent", modifiers = ["bold", "underlined"] }

"ui.statusline" = { fg = "text", bg = "surface" }
"ui.statusline.inactive" = { fg = "muted", bg = "surface" }
"ui.statusline.normal" = { fg = "on_accent", bg = "accent_fill", modifiers = ["bold"] }
"ui.statusline.insert" = { fg = "text", bg = "success_surface", modifiers = ["bold"] }
"ui.statusline.select" = { fg = "text", bg = "warning_surface", modifiers = ["bold"] }
"ui.bufferline" = { fg = "muted", bg = "surface" }
"ui.bufferline.active" = { fg = "text", bg = "selected", modifiers = ["bold"] }
"ui.bufferline.background" = { bg = "surface" }

"ui.popup" = { fg = "text", bg = "overlay" }
"ui.popup.info" = { fg = "text", bg = "overlay" }
"ui.help" = { fg = "text", bg = "overlay" }
"ui.menu" = { fg = "text", bg = "overlay" }
"ui.menu.selected" = { fg = "text", bg = "selected", modifiers = ["bold"] }
"ui.menu.scroll" = { fg = "line_control", bg = "overlay" }
"ui.picker.header" = { fg = "accent", modifiers = ["bold"] }
"ui.window" = "line_control"

"ui.virtual" = "muted"
"ui.virtual.ruler" = { bg = "surface" }
"ui.virtual.indent-guide" = "line_control"
"ui.virtual.whitespace" = "line_control"
"ui.virtual.inlay-hint" = "muted"
"ui.virtual.jump-label" = { fg = "error", modifiers = ["bold"] }

"diagnostic.error" = { underline = { color = "error", style = "curl" } }
"diagnostic.warning" = { underline = { color = "warning", style = "curl" } }
"diagnostic.info" = { underline = { color = "blue", style = "curl" } }
"diagnostic.hint" = { underline = { color = "cyan", style = "curl" } }
"diagnostic.unnecessary" = { modifiers = ["dim"] }
"diagnostic.deprecated" = { modifiers = ["crossed_out"] }

error = "error"
warning = "warning"
info = "blue"
hint = "cyan"

[palette]
base = "{{ glass_base }}"
surface = "{{ surface_base }}"
hover = "{{ surface_hover }}"
selected = "{{ surface_selected }}"
overlay = "{{ surface_overlay }}"
selection = "{{ selection }}"
text = "{{ text_base }}"
muted = "{{ text_muted }}"
accent = "{{ text_accent }}"
accent_fill = "{{ accent_fill }}"
on_accent = "{{ text_on_accent }}"
line_control = "{{ line_control }}"
error = "{{ status_error }}"
warning = "{{ status_warning }}"
success = "{{ status_success }}"
success_surface = "{{ status_success_surface }}"
warning_surface = "{{ status_warning_surface }}"
red = "{{ syntax_red }}"
orange = "{{ syntax_orange }}"
yellow = "{{ syntax_yellow }}"
green = "{{ syntax_green }}"
cyan = "{{ syntax_cyan }}"
blue = "{{ syntax_blue }}"
magenta = "{{ syntax_magenta }}"
