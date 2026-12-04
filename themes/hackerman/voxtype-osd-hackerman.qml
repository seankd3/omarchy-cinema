// Hackerman's dictation popup: a scope on the bench. Over a faint graticule
// the voice of the last second and a half runs as a phosphor trace, a carrier
// swelling with how loud you are, the newest at the right, with the trace
// before it still fading on the glass. While the words are worked out the
// trace falls flat and a packet runs along it, out and back.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(600, 150)

    readonly property color cyan: "#7cf8f7"
    readonly property rect pane: Qt.rect(30, 20, box.width - 60, box.height - 40)
    property var ghost: []

    // The scope's glass: a dark pane, a graticule of faint lines every 30 px
    // with a dotted centre line, and crop marks at its corners.
    still: function (ctx) {
        const p = pane;
        ctx.fillStyle = tint(background, 0.92);
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.lineWidth = 1;
        ctx.strokeStyle = tint(accent, 0.08);
        ctx.beginPath();
        for (let x = p.x + 30; x < p.x + p.width; x += 30) {
            ctx.moveTo(x + 0.5, p.y);
            ctx.lineTo(x + 0.5, p.y + p.height);
        }
        for (let y = p.y + 25; y < p.y + p.height; y += 25) {
            ctx.moveTo(p.x, y + 0.5);
            ctx.lineTo(p.x + p.width, y + 0.5);
        }
        ctx.stroke();
        ctx.fillStyle = tint(accent, 0.35);
        for (let x = p.x + 4; x < p.x + p.width; x += 6)
            ctx.fillRect(x, p.y + p.height / 2, 1.5, 1);
        ctx.strokeStyle = tint(accent, 0.8);
        ctx.beginPath();
        for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            const x = p.x + sx * p.width, y = p.y + sy * p.height;
            const dx = sx ? 1 : -1, dy = sy ? 1 : -1;
            ctx.moveTo(x + dx * 4, y + 0.5 * dy);
            ctx.lineTo(x + dx * 12, y + 0.5 * dy);
            ctx.moveTo(x + 0.5 * dx, y + dy * 4);
            ctx.lineTo(x + 0.5 * dx, y + dy * 12);
        }
        ctx.stroke();
    }

    draw: function (ctx) {
        const p = pane, t = time, a = appear;
        const cy = p.y + p.height / 2;
        const n = 150, w = p.width - 20;

        // The trace: a carrier whose swing is the voice at that point of the
        // last 1.2 s, eased in at both ends of the pane.
        const points = [];
        for (let i = 0; i <= n; i++) {
            const f = i / n;
            const age = Math.floor((1 - f) * (samples - 1));
            const env = thinking ? 0 : voice(samples - 1 - age);
            const edge = Math.sin(Math.PI * f);
            const y = cy - Math.sin(f * 88 - t * 22) * (1.5 + 38 * env) * edge;
            points.push([p.x + 10 + f * w * a, y]);
        }

        // Persistence: the last trace, dimmer, still on the glass.
        if (ghost.length) {
            ctx.beginPath();
            ghost.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
            light(ctx, cyan, 1.2, 0.25 * a);
        }
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        light(ctx, accent, 1.6, a);
        if (Math.floor(t * 30) % 3 === 0)
            ghost = points;

        // Thinking: a packet runs out along the flat trace and back.
        if (thinking) {
            const f = 0.5 - 0.5 * Math.cos(t * 3);
            const x = p.x + 10 + f * w;
            let g = ctx.createRadialGradient(x, cy, 0, x, cy, 18);
            g.addColorStop(0, tint("#ffffff", 0.9 * a));
            g.addColorStop(0.3, tint(accent, 0.6 * a));
            g.addColorStop(1, tint(accent, 0));
            ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = g;
            ctx.fillRect(x - 18, cy - 18, 36, 36);
            ctx.globalCompositeOperation = "source-over";
        }
    }
}
