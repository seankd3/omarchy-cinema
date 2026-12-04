#include "theme.h"

#include <QDir>
#include <QFile>
#include <QQmlComponent>
#include <QQmlContext>
#include <QQmlEngine>
#include <QSaveFile>
#include <QSignalSpy>
#include <QTemporaryDir>
#include <QtTest>
#include <memory>

namespace {

bool writeFile(const QString &path, const QByteArray &content) {
    QDir().mkpath(QFileInfo(path).absolutePath());
    QSaveFile file(path);
    file.setDirectWriteFallback(false);
    if (!file.open(QIODevice::WriteOnly))
        return false;
    if (file.write(content) != content.size())
        return false;
    return file.commit();
}

const QByteArray kWiiThemeJson = R"json({
  "contract": 1,
  "name": "wii",
  "mode": "light",
  "glass": {
    "base": "#f4f5f7",
    "raised": "#eaedf1",
    "sunken": "#dce0e7",
    "deep": "#cdd3dc",
    "amount": 0.78
  },
  "surface": {
    "base": "#fefefe",
    "hover": "#dfedf4",
    "selected": "#d2e7f0",
    "muted": "#bdc2ca",
    "overlay": "#fefefe"
  },
  "text": {
    "base": "#12161c",
    "muted": "#49505d",
    "accent": "#0e6189",
    "onAccent": "#ffffff"
  },
  "accent": {
    "fill": "#0c7eb3",
    "soft": "#d7eaf2"
  },
  "focus": "#0c7eb3",
  "line": {
    "base": "#d1d1d2",
    "control": "#8c8e91",
    "width": 1
  },
  "status": {
    "error": "#b52828",
    "errorSurface": "#f5e4e4",
    "warning": "#7a5600",
    "warningSurface": "#eeeae0",
    "success": "#0f6e40",
    "successSurface": "#e1ede7"
  },
  "ansi": [
    "#f4f5f7", "#b52828", "#0f6e40", "#7a5600",
    "#165ba6", "#7240ad", "#00698c", "#12161c",
    "#4c5461", "#c23232", "#117a48", "#855e00",
    "#1e66b5", "#7c4ab8", "#007399", "#07090d"
  ],
  "shape": {
    "radius": 14,
    "control": 9999
  },
  "elevation": {
    "style": "bevel",
    "raised": "inset 0 1px 0 #ffffff, inset 0 -1px 0 #d1d1d2",
    "overlay": "inset 0 1px 0 #ffffff, 0 0 0 1px #8c8e91"
  },
  "label": {
    "font": "sans",
    "case": "none",
    "tracking": 0.02,
    "weight": 600
  },
  "motion": {
    "style": "spring",
    "reduced": false,
    "fast": 140,
    "normal": 240,
    "slow": 360,
    "easeStandard": "cubic-bezier(0.34, 1.36, 0.64, 1)",
    "easeEnter": "cubic-bezier(0.22, 1.28, 0.36, 1)",
    "easeExit": "cubic-bezier(0.4, 0, 0.85, 1)"
  }
})json";

const QByteArray kTronThemeJson = R"json({
  "contract": 1,
  "name": "tron-legacy",
  "mode": "dark",
  "glass": {
    "base": "#020508",
    "raised": "#0a141b",
    "sunken": "#010305",
    "deep": "#06212b",
    "amount": 0.4
  },
  "surface": {
    "base": "#152026",
    "hover": "#242f35",
    "selected": "#104956",
    "muted": "#202b31",
    "overlay": "#152026"
  },
  "text": {
    "base": "#e9fdff",
    "muted": "#7fb9c4",
    "accent": "#00d9ff",
    "onAccent": "#161a20"
  },
  "accent": {
    "fill": "#00d9ff",
    "soft": "#114551"
  },
  "focus": "#00d9ff",
  "line": {
    "base": "#104956",
    "control": "#137385",
    "width": 1
  },
  "status": {
    "error": "#ff5d3f",
    "errorSurface": "#3a292a",
    "warning": "#ffc857",
    "warningSurface": "#3a3b2e",
    "success": "#3cffb4",
    "successSurface": "#1b443d"
  },
  "ansi": [
    "#020508", "#ff5a3c", "#3cffb4", "#ffc857",
    "#00b4ff", "#c58cff", "#9ff8ff", "#e9fdff",
    "#7fb9c4", "#ff8a73", "#8cffd6", "#ffdc8f",
    "#66d4ff", "#dcbcff", "#d2fcff", "#ffffff"
  ],
  "shape": {
    "radius": 0,
    "control": 0
  },
  "elevation": {
    "style": "glow",
    "raised": "inset 0 0 0 1px #104956",
    "overlay": "0 0 0 1px #00d9ff"
  },
  "label": {
    "font": "mono",
    "case": "upper",
    "tracking": 0.12,
    "weight": 400
  },
  "motion": {
    "style": "snap",
    "reduced": false,
    "fast": 80,
    "normal": 140,
    "slow": 220,
    "easeStandard": "cubic-bezier(0.15, 0.9, 0.2, 1)",
    "easeEnter": "cubic-bezier(0.12, 0.95, 0.2, 1)",
    "easeExit": "cubic-bezier(0.4, 0, 1, 1)"
  }
})json";

