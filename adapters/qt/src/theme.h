#pragma once

#include <QColor>
#include <QFileSystemWatcher>
#include <QHash>
#include <QObject>
#include <QString>
#include <QTimer>
#include <QVariantMap>
#include <QtQml/qqmlregistration.h>
#include <optional>

// Follows the Omarchy Theme Material Protocol v1 live: reads theme.json first,
// falls back to colors.toml on stock Omarchy, and honors Hyprland user toggles.
class Theme : public QObject {
    Q_OBJECT
    QML_ELEMENT

    // Core palette (drop-in compatible with Omarchy app templates)
    Q_PROPERTY(bool light READ light NOTIFY changed)
    Q_PROPERTY(QColor background READ background NOTIFY changed)
    Q_PROPERTY(QColor foreground READ foreground NOTIFY changed)
    Q_PROPERTY(QColor accent READ accent NOTIFY changed)
    Q_PROPERTY(QColor accentForeground READ accentForeground NOTIFY changed)
    Q_PROPERTY(QVariantMap colors READ colors NOTIFY changed)

    // Glass planes
    Q_PROPERTY(QColor glassRaised READ glassRaised NOTIFY changed)
    Q_PROPERTY(QColor glassSunken READ glassSunken NOTIFY changed)
    Q_PROPERTY(QColor glassDeep READ glassDeep NOTIFY changed)
    Q_PROPERTY(double glassAmount READ glassAmount NOTIFY changed)

    // Solid surfaces (glass-safe)
    Q_PROPERTY(QColor surfaceBase READ surfaceBase NOTIFY changed)
    Q_PROPERTY(QColor surfaceHover READ surfaceHover NOTIFY changed)
    Q_PROPERTY(QColor surfaceSelected READ surfaceSelected NOTIFY changed)
    Q_PROPERTY(QColor surfaceMuted READ surfaceMuted NOTIFY changed)
    Q_PROPERTY(QColor surfaceOverlay READ surfaceOverlay NOTIFY changed)

    // Text, accents, borders, and semantic status
    Q_PROPERTY(QColor textMuted READ textMuted NOTIFY changed)
    Q_PROPERTY(QColor textAccent READ textAccent NOTIFY changed)
    Q_PROPERTY(QColor accentSoft READ accentSoft NOTIFY changed)
    Q_PROPERTY(QColor lineBase READ lineBase NOTIFY changed)
    Q_PROPERTY(QColor lineControl READ lineControl NOTIFY changed)
    Q_PROPERTY(int lineWidth READ lineWidth NOTIFY changed)
    Q_PROPERTY(QColor focus READ focus NOTIFY changed)
    Q_PROPERTY(QColor statusError READ statusError NOTIFY changed)
    Q_PROPERTY(QColor statusErrorSurface READ statusErrorSurface NOTIFY changed)
    Q_PROPERTY(QColor statusWarning READ statusWarning NOTIFY changed)
    Q_PROPERTY(QColor statusWarningSurface READ statusWarningSurface NOTIFY changed)
    Q_PROPERTY(QColor statusSuccess READ statusSuccess NOTIFY changed)
    Q_PROPERTY(QColor statusSuccessSurface READ statusSuccessSurface NOTIFY changed)

    // Shape, elevation, and label typography
    Q_PROPERTY(int radius READ radius NOTIFY changed)
    Q_PROPERTY(int controlRadius READ controlRadius NOTIFY changed)
    Q_PROPERTY(QString controlShape READ controlShape NOTIFY changed)
    Q_PROPERTY(QString elevation READ elevation NOTIFY changed)
    Q_PROPERTY(QString labelCase READ labelCase NOTIFY changed)
    Q_PROPERTY(QString labelFont READ labelFont NOTIFY changed)
    Q_PROPERTY(double labelTracking READ labelTracking NOTIFY changed)
    Q_PROPERTY(int labelWeight READ labelWeight NOTIFY changed)

    // Motion tokens
    Q_PROPERTY(QString motionStyle READ motionStyle NOTIFY changed)
    Q_PROPERTY(int motionFastMs READ motionFastMs NOTIFY changed)
    Q_PROPERTY(int motionNormalMs READ motionNormalMs NOTIFY changed)
    Q_PROPERTY(int motionSlowMs READ motionSlowMs NOTIFY changed)
    Q_PROPERTY(bool reducedMotion READ reducedMotion NOTIFY changed)

public:
    // stateDir overrides the Omarchy state root (~/.local/state/omarchy).
    // When empty, OMARCHY_STATE_DIR is checked, then $XDG_STATE_HOME/omarchy.
    explicit Theme(const QString &stateDir = {}, QObject *parent = nullptr);
    ~Theme() override = default;

