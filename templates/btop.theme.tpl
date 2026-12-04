# {{ display_name }} for btop ({{ mode }}): generated from colors.toml and
# overrides/btop.theme by tools/theme-build.py, mapped like Omarchy's own
# btop.theme.tpl. main_bg is the glass; every other color sits >= 10/255 off
# all four glass shades, text >= 4.5:1, boxes and graphs >= 3:1, dividers
# >= 2.5:1.

theme[main_bg]="{{ glass_base }}"
theme[main_fg]="{{ text_base }}"
theme[title]="{{ text_base }}"
theme[hi_fg]="{{ text_accent }}"
theme[selected_bg]="{{ accent_fill }}"
theme[selected_fg]="{{ text_on_accent }}"
theme[inactive_fg]="{{ text_muted }}"
theme[graph_text]="{{ text_base }}"
theme[meter_bg]="{{ btop_meter_bg }}"
theme[proc_misc]="{{ text_accent }}"

theme[cpu_box]="{{ palette_magenta }}"
theme[mem_box]="{{ palette_green }}"
theme[net_box]="{{ palette_red }}"
theme[proc_box]="{{ palette_accent }}"
theme[div_line]="{{ palette_muted }}"

theme[temp_start]="{{ palette_green }}"
theme[temp_mid]="{{ palette_yellow }}"
theme[temp_end]="{{ palette_red }}"

theme[cpu_start]="{{ btop_cpu_start }}"
theme[cpu_mid]="{{ btop_cpu_mid }}"
theme[cpu_end]="{{ btop_cpu_end }}"

theme[free_start]="{{ palette_magenta }}"
theme[free_mid]="{{ palette_blue }}"
theme[free_end]="{{ palette_cyan }}"

theme[cached_start]="{{ palette_blue }}"
theme[cached_mid]="{{ palette_cyan }}"
theme[cached_end]="{{ palette_magenta }}"

theme[available_start]="{{ palette_yellow }}"
theme[available_mid]="{{ palette_red }}"
theme[available_end]="{{ palette_red }}"

theme[used_start]="{{ palette_green }}"
theme[used_mid]="{{ palette_cyan }}"
theme[used_end]="{{ palette_blue }}"

theme[download_start]="{{ palette_yellow }}"
theme[download_mid]="{{ palette_red }}"
theme[download_end]="{{ palette_red }}"

theme[upload_start]="{{ palette_green }}"
theme[upload_mid]="{{ palette_cyan }}"
theme[upload_end]="{{ palette_blue }}"

theme[process_start]="{{ palette_cyan }}"
theme[process_mid]="{{ palette_blue }}"
theme[process_end]="{{ palette_magenta }}"

theme[gradient_color_0]="{{ btop_g0 }}"
theme[gradient_color_1]="{{ btop_g1 }}"
theme[gradient_color_2]="{{ btop_g2 }}"
theme[gradient_color_3]="{{ btop_g3 }}"
theme[gradient_color_4]="{{ btop_g4 }}"
theme[gradient_color_5]="{{ btop_g5 }}"
theme[gradient_color_6]="{{ btop_g6 }}"
theme[gradient_color_7]="{{ btop_g7 }}"