void verifyWcagGuarantees(const Theme &theme) {
    QVERIFY2(Theme::contrastRatio(theme.foreground(), theme.background()) >= 4.5,
             "foreground on background must meet WCAG 4.5:1");
    QVERIFY2(Theme::contrastRatio(theme.foreground(), theme.surfaceBase()) >= 4.5,
             "foreground on surfaceBase must meet WCAG 4.5:1");
    QVERIFY2(Theme::contrastRatio(theme.textMuted(), theme.background()) >= 4.5,
             "textMuted on background must meet WCAG 4.5:1");
    QVERIFY2(Theme::contrastRatio(theme.textMuted(), theme.surfaceBase()) >= 4.5,
             "textMuted on surfaceBase must meet WCAG 4.5:1");
    QVERIFY2(Theme::contrastRatio(theme.accentForeground(), theme.accent()) >= 4.5,
             "accentForeground on accent must meet WCAG 4.5:1");
    QVERIFY2(Theme::contrastRatio(theme.lineControl(), theme.background()) >= 3.0,
             "lineControl on background must meet 3:1");
    QVERIFY2(Theme::contrastRatio(theme.lineControl(), theme.surfaceBase()) >= 3.0,
             "lineControl on surfaceBase must meet 3:1");
    QVERIFY2(Theme::contrastRatio(theme.focus(), theme.background()) >= 3.0,
             "focus on background must meet 3:1");
    QVERIFY2(Theme::contrastRatio(theme.focus(), theme.surfaceBase()) >= 3.0,
             "focus on surfaceBase must meet 3:1");
}

} // namespace