    struct Tokens {
        bool light = false;
        QColor background;
        QColor foreground;
        QColor accent;
        QColor accentForeground;
        QHash<QString, QColor> colors;

        QColor glassRaised;
        QColor glassSunken;
        QColor glassDeep;
        double glassAmount = 0.85;

        QColor surfaceBase;
        QColor surfaceHover;
        QColor surfaceSelected;
        QColor surfaceMuted;
        QColor surfaceOverlay;

        QColor textMuted;
        QColor textAccent;
        QColor accentSoft;
        QColor lineBase;
        QColor lineControl;
        int lineWidth = 1;
        QColor focus;

        QColor statusError;
        QColor statusErrorSurface;
        QColor statusWarning;
        QColor statusWarningSurface;
        QColor statusSuccess;
        QColor statusSuccessSurface;

        int radius = 0;
        int controlRadius = 0;
        QString controlShape = QStringLiteral("match");
        QString elevation = QStringLiteral("flat");
        QString labelCase = QStringLiteral("none");
        QString labelFont = QStringLiteral("mono");
        double labelTracking = 0.0;
        int labelWeight = 400;

        QString motionStyle = QStringLiteral("glide");
        int motionFastMs = 120;
        int motionNormalMs = 200;
        int motionSlowMs = 320;
        bool reducedMotion = false;

        bool operator==(const Tokens &other) const;
        bool operator!=(const Tokens &other) const { return !(*this == other); }
    };

    bool light() const { return m_tokens.light; }
    QColor background() const { return m_tokens.background; }
    QColor foreground() const { return m_tokens.foreground; }
    QColor accent() const { return m_tokens.accent; }
    QColor accentForeground() const { return m_tokens.accentForeground; }
    QVariantMap colors() const;

    QColor glassRaised() const { return m_tokens.glassRaised; }
    QColor glassSunken() const { return m_tokens.glassSunken; }
    QColor glassDeep() const { return m_tokens.glassDeep; }
    double glassAmount() const { return m_tokens.glassAmount; }

    QColor surfaceBase() const { return m_tokens.surfaceBase; }
    QColor surfaceHover() const { return m_tokens.surfaceHover; }
    QColor surfaceSelected() const { return m_tokens.surfaceSelected; }
    QColor surfaceMuted() const { return m_tokens.surfaceMuted; }
    QColor surfaceOverlay() const { return m_tokens.surfaceOverlay; }

    QColor textMuted() const { return m_tokens.textMuted; }
    QColor textAccent() const { return m_tokens.textAccent; }
    QColor accentSoft() const { return m_tokens.accentSoft; }
    QColor lineBase() const { return m_tokens.lineBase; }
    QColor lineControl() const { return m_tokens.lineControl; }
    int lineWidth() const { return m_tokens.lineWidth; }
    QColor focus() const { return m_tokens.focus; }
    QColor statusError() const { return m_tokens.statusError; }
    QColor statusErrorSurface() const { return m_tokens.statusErrorSurface; }
    QColor statusWarning() const { return m_tokens.statusWarning; }
    QColor statusWarningSurface() const { return m_tokens.statusWarningSurface; }
    QColor statusSuccess() const { return m_tokens.statusSuccess; }
    QColor statusSuccessSurface() const { return m_tokens.statusSuccessSurface; }

    int radius() const { return m_tokens.radius; }
    int controlRadius() const { return m_tokens.controlRadius; }
    QString controlShape() const { return m_tokens.controlShape; }
    QString elevation() const { return m_tokens.elevation; }
    QString labelCase() const { return m_tokens.labelCase; }
    QString labelFont() const { return m_tokens.labelFont; }
    double labelTracking() const { return m_tokens.labelTracking; }
    int labelWeight() const { return m_tokens.labelWeight; }

    QString motionStyle() const { return m_tokens.motionStyle; }
    int motionFastMs() const { return m_tokens.motionFastMs; }
    int motionNormalMs() const { return m_tokens.motionNormalMs; }
    int motionSlowMs() const { return m_tokens.motionSlowMs; }
    bool reducedMotion() const { return m_tokens.reducedMotion; }

    QString stateDirectory() const { return m_stateDir; }

    Q_INVOKABLE void reload();

    static Tokens defaultTokens();
    static std::optional<Tokens> readThemeJson(const QString &path);
    static std::optional<Tokens> readColorsToml(const QString &path);
    static double contrastRatio(const QColor &a, const QColor &b);

signals:
    void changed();

private:
    void rearmWatcher();
    void applyToggles(Tokens &tokens) const;

    QString m_stateDir;
    Tokens m_tokens;
    QFileSystemWatcher m_watcher;
    QTimer m_debounce;
};
