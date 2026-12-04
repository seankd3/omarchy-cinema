// Omarchy Theme Material Protocol v1 adapter for Qt Quick.
// Watching and colors.toml fallback follow Omarchy's app template (MIT, David Heinemeier Hansson).

#include "theme.h"

#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <algorithm>
#include <cmath>
#include <tuple>

namespace {

struct MotionPreset {
    const char *name;
    int fastMs;
    int normalMs;
    int slowMs;
};

constexpr MotionPreset kMotionPresets[] = {
    {"glide", 120, 200, 320},
    {"snap", 80, 140, 220},
    {"spring", 140, 240, 360},
    {"step", 70, 130, 200},
};

const MotionPreset &lookupMotionPreset(const QString &style) {
    for (const MotionPreset &preset : kMotionPresets) {
        if (style == QLatin1String(preset.name))
            return preset;
    }
    return kMotionPresets[0];
}

// Without Omarchy: dark surface and Omarchy's fallback yellow.
const QHash<QString, QColor> &fallbackColors() {
    static const QHash<QString, QColor> colors{
        {"accent", QColor("#FFD60A")},
        {"background", QColor("#0e0e10")},
        {"foreground", QColor("#e6e6e9")},
        {"selection", QColor("#3a3a40")},
        {"muted", QColor("#9a9aa6")},
        {"red", QColor("#f7768e")},
        {"green", QColor("#9ece6a")},
        {"yellow", QColor("#e0af68")},
        {"orange", QColor("#ff9e64")},
        {"blue", QColor("#7aa2f7")},
        {"magenta", QColor("#bb9af7")},
        {"cyan", QColor("#7dcfff")},
    };
    return colors;
}

const QList<QStringList> &colorAliases() {
    static const QList<QStringList> aliases{
        {"background", "bg", "color0"},
        {"foreground", "fg", "color7"},
        {"red", "color1"},
        {"green", "color2"},
        {"yellow", "color3"},
        {"blue", "color4"},
        {"magenta", "color5", "purple"},
        {"cyan", "color6"},
        {"muted", "color8", "dark_foreground"},
        {"selection", "selection_background", "color8", "background"},
        {"orange", "yellow"},
    };
    return aliases;
}

double relativeLuminance(const QColor &c) {
    auto linear = [](double v) {
        return v <= 0.04045 ? v / 12.92 : std::pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * linear(c.redF()) + 0.7152 * linear(c.greenF()) + 0.0722 * linear(c.blueF());
}

QColor blend(const QColor &a, const QColor &b, double t) {
    const double clamped = std::clamp(t, 0.0, 1.0);
    return QColor(
        std::clamp(static_cast<int>(std::lround(a.red() + (b.red() - a.red()) * clamped)), 0, 255),
        std::clamp(static_cast<int>(std::lround(a.green() + (b.green() - a.green()) * clamped)), 0, 255),
        std::clamp(static_cast<int>(std::lround(a.blue() + (b.blue() - a.blue()) * clamped)), 0, 255));
}

QColor pickOnAccent(const QColor &accent) {
    return relativeLuminance(accent) > 0.179 ? QColor("#000000") : QColor("#ffffff");
}

QColor readColor(const QJsonObject &obj, const QString &key, const QColor &fallback) {
    const QJsonValue v = obj.value(key);
    if (!v.isString())
        return fallback;
    const QColor parsed(v.toString().trimmed());
    return parsed.isValid() ? parsed : fallback;
}

int readClampedInt(const QJsonObject &obj, const QString &key, int fallback, int minVal, int maxVal) {
    const QJsonValue v = obj.value(key);
    if (!v.isDouble())
        return fallback;
    return std::clamp(static_cast<int>(std::lround(v.toDouble())), minVal, maxVal);
}

double readClampedDouble(const QJsonObject &obj, const QString &key, double fallback, double minVal, double maxVal) {
    const QJsonValue v = obj.value(key);
    if (!v.isDouble())
        return fallback;
    return std::clamp(v.toDouble(), minVal, maxVal);
}

QString readEnum(const QJsonObject &obj, const QString &key, std::initializer_list<const char *> allowed,
                 const QString &fallback) {
    const QString value = obj.value(key).toString().trimmed().toLower();
    for (const char *candidate : allowed) {
        if (value == QLatin1String(candidate))
            return value;
    }
    return fallback;
}

QString normalizeEnum(const QString &raw, std::initializer_list<const char *> allowed, const QString &fallback) {
    const QString value = raw.trimmed().toLower();
    for (const char *candidate : allowed) {
        if (value == QLatin1String(candidate))
            return value;
    }
    return fallback;
}

QString resolveStateDir(const QString &overrideDir) {
    if (!overrideDir.isEmpty())
        return QDir::cleanPath(overrideDir);
    if (const QString env = qEnvironmentVariable("OMARCHY_STATE_DIR"); !env.isEmpty())
        return QDir::cleanPath(env);
    if (const QString xdg = qEnvironmentVariable("XDG_STATE_HOME"); !xdg.isEmpty())
        return QDir::cleanPath(xdg + "/omarchy");
    return QDir::cleanPath(QDir::homePath() + "/.local/state/omarchy");
}

QString nearestExistingAncestor(QString path) {
    while (!QFileInfo::exists(path) && path != QLatin1String("/") && !path.isEmpty()) {
        const QString parent = QFileInfo(path).absolutePath();
        if (parent == path)
            break;
        path = parent;
    }
    return path;
}

Theme::Tokens deriveFromPalette(const QHash<QString, QColor> &palette, const QHash<QString, QString> &meta,
                                bool isLight) {
    auto pick = [&](const QString &key, const QColor &fallback) -> QColor {
        if (const auto it = palette.constFind(key); it != palette.constEnd() && it->isValid())
            return *it;
        return fallback;
    };

    const QHash<QString, QColor> &fb = fallbackColors();
    const QColor bg = pick("background", isLight ? QColor("#f4f5f7") : fb.value("background"));
    const QColor fg = pick("foreground", isLight ? QColor("#12161c") : fb.value("foreground"));
    const QColor accent = pick("accent", isLight ? QColor("#0c7eb3") : fb.value("accent"));
    const QColor muted = pick("muted", blend(bg, fg, 0.65));
    const QColor red = pick("red", isLight ? QColor("#b52828") : fb.value("red"));
    const QColor yellow = pick("yellow", isLight ? QColor("#7a5600") : fb.value("yellow"));
    const QColor green = pick("green", isLight ? QColor("#0f6e40") : fb.value("green"));

    Theme::Tokens t;
    t.light = isLight;
    t.background = bg;
    t.foreground = fg;
    t.accent = accent;
    t.accentForeground = pickOnAccent(accent);
    t.colors = fb;
    for (auto it = palette.constBegin(); it != palette.constEnd(); ++it)
        t.colors.insert(it.key(), it.value());
    t.colors.insert("background", bg);
    t.colors.insert("foreground", fg);
    t.colors.insert("accent", accent);
    t.colors.insert("muted", muted);

    t.glassRaised = pick("lighter_background", blend(bg, fg, isLight ? 0.04 : 0.06));
    t.glassSunken = pick("dark_background", blend(bg, fg, isLight ? 0.08 : 0.02));
    t.glassDeep = pick("darker_background", blend(bg, fg, isLight ? 0.14 : 0.01));

    bool okDouble = false;
    const double parsedGlass = meta.value("glass").toDouble(&okDouble);
    t.glassAmount = okDouble ? std::clamp(parsedGlass, 0.0, 1.0) : 0.85;

    if (isLight) {
        t.surfaceBase = blend(bg, QColor("#ffffff"), 0.7);
        t.surfaceHover = blend(t.surfaceBase, accent, 0.10);
        t.surfaceSelected = blend(t.surfaceBase, accent, 0.18);
        t.surfaceMuted = blend(bg, QColor("#000000"), 0.12);
    } else {
        t.surfaceBase = blend(bg, fg, 0.08);
        t.surfaceHover = blend(t.surfaceBase, fg, 0.07);
        const QColor sel = palette.value("selection");
        t.surfaceSelected = (sel.isValid() && sel != bg) ? sel : blend(t.surfaceBase, accent, 0.22);
        t.surfaceMuted = blend(t.surfaceBase, fg, 0.05);
    }
    t.surfaceOverlay = t.surfaceBase;

    t.textMuted = muted;
    t.textAccent = accent;
    t.accentSoft = blend(t.surfaceBase, accent, isLight ? 0.16 : 0.20);
    t.focus = accent;

    const QColor lineAnchor = (meta.value("line").trimmed().toLower() == QLatin1String("accent")) ? accent : fg;
    t.lineBase = blend(t.surfaceBase, lineAnchor, isLight ? 0.18 : 0.22);
    t.lineControl = blend(t.surfaceBase, lineAnchor, isLight ? 0.36 : 0.42);
    t.lineWidth = (meta.value("line_width").trimmed() == QLatin1String("2")) ? 2 : 1;

    t.statusError = red;
    t.statusErrorSurface = blend(t.surfaceBase, red, isLight ? 0.12 : 0.16);
    t.statusWarning = yellow;
    t.statusWarningSurface = blend(t.surfaceBase, yellow, isLight ? 0.12 : 0.16);
    t.statusSuccess = green;
    t.statusSuccessSurface = blend(t.surfaceBase, green, isLight ? 0.12 : 0.16);

    bool okRadius = false;
    const double parsedRadius = meta.value("radius").toDouble(&okRadius);
    t.radius = okRadius ? std::clamp(static_cast<int>(std::lround(parsedRadius)), 0, 24) : 0;
    t.controlShape = normalizeEnum(meta.value("control_shape"), {"match", "pill"}, QStringLiteral("match"));
    t.controlRadius = (t.controlShape == QLatin1String("pill")) ? 9999 : std::min(t.radius, 10);

    t.elevation = normalizeEnum(meta.value("elevation"), {"flat", "bevel", "shadow", "glow"}, QStringLiteral("flat"));
    t.labelFont = normalizeEnum(meta.value("label_font"), {"mono", "sans"}, QStringLiteral("mono"));
    t.labelCase = normalizeEnum(meta.value("label_case"), {"none", "upper"}, QStringLiteral("none"));

    bool okTracking = false;
    const double parsedTracking = meta.value("label_tracking").toDouble(&okTracking);
    t.labelTracking = okTracking ? std::clamp(parsedTracking, 0.0, 0.2) : 0.0;

    bool okWeight = false;
    const double parsedWeight = meta.value("label_weight").toDouble(&okWeight);
    t.labelWeight = okWeight ? std::clamp(static_cast<int>(std::lround(parsedWeight)), 300, 800) : 400;

    t.motionStyle = normalizeEnum(meta.value("motion"), {"glide", "snap", "spring", "step"}, QStringLiteral("glide"));
    const MotionPreset &preset = lookupMotionPreset(t.motionStyle);
    t.motionFastMs = preset.fastMs;
    t.motionNormalMs = preset.normalMs;
    t.motionSlowMs = preset.slowMs;
    t.reducedMotion = false;
    return t;
}

} // namespace

bool Theme::Tokens::operator==(const Tokens &o) const {
    return std::tie(light, background, foreground, accent, accentForeground, colors,
                    glassRaised, glassSunken, glassDeep, glassAmount,
                    surfaceBase, surfaceHover, surfaceSelected, surfaceMuted, surfaceOverlay,
                    textMuted, textAccent, accentSoft, lineBase, lineControl, lineWidth, focus,
                    statusError, statusErrorSurface, statusWarning, statusWarningSurface,
                    statusSuccess, statusSuccessSurface,
                    radius, controlRadius, controlShape, elevation,
                    labelCase, labelFont, labelTracking, labelWeight,
                    motionStyle, motionFastMs, motionNormalMs, motionSlowMs, reducedMotion)
        == std::tie(o.light, o.background, o.foreground, o.accent, o.accentForeground, o.colors,
                    o.glassRaised, o.glassSunken, o.glassDeep, o.glassAmount,
                    o.surfaceBase, o.surfaceHover, o.surfaceSelected, o.surfaceMuted, o.surfaceOverlay,
                    o.textMuted, o.textAccent, o.accentSoft, o.lineBase, o.lineControl, o.lineWidth, o.focus,
                    o.statusError, o.statusErrorSurface, o.statusWarning, o.statusWarningSurface,
                    o.statusSuccess, o.statusSuccessSurface,
                    o.radius, o.controlRadius, o.controlShape, o.elevation,
                    o.labelCase, o.labelFont, o.labelTracking, o.labelWeight,
                    o.motionStyle, o.motionFastMs, o.motionNormalMs, o.motionSlowMs, o.reducedMotion);
}

Theme::Theme(const QString &stateDir, QObject *parent)
    : QObject(parent),
      m_stateDir(resolveStateDir(stateDir)),
      m_tokens(defaultTokens()) {
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(50);
    connect(&m_watcher, &QFileSystemWatcher::directoryChanged, this, [this] { m_debounce.start(); });
    connect(&m_watcher, &QFileSystemWatcher::fileChanged, this, [this] { m_debounce.start(); });
    connect(&m_debounce, &QTimer::timeout, this, &Theme::reload);

    reload();
}

QVariantMap Theme::colors() const {
    QVariantMap map;
    for (auto it = m_tokens.colors.constBegin(); it != m_tokens.colors.constEnd(); ++it)
        map.insert(it.key(), it.value());
    return map;
}

double Theme::contrastRatio(const QColor &a, const QColor &b) {
    const double la = relativeLuminance(a);
    const double lb = relativeLuminance(b);
    return (std::max(la, lb) + 0.05) / (std::min(la, lb) + 0.05);
}

Theme::Tokens Theme::defaultTokens() {
    return deriveFromPalette({}, {}, false);
}

std::optional<Theme::Tokens> Theme::readThemeJson(const QString &path) {
    QFile file(path);
    if (!file.open(QIODevice::ReadOnly))
        return std::nullopt;

    QJsonParseError err;
    const QJsonDocument doc = QJsonDocument::fromJson(file.readAll(), &err);
    if (err.error != QJsonParseError::NoError || !doc.isObject())
        return std::nullopt;

    const QJsonObject root = doc.object();
    const bool isLight = root.value("mode").toString().trimmed().toLower() == QLatin1String("light");
    const QJsonObject glass = root.value("glass").toObject();
    const QJsonObject surface = root.value("surface").toObject();
    const QJsonObject text = root.value("text").toObject();
    const QJsonObject accentObj = root.value("accent").toObject();
    const QJsonObject line = root.value("line").toObject();
    const QJsonObject status = root.value("status").toObject();
    const QJsonObject shape = root.value("shape").toObject();
    const QJsonObject elev = root.value("elevation").toObject();
    const QJsonObject label = root.value("label").toObject();
    const QJsonObject motion = root.value("motion").toObject();

    // Start from sensible mode-appropriate defaults so partial JSON stays valid.
    Tokens t = deriveFromPalette({}, {}, isLight);

    t.light = isLight;
    t.background = readColor(glass, "base", t.background);
    t.glassRaised = readColor(glass, "raised", t.glassRaised);
    t.glassSunken = readColor(glass, "sunken", t.glassSunken);
    t.glassDeep = readColor(glass, "deep", t.glassDeep);
    t.glassAmount = readClampedDouble(glass, "amount", t.glassAmount, 0.0, 1.0);

    t.surfaceBase = readColor(surface, "base", t.surfaceBase);
    t.surfaceHover = readColor(surface, "hover", t.surfaceHover);
    t.surfaceSelected = readColor(surface, "selected", t.surfaceSelected);
    t.surfaceMuted = readColor(surface, "muted", t.surfaceMuted);
    t.surfaceOverlay = readColor(surface, "overlay", t.surfaceBase);

    t.foreground = readColor(text, "base", t.foreground);
    t.textMuted = readColor(text, "muted", t.textMuted);
    t.accent = readColor(accentObj, "fill", t.accent);
    t.accentSoft = readColor(accentObj, "soft", t.accentSoft);
    t.textAccent = readColor(text, "accent", t.accent);
    t.accentForeground = readColor(text, "onAccent", pickOnAccent(t.accent));

    t.focus = readColor(root, "focus", t.accent);
    t.lineBase = readColor(line, "base", t.lineBase);
    t.lineControl = readColor(line, "control", t.lineControl);
    t.lineWidth = readClampedInt(line, "width", t.lineWidth, 1, 4);

    t.statusError = readColor(status, "error", t.statusError);
    t.statusErrorSurface = readColor(status, "errorSurface", t.statusErrorSurface);
    t.statusWarning = readColor(status, "warning", t.statusWarning);
    t.statusWarningSurface = readColor(status, "warningSurface", t.statusWarningSurface);
    t.statusSuccess = readColor(status, "success", t.statusSuccess);
    t.statusSuccessSurface = readColor(status, "successSurface", t.statusSuccessSurface);

    t.radius = readClampedInt(shape, "radius", t.radius, 0, 24);
    const int defaultCtrlRadius = std::min(t.radius, 10);
    t.controlRadius = readClampedInt(shape, "control", defaultCtrlRadius, 0, 9999);
    t.controlShape = (t.controlRadius >= 9999) ? QStringLiteral("pill") : QStringLiteral("match");

    t.elevation = readEnum(elev, "style", {"flat", "bevel", "shadow", "glow"}, QStringLiteral("flat"));
    t.labelFont = readEnum(label, "font", {"mono", "sans"}, QStringLiteral("mono"));
    t.labelCase = readEnum(label, "case", {"none", "upper"}, QStringLiteral("none"));
    t.labelTracking = readClampedDouble(label, "tracking", 0.0, 0.0, 0.2);
    t.labelWeight = readClampedInt(label, "weight", 400, 300, 800);

    t.motionStyle = readEnum(motion, "style", {"glide", "snap", "spring", "step"}, QStringLiteral("glide"));
    const MotionPreset &preset = lookupMotionPreset(t.motionStyle);
    t.motionFastMs = readClampedInt(motion, "fast", preset.fastMs, 0, 5000);
    t.motionNormalMs = readClampedInt(motion, "normal", preset.normalMs, 0, 5000);
    t.motionSlowMs = readClampedInt(motion, "slow", preset.slowMs, 0, 5000);
    t.reducedMotion = motion.value("reduced").toBool(false);
    if (t.reducedMotion) {
        t.motionFastMs = 0;
        t.motionNormalMs = 0;
        t.motionSlowMs = 0;
    }

    // Populate the legacy colors map for drop-in Omarchy app compatibility.
    t.colors = fallbackColors();
    t.colors.insert("background", t.background);
    t.colors.insert("foreground", t.foreground);
    t.colors.insert("accent", t.accent);
    t.colors.insert("muted", t.textMuted);
    t.colors.insert("selection", t.surfaceSelected);

    const QJsonArray ansi = root.value("ansi").toArray();
    static constexpr const char *kAnsiNames[] = {
        "color0", "red", "green", "yellow", "blue", "magenta", "cyan", "color7",
        "color8", "bright_red", "bright_green", "bright_yellow",
        "bright_blue", "bright_magenta", "bright_cyan", "bright_foreground",
    };
    for (int i = 0; i < ansi.size() && i < 16; ++i) {
        const QColor c(ansi.at(i).toString().trimmed());
        if (c.isValid()) {
            t.colors.insert(QStringLiteral("color%1").arg(i), c);
            t.colors.insert(QLatin1String(kAnsiNames[i]), c);
        }
    }
    if (!t.colors.contains("orange") && t.colors.contains("yellow"))
        t.colors.insert("orange", t.colors.value("yellow"));

    return t;
}

std::optional<Theme::Tokens> Theme::readColorsToml(const QString &path) {
    QFile file(path);
    if (!file.open(QIODevice::ReadOnly))
        return std::nullopt;

    // Supports quoted or bare values, with optional trailing # comments.
    static const QRegularExpression hexEntry(
        "^\\s*([a-zA-Z0-9_]+)\\s*=\\s*([\"']?)(#[0-9a-fA-F]{6})\\2\\s*(#.*)?$");
    static const QRegularExpression quotedEntry(
        "^\\s*([a-zA-Z0-9_]+)\\s*=\\s*([\"'])([^\"']*)\\2\\s*(#.*)?$");
    static const QRegularExpression bareEntry(
        "^\\s*([a-zA-Z0-9_]+)\\s*=\\s*([^\\s#\"']+)\\s*(#.*)?$");

    QHash<QString, QColor> palette;
    QHash<QString, QString> meta;
    while (!file.atEnd()) {
        const QString line = QString::fromUtf8(file.readLine()).trimmed();
        if (line.isEmpty() || line.startsWith('#'))
            continue;
        if (const auto m = hexEntry.match(line); m.hasMatch()) {
            palette.insert(m.captured(1), QColor(m.captured(3)));
        } else if (const auto m = quotedEntry.match(line); m.hasMatch()) {
            meta.insert(m.captured(1), m.captured(3).trimmed());
        } else if (const auto m = bareEntry.match(line); m.hasMatch()) {
            meta.insert(m.captured(1), m.captured(2).trimmed());
        }
    }

    if (palette.isEmpty() && meta.isEmpty())
        return std::nullopt;

    for (const QStringList &names : colorAliases()) {
        for (const QString &alias : names.mid(1)) {
            if (!palette.contains(names.first()) && palette.contains(alias))
                palette.insert(names.first(), palette.value(alias));
        }
    }

    QString mode = meta.value("mode", meta.value("theme_type")).trimmed().toLower();
    if (mode.isEmpty() && QFileInfo::exists(QFileInfo(path).absolutePath() + "/light.mode"))
        mode = QStringLiteral("light");
    if (mode.isEmpty() && palette.contains("background")) {
        const QColor bg = palette.value("background");
        mode = (bg.red() + bg.green() + bg.blue() > 382) ? QStringLiteral("light") : QStringLiteral("dark");
    }

    return deriveFromPalette(palette, meta, mode == QLatin1String("light"));
}

void Theme::applyToggles(Tokens &tokens) const {
    const QString togglesDir = m_stateDir + "/toggles/hypr";

    if (QFileInfo::exists(togglesDir + "/no-animations.lua")) {
        tokens.reducedMotion = true;
        tokens.motionFastMs = 0;
        tokens.motionNormalMs = 0;
        tokens.motionSlowMs = 0;
    }

    if (QFileInfo::exists(togglesDir + "/corners-sharp.lua")) {
        tokens.radius = 0;
        if (tokens.controlShape != QLatin1String("pill"))
            tokens.controlRadius = 0;
    } else if (QFileInfo::exists(togglesDir + "/corners-rounded.lua")) {
        tokens.radius = 10;
        if (tokens.controlShape != QLatin1String("pill"))
            tokens.controlRadius = std::min(tokens.radius, 10);
    }
}

void Theme::rearmWatcher() {
    const QStringList watched = m_watcher.files() + m_watcher.directories();
    if (!watched.isEmpty())
        m_watcher.removePaths(watched);

    const QString currentDir = m_stateDir + "/current";
    const QString themeDir = currentDir + "/theme";
    const QString togglesDir = m_stateDir + "/toggles/hypr";

    const QString themeAncestor = nearestExistingAncestor(themeDir);
    const QString togglesAncestor = nearestExistingAncestor(togglesDir);

    QStringList candidates{
        themeAncestor,
        QFileInfo(themeAncestor).absolutePath(),
        togglesAncestor,
        m_stateDir,
        currentDir,
        currentDir + "/theme.generation",
        themeDir,
        themeDir + "/theme.json",
        themeDir + "/colors.toml",
        m_stateDir + "/toggles",
        togglesDir,
        togglesDir + "/no-animations.lua",
        togglesDir + "/corners-sharp.lua",
        togglesDir + "/corners-rounded.lua",
    };
    candidates.removeDuplicates();
    for (const QString &path : candidates) {
        if (!path.isEmpty() && QFileInfo::exists(path))
            m_watcher.addPath(path);
    }
}

void Theme::reload() {
    rearmWatcher();

    const QString themeDir = m_stateDir + "/current/theme";
    std::optional<Tokens> parsed = readThemeJson(themeDir + "/theme.json");
    if (!parsed)
        parsed = readColorsToml(themeDir + "/colors.toml");

    Tokens next = parsed.value_or(defaultTokens());
    applyToggles(next);

    if (next != m_tokens) {
        m_tokens = next;
        emit changed();
    }
}