class ThemeTests : public QObject {
    Q_OBJECT

private slots:
    void loadsLightAndDarkThemeJsonWithContrast() {
        QTemporaryDir lightDir;
        QVERIFY(writeFile(lightDir.filePath("current/theme/theme.json"), kWiiThemeJson));

        Theme wii(lightDir.path());
        QVERIFY(wii.light());
        QCOMPARE(wii.background(), QColor("#f4f5f7"));
        QCOMPARE(wii.foreground(), QColor("#12161c"));
        QCOMPARE(wii.accent(), QColor("#0c7eb3"));
        QCOMPARE(wii.accentForeground(), QColor("#ffffff"));
        QCOMPARE(wii.surfaceBase(), QColor("#fefefe"));
        QCOMPARE(wii.surfaceHover(), QColor("#dfedf4"));
        QCOMPARE(wii.surfaceSelected(), QColor("#d2e7f0"));
        QCOMPARE(wii.surfaceOverlay(), QColor("#fefefe"));
        QCOMPARE(wii.textMuted(), QColor("#49505d"));
        QCOMPARE(wii.lineBase(), QColor("#d1d1d2"));
        QCOMPARE(wii.lineControl(), QColor("#8c8e91"));
        QCOMPARE(wii.lineWidth(), 1);
        QCOMPARE(wii.focus(), QColor("#0c7eb3"));
        QCOMPARE(wii.statusError(), QColor("#b52828"));
        QCOMPARE(wii.statusWarning(), QColor("#7a5600"));
        QCOMPARE(wii.statusSuccess(), QColor("#0f6e40"));
        QCOMPARE(wii.radius(), 14);
        QCOMPARE(wii.controlRadius(), 9999);
        QCOMPARE(wii.controlShape(), QStringLiteral("pill"));
        QCOMPARE(wii.elevation(), QStringLiteral("bevel"));
        QCOMPARE(wii.labelCase(), QStringLiteral("none"));
        QCOMPARE(wii.labelFont(), QStringLiteral("sans"));
        QCOMPARE(wii.labelWeight(), 600);
        QCOMPARE(wii.motionStyle(), QStringLiteral("spring"));
        QCOMPARE(wii.motionFastMs(), 140);
        QCOMPARE(wii.motionNormalMs(), 240);
        QCOMPARE(wii.motionSlowMs(), 360);
        QVERIFY(!wii.reducedMotion());
        QCOMPARE(wii.colors().value("red").value<QColor>(), QColor("#b52828"));
        verifyWcagGuarantees(wii);

        QTemporaryDir darkDir;
        QVERIFY(writeFile(darkDir.filePath("current/theme/theme.json"), kTronThemeJson));

        Theme tron(darkDir.path());
        QVERIFY(!tron.light());
        QCOMPARE(tron.background(), QColor("#020508"));
        QCOMPARE(tron.foreground(), QColor("#e9fdff"));
        QCOMPARE(tron.accent(), QColor("#00d9ff"));
        QCOMPARE(tron.accentForeground(), QColor("#161a20"));
        QCOMPARE(tron.surfaceBase(), QColor("#152026"));
        QCOMPARE(tron.surfaceHover(), QColor("#242f35"));
        QCOMPARE(tron.surfaceSelected(), QColor("#104956"));
        QCOMPARE(tron.surfaceOverlay(), QColor("#152026"));
        QCOMPARE(tron.textMuted(), QColor("#7fb9c4"));
        QCOMPARE(tron.lineBase(), QColor("#104956"));
        QCOMPARE(tron.lineControl(), QColor("#137385"));
        QCOMPARE(tron.focus(), QColor("#00d9ff"));
        QCOMPARE(tron.statusError(), QColor("#ff5d3f"));
        QCOMPARE(tron.statusWarning(), QColor("#ffc857"));
        QCOMPARE(tron.statusSuccess(), QColor("#3cffb4"));
        QCOMPARE(tron.radius(), 0);
        QCOMPARE(tron.controlRadius(), 0);
        QCOMPARE(tron.controlShape(), QStringLiteral("match"));
        QCOMPARE(tron.elevation(), QStringLiteral("glow"));
        QCOMPARE(tron.labelCase(), QStringLiteral("upper"));
        QCOMPARE(tron.labelFont(), QStringLiteral("mono"));
        QCOMPARE(tron.labelWeight(), 400);
        QCOMPARE(tron.motionStyle(), QStringLiteral("snap"));
        QCOMPARE(tron.motionFastMs(), 80);
        QCOMPARE(tron.motionNormalMs(), 140);
        QCOMPARE(tron.motionSlowMs(), 220);
        QVERIFY(!tron.reducedMotion());
        verifyWcagGuarantees(tron);
    }

