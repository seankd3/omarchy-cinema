// Miasma's dictation popup: a pane of smoked glass with an earthy rim, an
// ochre ember on its left that smoulders brighter with the voice, and the
// voice drifting out of it as wisps of haze, each an older breath, curling
// as it thins. While the words are worked out the ember breathes slowly and
// the haze turns over on itself.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 140)

    readonly property color ash: "#191919"
    readonly property color haze: "#8a8a7e"
    readonly property color ochre: "#b36d43"
    readonly property color amber: "#c9a554"
    readonly property color olive: "#a3ad6b"

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 86, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 40) * (0.4 + 0.6 * a);
        const x0 = (box.width - w) / 2;
        const r = 8;

        // The smoked pane, an earthy rim warmer along its foot.
        ctx.globalAlpha = a;
        for (let k = 6; k > 0; k--) {
            const e = k * 3;
            ctx.beginPath();
            ctx.roundedRect(x0 - e, y0 - e + 6, w + 2 * e, h + 2 * e, r + e, r + e);
            ctx.fillStyle = tint("#000000", 0.06);
            ctx.fill();
        }
        const body = ctx.createLinearGradient(0, y0, 0, y0 + h);
        body.addColorStop(0, tint(background, 0.96));
        body.addColorStop(1, tint(ash, 0.96));
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, r, r);
        ctx.fillStyle = body;
        ctx.fill();
        const rim = ctx.createLinearGradient(0, y0, 0, y0 + h);
        rim.addColorStop(0, tint(haze, 0.35));
        rim.addColorStop(1, tint(ochre, 0.45 + 0.3 * v));
        ctx.beginPath();
        ctx.roundedRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1, r, r);
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // The ember, smouldering with the voice, breathing while thinking.
        const ex = x0 + 44;
        const heat = thinking ? 0.45 + 0.25 * Math.sin(t * 2.2) : 0.3 + 0.7 * v;
        const ember = ctx.createRadialGradient(ex, cy, 0, ex, cy, 34);
        ember.addColorStop(0, tint(amber, 0.95 * heat * a));
        ember.addColorStop(0.35, tint(ochre, 0.6 * heat * a));
        ember.addColorStop(1, tint(ochre, 0));
        ctx.beginPath();
        ctx.arc(ex, cy, 34, 0, tau);
        ctx.fillStyle = ember;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex, cy, 6, 0, tau);
        ctx.fillStyle = tint(amber, (0.6 + 0.4 * heat) * a);
        ctx.fill();

        // Wisps of haze drifting right from the ember: each follows the
        // voice at its age, thinning and curling the further it goes.
        const sx0 = ex + 24, sx1 = x0 + w - 18;
        const n = 44;
        for (let wsp = 0; wsp < 4; wsp++) {
            ctx.beginPath();
            for (let i = 0; i <= n; i++) {
                const f = i / n;
                const x = sx0 + (sx1 - sx0) * f;
                const k = samples - 1 - Math.floor(f * (samples - 1));
                const s = thinking ? 0.15 : voice(k);
                const drift = Math.sin(f * 7 - t * (thinking ? 2.4 : 1.2) + wsp * 1.6) * (5 + 16 * f);
                const y = cy + (wsp - 1.5) * 6 * (0.4 + f) + drift * (0.4 + s) - s * 28 * Math.sin(f * 9 + wsp);
                if (i === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
            const fade = ctx.createLinearGradient(sx0, 0, sx1, 0);
            fade.addColorStop(0, tint(wsp === 0 ? olive : haze, (0.75 - wsp * 0.12) * a));
            fade.addColorStop(1, tint(haze, 0));
            ctx.strokeStyle = fade;
            ctx.lineWidth = 3.2 - wsp * 0.5;
            ctx.stroke();
        }
    }
}
