# Omarchy Qt Quick Theme Adapter

This adapter connects Qt Quick apps to the Omarchy Theme Material Protocol v1.
It works as a drop-in replacement for `src/theme.h` and `src/theme.cpp` in Folio, Omacut, Plain, Hype, Omawrite, and Omacalc.

## What This Adapter Does

`Theme` reads `~/.local/state/omarchy/current/theme/theme.json` first.
If `theme.json` does not exist, `Theme` reads `colors.toml` instead.
If neither file exists, `Theme` uses Omarchy's dark fallback palette (`#0e0e10` background and `#FFD60A` accent).

`Theme` watches `theme.generation`, `theme.json`, `colors.toml`, and `~/.local/state/omarchy/toggles/hypr/` with `QFileSystemWatcher`.
When Omarchy switches themes or updates a toggle, `Theme` reloads and emits `changed()`.

The adapter honors two Hyprland user toggles:

- `no-animations.lua`: sets `reducedMotion` to `true` and zeroes `motionFastMs`, `motionNormalMs`, and `motionSlowMs`.
- `corners-sharp.lua` and `corners-rounded.lua`: override `radius` to `0` or `10`.

## Integration Steps

1. Copy `src/theme.h` and `src/theme.cpp` into your app's `src/` directory, or link the `omarchy-theme-qt` CMake target.
2. Expose a `Theme` instance to QML in `src/main.cpp`:

```cpp
#include "theme.h"

Theme theme;
QQmlApplicationEngine engine;
engine.rootContext()->setContextProperty("theme", &theme);
```

3. Bind window, surface, shape, and motion properties in `src/Main.qml`:

```qml
import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material

ApplicationWindow {
    color: theme.background
    Material.theme: theme.light ? Material.Light : Material.Dark
    Material.accent: theme.accent
    Material.background: theme.background
    Material.foreground: theme.foreground

    Rectangle {
        color: theme.surfaceBase
        border.color: theme.lineControl
        border.width: theme.lineWidth
        radius: theme.radius

        Behavior on color {
            enabled: !theme.reducedMotion
            ColorAnimation { duration: theme.motionFastMs }
        }
    }
}
```

## QML Properties

| Property | Type | Source |
| --- | --- | --- |
| `light` | `bool` | `mode == "light"` |
| `background`, `foreground` | `color` | `glass.base`, `text.base` |
| `accent`, `accentForeground` | `color` | `accent.fill`, `text.onAccent` |
| `colors` | `variant` | Full palette map for stock Omarchy apps |
| `glassRaised`, `glassSunken`, `glassDeep` | `color` | `glass.{raised,sunken,deep}` |
| `glassAmount` | `real` | `glass.amount` |
| `surfaceBase`, `surfaceHover`, `surfaceSelected`, `surfaceMuted`, `surfaceOverlay` | `color` | `surface.*` |
| `textMuted`, `textAccent`, `accentSoft` | `color` | `text.{muted,accent}`, `accent.soft` |
| `lineBase`, `lineControl`, `lineWidth` | `color`, `int` | `line.{base,control,width}` |
| `focus` | `color` | `focus` |
| `statusError`, `statusWarning`, `statusSuccess` | `color` | `status.{error,warning,success}` |
| `statusErrorSurface`, `statusWarningSurface`, `statusSuccessSurface` | `color` | `status.*Surface` |
| `radius`, `controlRadius`, `controlShape` | `int`, `string` | `shape.{radius,control}` and corner toggles |
| `elevation` | `string` | `elevation.style` (`flat`, `bevel`, `shadow`, `glow`) |
| `labelCase`, `labelFont`, `labelTracking`, `labelWeight` | `string`, `real`, `int` | `label.*` |
| `motionStyle` | `string` | `motion.style` (`glide`, `snap`, `spring`, `step`) |
| `motionFastMs`, `motionNormalMs`, `motionSlowMs` | `int` | `motion.{fast,normal,slow}` (`0` when reduced) |
| `reducedMotion` | `bool` | `motion.reduced` or `no-animations.lua` |

## Testing

Pass a temporary state root to `Theme(stateDir)` or set `OMARCHY_STATE_DIR` to keep tests hermetic.

Run the adapter test suite offscreen:

```bash
cmake -S adapters/qt -B /tmp/omarchy-qt-adapter-build
cmake --build /tmp/omarchy-qt-adapter-build
QT_QPA_PLATFORM=offscreen ctest --test-dir /tmp/omarchy-qt-adapter-build --output-on-failure
```