    void fallsBackToColorsTomlWhenThemeJsonAbsent() {
        QTemporaryDir dir;
        QVERIFY(writeFile(dir.filePath("current/theme/colors.toml"),
                          "mode = \"light\"\n"
                          "accent = \"#112233\"\n"
                          "bg = #fafafa # paper\n"
                          "foreground = '#202020'\n"
                          "color1 = \"#aa0000\"\n"
                          "color2 = \"#0f6e40\"\n"
                          "color3 = \"#7a5600\"\n"
                          "radius = \"12\"\n"
                          "control_shape = \"pill\"\n"
                          "elevation = \"bevel\"\n"
                          "label_font = \"sans\"\n"
                          "label_case = \"upper\"\n"
                          "motion = \"step\"\n"));

        // Verify OMARCHY_STATE_DIR environment variable resolution as well.
        qputenv("OMARCHY_STATE_DIR", dir.path().toUtf8());
        Theme theme;
        qunsetenv("OMARCHY_STATE_DIR");

        QVERIFY(theme.light());
        QCOMPARE(theme.background(), QColor("#fafafa"));
        QCOMPARE(theme.foreground(), QColor("#202020"));
        QCOMPARE(theme.accent(), QColor("#112233"));
        QCOMPARE(theme.accentForeground(), QColor("#ffffff"));
        QCOMPARE(theme.statusError(), QColor("#aa0000"));
        QCOMPARE(theme.statusSuccess(), QColor("#0f6e40"));
        QCOMPARE(theme.statusWarning(), QColor("#7a5600"));
        QCOMPARE(theme.colors().value("red").value<QColor>(), QColor("#aa0000"));
        QCOMPARE(theme.radius(), 12);
        QCOMPARE(theme.controlRadius(), 9999);
        QCOMPARE(theme.controlShape(), QStringLiteral("pill"));
        QCOMPARE(theme.elevation(), QStringLiteral("bevel"));
        QCOMPARE(theme.labelFont(), QStringLiteral("sans"));
        QCOMPARE(theme.labelCase(), QStringLiteral("upper"));
        QCOMPARE(theme.motionStyle(), QStringLiteral("step"));
        QCOMPARE(theme.motionFastMs(), 70);
        QCOMPARE(theme.motionNormalMs(), 130);
        QCOMPARE(theme.motionSlowMs(), 200);
        QVERIFY(!theme.reducedMotion());

        // Built-in fallback when neither theme.json nor colors.toml exists.
        QTemporaryDir emptyDir;
        Theme fallback(emptyDir.path());
        QVERIFY(!fallback.light());
        QCOMPARE(fallback.accent(), QColor("#FFD60A"));
        QCOMPARE(fallback.accentForeground(), QColor("#000000"));
        QCOMPARE(fallback.radius(), 0);
        QCOMPARE(fallback.motionStyle(), QStringLiteral("glide"));
        QCOMPARE(fallback.motionNormalMs(), 200);
    }

    void liveReloadsWhenGenerationBumpsAndThemeJsonChanges() {
        QTemporaryDir dir;
        QVERIFY(writeFile(dir.filePath("current/theme/theme.json"), kWiiThemeJson));
        QVERIFY(writeFile(dir.filePath("current/theme.generation"), "1\n"));

        Theme theme(dir.path());
        QVERIFY(theme.light());
        QCOMPARE(theme.accent(), QColor("#0c7eb3"));
        QCOMPARE(theme.radius(), 14);
        QCOMPARE(theme.motionStyle(), QStringLiteral("spring"));

        QSignalSpy changedSpy(&theme, &Theme::changed);

        // Simulate an atomic theme switch followed by bumping theme.generation.
        QVERIFY(writeFile(dir.filePath("current/theme/theme.json"), kTronThemeJson));
        QVERIFY(writeFile(dir.filePath("current/theme.generation"), "2\n"));

        QTRY_VERIFY_WITH_TIMEOUT(changedSpy.count() >= 1, 2000);
        QTRY_COMPARE_WITH_TIMEOUT(theme.light(), false, 2000);
        QCOMPARE(theme.background(), QColor("#020508"));
        QCOMPARE(theme.accent(), QColor("#00d9ff"));
        QCOMPARE(theme.radius(), 0);
        QCOMPARE(theme.elevation(), QStringLiteral("glow"));
        QCOMPARE(theme.motionStyle(), QStringLiteral("snap"));
        QCOMPARE(theme.motionFastMs(), 80);
    }

    void noAnimationsToggleZeroesMotionAndSetsReducedMotion() {
        QTemporaryDir dir;
        QVERIFY(writeFile(dir.filePath("current/theme/theme.json"), kWiiThemeJson));
        QVERIFY(writeFile(dir.filePath("toggles/hypr/no-animations.lua"),
                          "-- disable animations\n"));

        Theme theme(dir.path());
        QVERIFY(theme.reducedMotion());
        QCOMPARE(theme.motionStyle(), QStringLiteral("spring"));
        QCOMPARE(theme.motionFastMs(), 0);
        QCOMPARE(theme.motionNormalMs(), 0);
        QCOMPARE(theme.motionSlowMs(), 0);

        // Removing the toggle restores preset durations live.
        QSignalSpy spy(&theme, &Theme::changed);
        QVERIFY(QFile::remove(dir.filePath("toggles/hypr/no-animations.lua")));
        QTRY_VERIFY_WITH_TIMEOUT(spy.count() >= 1, 2000);
        QTRY_COMPARE_WITH_TIMEOUT(theme.reducedMotion(), false, 2000);
        QCOMPARE(theme.motionFastMs(), 140);
        QCOMPARE(theme.motionNormalMs(), 240);
        QCOMPARE(theme.motionSlowMs(), 360);
    }

