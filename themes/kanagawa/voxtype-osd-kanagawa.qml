// Kanagawa's dictation popup: an indigo lacquer panel edged in one paper-gold
// hairline, holding the voice as a woodblock wave: three ink contours cut
// one inside another, the outermost crested in gold and flecked with foam
// where the voice peaks. While the words are worked out the sea lies calm
// and an enso is brushed round, over and over.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(580, 140)

    readonly property color lacquer: "#16161d"
    readonly property color wave: "#2d4f67"
    readonly property color foam: "#7fb4ca"
    readonly property color carp: "#e6c384"

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 88, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 40) * (0.4 + 0.6 * a);
        const x0 = (box.width - w) / 2;
        const r = 6;

        // The lacquer panel, deep at its foot, with one gold hairline.
        ctx.globalAlpha = a;
        for (let k = 5; k > 0; k--) {
            const e = k * 2.5;
            ctx.beginPath();
            ctx.roundedRect(x0 - e, y0 - e + 4, w + 2 * e, h + 2 * e, r + e, r + e);
            ctx.fillStyle = tint("#000000", 0.06);
            ctx.fill();
        }
        const body = ctx.createLinearGradient(0, y0, 0, y0 + h);
        body.addColorStop(0, tint(background, 0.97));
        body.addColorStop(1, tint(lacquer, 0.97));
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, r, r);
        ctx.fillStyle = body;
        ctx.fill();
        ctx.beginPath();
        ctx.roundedRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1, r, r);
        ctx.strokeStyle = tint(accent, 0.55 + 0.35 * v);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // The wave: the voice's last second across the panel, oldest at the
        // left, smoothed into a swell; three contours below its crest.
        const left = x0 + 24, right = x0 + w - 24;
        const n = 48;
        const crest = [];
        for (let i = 0; i <= n; i++) {
            const k = samples - 1 - Math.floor((n - i) * (samples - 1) / n);
            const s = thinking ? 0 : (voice(k) + voice(Math.max(k - 1, 0)) + voice(Math.max(k - 2, 0))) / 3;
            const calm = Math.sin(i / n * tau * 2 + t * 1.4) * 3;
            crest.push(cy + 10 - s * 34 * a + calm);
        }
        for (let c = 2; c >= 0; c--) {
            ctx.beginPath();
            for (let i = 0; i <= n; i++) {
                const x = left + (right - left) * i / n;
                const y = crest[i] + c * 7 + Math.sin(i * 0.5 + c) * 0.6;
                if (i === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
            ctx.strokeStyle = c === 0 ? tint(accent, 0.9 * a) : tint(c === 1 ? foam : wave, (c === 1 ? 0.7 : 0.9) * a);
            ctx.lineWidth = c === 0 ? 1.8 : 1.4;
            ctx.stroke();
        }

        // Foam where the crest climbs highest.
        for (let i = 1; i < n; i++) {
            const lift = crest[i - 1] - crest[i];
            if (crest[i] < cy - 4 && lift > 0.5) {
                const x = left + (right - left) * i / n;
                for (let f = 0; f < 3; f++) {
                    ctx.beginPath();
                    ctx.arc(x + (f - 1) * 3, crest[i] - 5 - f * 3.5, 1.2 + 0.4 * (2 - f), 0, tau);
                    ctx.fillStyle = tint(accent, (0.85 - f * 0.2) * a);
                    ctx.fill();
                }
            }
        }

        // Thinking: an enso brushed round, thick where the brush lands and
        // dry where it lifts.
        if (thinking) {
            const ex = x0 + w / 2, ey = cy, er = 26;
            const p = (t * 0.7) % 1;
            const start = -Math.PI / 2 + 0.3;
            const steps = 40;
            for (let i = 0; i < steps * p; i++) {
                const a0 = start + tau * 0.9 * i / steps;
                const a1 = start + tau * 0.9 * (i + 1) / steps;
                ctx.beginPath();
                ctx.arc(ex, ey, er, a0, a1);
                ctx.strokeStyle = tint(carp, (0.95 - 0.5 * i / steps) * a);
                ctx.lineWidth = 5.5 - 4 * i / steps;
                ctx.stroke();
            }
        }
    }
}
