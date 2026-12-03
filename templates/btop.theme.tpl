# {{ display_name }} for btop ({{ mode }}): generated from colors.toml by
# tools/theme-build.py. All text >= 4.5:1; all meters and gradients >= 10/255
# off all four glass shades.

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

theme[cpu_box]="{{ line_control }}"
theme[mem_box]="{{ line_control }}"
theme[net_box]="{{ line_control }}"
theme[proc_box]="{{ line_control }}"
theme[div_line]="{{ line_base }}"

theme[temp_start]="{{ status_success }}"
theme[temp_mid]="{{ status_warning }}"
theme[temp_end]="{{ status_error }}"

theme[cpu_start]="{{ btop_cpu_start }}"
theme[cpu_mid]="{{ btop_cpu_mid }}"
theme[cpu_end]="{{ btop_cpu_end }}"

theme[free_start]="{{ btop_free_start }}"
theme[free_mid]="{{ btop_free_mid }}"
theme[free_end]="{{ btop_free_end }}"

theme[cached_start]="{{ btop_cpu_start }}"
theme[cached_mid]="{{ btop_cpu_mid }}"
theme[cached_end]="{{ btop_cpu_end }}"

theme[available_start]="{{ status_success }}"
theme[available_mid]="{{ btop_cpu_start }}"
theme[available_end]="{{ btop_cpu_mid }}"

theme[used_start]="{{ btop_cpu_start }}"
theme[used_mid]="{{ btop_cpu_mid }}"
theme[used_end]="{{ btop_cpu_end }}"

theme[download_start]="{{ btop_cpu_start }}"
theme[download_mid]="{{ btop_cpu_mid }}"
theme[download_end]="{{ btop_cpu_end }}"

theme[upload_start]="{{ btop_net_up_start }}"
theme[upload_mid]="{{ btop_net_up_end }}"
theme[upload_end]="{{ btop_cpu_mid }}"

theme[process_start]="{{ btop_cpu_start }}"
theme[process_mid]="{{ btop_cpu_mid }}"
theme[process_end]="{{ btop_cpu_end }}"

theme[gradient_color_0]="{{ btop_g0 }}"
theme[gradient_color_1]="{{ btop_g1 }}"
theme[gradient_color_2]="{{ btop_g2 }}"
theme[gradient_color_3]="{{ btop_g3 }}"
theme[gradient_color_4]="{{ btop_g4 }}"
theme[gradient_color_5]="{{ btop_g5 }}"
theme[gradient_color_6]="{{ btop_g6 }}"
theme[gradient_color_7]="{{ btop_g7 }}"