    void cornersSharpToggleOverridesRadiusToZero() {
        QTemporaryDir dir;
        QVERIFY(writeFile(dir.filePath("current/theme/theme.json"), kWiiThemeJson));

        Theme sharp(dir.path());
        QCOMPARE(sharp.radius(), 14);

        // Creating corners-sharp.lua live overrides radius to 0.
        QSignalSpy spy(&sharp, &Theme::changed);
        QVERIFY(writeFile(dir.filePath("toggles/hypr/corners-sharp.lua"),
                          "-- sharp corners\n"));
        QTRY_VERIFY_WITH_TIMEOUT(spy.count() >= 1, 2000);
        QTRY_COMPARE_WITH_TIMEOUT(sharp.radius(), 0, 2000);

        // Enabling corners-rounded.lua overrides a sharp theme (tron-legacy, radius 0) to 10.
        QTemporaryDir roundedDir;
        QVERIFY(writeFile(roundedDir.filePath("current/theme/theme.json"), kTronThemeJson));
        QVERIFY(writeFile(roundedDir.filePath("toggles/hypr/corners-rounded.lua"),
                          "-- rounded corners\n"));

        Theme rounded(roundedDir.path());
        QCOMPARE(rounded.radius(), 10);
        QCOMPARE(rounded.controlRadius(), 10);
    }

    void qmlBindingsTrackLiveUpdatesWithoutWarnings() {
        QTemporaryDir dir;
        QVERIFY(writeFile(dir.filePath("current/theme/theme.json"), kWiiThemeJson));
        QVERIFY(writeFile(dir.filePath("current/theme.generation"), "1\n"));

        Theme theme(dir.path());
        QQmlEngine engine;
        QStringList warnings;
        connect(&engine, &QQmlEngine::warnings, this, [&](const QList<QQmlError> &errors) {
            for (const QQmlError &e : errors)
                warnings << e.toString();
        });
        engine.rootContext()->setContextProperty("theme", &theme);

        QQmlComponent component(&engine);
        component.setData(
            "import QtQuick\n"
            "QtObject {\n"
            "    property bool isLight: theme.light\n"
            "    property color bg: theme.background\n"
            "    property color surface: theme.surfaceBase\n"
            "    property int cornerRadius: theme.radius\n"
            "    property int fastMs: theme.motionFastMs\n"
            "    property string labelStyle: theme.labelCase\n"
            "}\n",
            QUrl("qrc:/TestBinding.qml"));
        QVERIFY2(component.isReady(), qPrintable(component.errorString()));

        std::unique_ptr<QObject> obj(component.create());
        QVERIFY(obj);
        QCOMPARE(obj->property("isLight").toBool(), true);
        QCOMPARE(obj->property("bg").value<QColor>(), QColor("#f4f5f7"));
        QCOMPARE(obj->property("surface").value<QColor>(), QColor("#fefefe"));
        QCOMPARE(obj->property("cornerRadius").toInt(), 14);
        QCOMPARE(obj->property("fastMs").toInt(), 140);
        QCOMPARE(obj->property("labelStyle").toString(), QStringLiteral("none"));

        QVERIFY(writeFile(dir.filePath("current/theme/theme.json"), kTronThemeJson));
        QVERIFY(writeFile(dir.filePath("current/theme.generation"), "2\n"));

        QTRY_COMPARE_WITH_TIMEOUT(obj->property("isLight").toBool(), false, 2000);
        QCOMPARE(obj->property("bg").value<QColor>(), QColor("#020508"));
        QCOMPARE(obj->property("surface").value<QColor>(), QColor("#152026"));
        QCOMPARE(obj->property("cornerRadius").toInt(), 0);
        QCOMPARE(obj->property("fastMs").toInt(), 80);
        QCOMPARE(obj->property("labelStyle").toString(), QStringLiteral("upper"));
        QVERIFY2(warnings.isEmpty(), qPrintable(warnings.join('\n')));
    }
};

QTEST_MAIN(ThemeTests)
#include "theme_tests.moc"
