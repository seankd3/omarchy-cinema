// Ristretto's dictation popup: a warm espresso pill with a cup seen from
// above on its left, its crema ring brightening with the voice, and the
// voice rising off it as ribbons of steam in roasted peach. While the words
// are worked out a spoon stirs the crema round.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 140)

    readonly property color roast: "#181414"
    readonly property color crema: "#c08a5e"
    readonly property color foam: "#e8d2bf"
    readonly property color brown: "#5a4842"

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 86, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 40) * (0.4 + 0.6 * a);
        const x0 = (box.width - w) / 2;

        // The pill: warm espresso, a crema glint along its top and a peach
        // rim warming with the voice.
        ctx.globalAlpha = a;
        for (let k = 6; k > 0; k--) {
            const e = k * 2.5;
            ctx.beginPath();
            ctx.roundedRect(x0 - e, y0 - e + 5, w + 2 * e, h + 2 * e, h / 2 + e, h / 2 + e);
            ctx.fillStyle = tint("#000000", 0.05);
            ctx.fill();
        }
        const body = ctx.createLinearGradient(0, y0, 0, y0 + h);
        body.addColorStop(0, tint("#3d2f2a", 0.97));
        body.addColorStop(1, tint(roast, 0.97));
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, h / 2, h / 2);
        ctx.fillStyle = body;
        ctx.fill();
        ctx.beginPath();
        ctx.roundedRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1, h / 2, h / 2);
        ctx.strokeStyle = tint(accent, 0.35 + 0.5 * v);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // The cup from above: saucer rim, espresso, and its ring of crema.
        const cx = x0 + h / 2 + 4, R = 27;
        ctx.beginPath();
        ctx.arc(cx, cy, R + 5, 0, tau);
        ctx.strokeStyle = tint(foam, 0.30 * a);
        ctx.lineWidth = 2;
        ctx.stroke();
        const cup = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        cup.addColorStop(0, tint("#2a1a14", a));
        cup.addColorStop(0.65, tint("#4a2c1e", a));
        cup.addColorStop(1, tint(crema, (0.55 + 0.4 * v) * a));
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, tau);
        ctx.fillStyle = cup;
        ctx.fill();
        // A swirl of crema, turned by the spoon while thinking.
        const turn = thinking ? t * 3 : t * 0.3;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
            const f = i / 40;
            const ang = turn + f * tau * 1.4;
            const rr = R * (0.15 + 0.65 * f);
            const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
            if (i === 0)
                ctx.moveTo(x, y);
            else
                ctx.lineTo(x, y);
        }
        ctx.strokeStyle = tint(foam, 0.45 * a);
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Steam: ribbons rising and drifting right off the cup, each the
        // voice at its age, the newest nearest the cup.
        const sx0 = cx + R + 16, sx1 = x0 + w - h / 2;
        const n = 46;
        for (let r = 0; r < 3; r++) {
            ctx.beginPath();
            for (let i = 0; i <= n; i++) {
                const f = i / n;
                const k = samples - 1 - Math.floor(f * (samples - 1));
                const s = thinking ? 0.12 : voice(k);
                const x = sx0 + (sx1 - sx0) * f;
                const rise = Math.sin(f * 10 - t * 2 + r * 2.1) * (3 + 6 * f);
                const y = cy + (r - 1) * 8 + rise - s * 26 * Math.sin(f * 14 + r);
                if (i === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
            const fade = ctx.createLinearGradient(sx0, 0, sx1, 0);
            fade.addColorStop(0, tint(r === 1 ? accent : foam, (0.85 - r * 0.15) * a));
            fade.addColorStop(1, tint(foam, 0.05 * a));
            light(ctx, fade, 1.8 - r * 0.3, 0.9);
        }
    }
}
