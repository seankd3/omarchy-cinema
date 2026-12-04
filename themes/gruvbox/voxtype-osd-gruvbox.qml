// Gruvbox's dictation popup: a VU meter in a warm studio. A cream scale on a
// dark panel, its last stretch in red, and an amber needle swinging with the
// voice, damped as a real one is; the voice runs out either side as a strip
// of amber tape. While the words are worked out the needle rests and three
// valves glow and fade in turn.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 160)

    readonly property color cream: "#ebdbb2"
    readonly property color amber: "#d8a657"
    readonly property color orange: "#e78a4e"
    readonly property color red: "#ea6962"
    property real needle: 0

    draw: function (ctx) {
        const w = box.width, h = box.height;
        const t = time, a = appear;
        const cx = w / 2, pivot = h - 34;
        const R = 74;

        // The panel, so it reads over any window: a squared plate with a
        // bevel lit from the top left.
        const x0 = 24, y0 = 18, pw = w - 48, ph = h - 36;
        ctx.fillStyle = tint(background, 0.9 * a);
        ctx.fillRect(x0, y0, pw, ph);
        ctx.strokeStyle = tint(cream, 0.28 * a);
        ctx.lineWidth = 1;
        ctx.strokeRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1);

        // The scale: an arc of ticks, the last fifth red.
        const from = Math.PI * 1.18, to = Math.PI * 1.82;
        for (let i = 0; i <= 20; i++) {
            const th = from + (to - from) * i / 20;
            const long = i % 5 === 0;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(th) * R, pivot + Math.sin(th) * R);
            ctx.lineTo(cx + Math.cos(th) * (R - (long ? 10 : 5)), pivot + Math.sin(th) * (R - (long ? 10 : 5)));
            ctx.strokeStyle = tint(i >= 16 ? red : cream, (long ? 0.85 : 0.5) * a);
            ctx.lineWidth = long ? 1.6 : 1;
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, pivot, R + 3, from, to);
        ctx.strokeStyle = tint(cream, 0.35 * a);
        ctx.lineWidth = 1;
        ctx.stroke();

        // The needle: it eases toward the voice, as a damped coil does.
        osd.needle += ((thinking ? 0 : level) - osd.needle) * 0.12;
        const th = from + (to - from) * Math.min(osd.needle * 1.1, 1);
        ctx.beginPath();
        ctx.moveTo(cx, pivot);
        ctx.lineTo(cx + Math.cos(th) * (R - 2), pivot + Math.sin(th) * (R - 2));
        light(ctx, amber, 1.8, a);
        ctx.beginPath();
        ctx.arc(cx, pivot, 4, 0, Math.PI * 2);
        ctx.fillStyle = tint(cream, 0.8 * a);
        ctx.fill();

        // The tape either side: amber bars, newest at the meter.
        const step = 6;
        const inner = R + 22, n = Math.max(0, Math.floor((pw / 2 - inner - 14) / step * a));
        for (const side of [-1, 1]) {
            for (let j = 0; j < n; j++) {
                const i0 = samples - 1 - j * 2;
                const s = thinking ? 0 : Math.max(voice(i0), voice(i0 - 1));
                const bh = 2 + 26 * s * (1 - 0.5 * j / Math.max(n, 1));
                const x = cx + side * (inner + j * step);
                ctx.fillStyle = tint(s > 0.8 ? orange : amber, (0.85 - 0.6 * j / Math.max(n, 1)) * a);
                ctx.fillRect(x - 1.5, pivot - 30 - bh / 2, 3, bh);
            }
        }

        // Thinking: three valves glow in turn below the scale.
        if (thinking) {
            for (let k = 0; k < 3; k++) {
                const glow = 0.5 + 0.5 * Math.sin(t * 3 - k * 2.1);
                const vx = cx + (k - 1) * 22, vy = pivot - 26;
                let g = ctx.createRadialGradient(vx, vy, 0, vx, vy, 10);
                g.addColorStop(0, tint(orange, (0.3 + 0.7 * glow) * a));
                g.addColorStop(1, tint(orange, 0));
                ctx.fillStyle = g;
                ctx.fillRect(vx - 10, vy - 10, 20, 20);
            }
        }
    }
}
