:root, .dark {
  --font-mono: monospace, monospace;
  --radius: var(--omarchy-radius);
  --message-surface: {{ darker_background }} !important;
  --sidebar-row-active: {{ darker_background }} !important;
  --sidebar-row-selected: {{ darker_background }} !important;
}

[data-slot="composer-host"],
[data-slot="menu-popup"],
[data-slot="popover-popup"],
[data-slot="dialog-popup"],
[data-slot="tooltip-popup"],
[data-slot="button"],
[data-slot="input"],
[data-slot="select-trigger"],
[data-thread-item],
[data-thread-details-card],
[data-user-message-bubble],
.chat-markdown-codeblock {
  border-radius: var(--omarchy-radius) !important;
}

[data-slot="menu-popup"],
[data-slot="popover-popup"],
[data-slot="dialog-popup"] {
  background: {{ background }} !important;
  border: 2px solid {{ foreground }} !important;
  box-shadow: none !important;
}
[data-slot="tooltip-popup"] {
  background: {{ mix background foreground 4% }} !important;
  color: {{ foreground }} !important;
  border: 1px solid {{ mix background foreground 40% }} !important;
  box-shadow: none !important;
}

[data-slot="input"],
[data-slot="select-trigger"] {
  border-color: {{ mix background foreground 40% }} !important;
  box-shadow: none !important;
}
[data-slot="input"]:focus-within,
[data-slot="select-trigger"]:focus-visible {
  border-color: {{ accent }} !important;
}

[data-slot="composer-host"] {
  --chat-composer-glass-surface: {{ dark_background }};
  background: {{ dark_background }} !important;
  border: 1px solid {{ mix background foreground 40% }} !important;
  box-shadow: none !important;
}
[data-slot="composer-host"]:focus-within {
  border-color: {{ accent }} !important;
  box-shadow: inset 0 0 0 1px {{ accent }} !important;
}

[data-slot="toggle-group"][data-variant="segmented"] {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  padding: 0 !important;
  gap: 6px !important;
}
[data-slot="toggle-group"][data-variant="segmented"] [data-slot="separator"] {
  display: none !important;
}
[data-slot="toggle-group"][data-variant="segmented"] [data-slot="toggle"] {
  background: {{ mix background foreground 4% }} !important;
  color: {{ foreground }} !important;
  border: 1px solid {{ mix background foreground 40% }} !important;
  border-radius: var(--omarchy-radius) !important;
  box-shadow: none !important;
}
[data-slot="toggle-group"][data-variant="segmented"] [data-slot="toggle"]::before {
  box-shadow: none !important;
}
[data-slot="toggle-group"][data-variant="segmented"] [data-slot="toggle"]:hover:not([data-pressed]) {
  background: {{ mix background foreground 8% }} !important;
  border-color: {{ mix background foreground 25% }} !important;
}
[data-slot="toggle-group"][data-variant="segmented"] [data-slot="toggle"][data-pressed] {
  background: {{ mix background foreground 18% }} !important;
  border-color: {{ mix background foreground 18% }} !important;
  font-weight: 700;
}

[data-user-message-bubble] {
  background: {{ darker_background }} !important;
  border: 1px solid {{ mix background accent 30% }} !important;
}
.bg-sidebar-row-active,
.bg-sidebar-row-selected {
  background: {{ darker_background }} !important;
  box-shadow: inset 2px 0 0 {{ accent }} !important;
}

span.size-6.rounded-full.bg-muted.ring-background {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
}
[data-subagent-group] span[class*="-space-x-"] {
  gap: 2px;
}
[data-subagent-group] span[class*="-space-x-"] > * {
  margin-inline: 0 !important;
}

.chat-markdown-codeblock,
[data-thread-details-card] {
  border: 1px solid {{ mix background foreground 12% }} !important;
  box-shadow: none !important;
}

::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: {{ muted }}; border-radius: var(--omarchy-radius); }
::-webkit-scrollbar-thumb:hover { background: {{ dark_foreground }}; }
[data-slot="scroll-area-thumb"] { background: {{ muted }} !important; }

::selection { background: {{ selection }}; color: {{ bright_foreground }}; }
