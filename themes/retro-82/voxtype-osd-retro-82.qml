// Retro 82's dictation popup: a cassette at dusk. Its two reels turn as the
// tape takes your voice, faster as you speak up, and the voice runs out
// either side of it as a waveform, amber over its teal echo. While the words
// are worked out the reels spin up as if rewinding and a light runs along
// the label's stripes.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(640, 160)

    readonly property color teal: "#3f8f8a"
    readonly property color ember: "#f85525"
    readonly property rect shell: Qt.rect(box.width / 2 - 120, box.height / 2 - 58, 240, 116)

    property real spin: 0
    property real lastTime: 0

    // The cassette: a dark shell with notched lower corners, its label's
    // three stripes, and the window the reels sit in.
    still: function (ctx) {
        const s = shell, x = s.x, y = s.y, w = s.width, h = s.height;
        ctx.beginPath();
        ctx.moveTo(x + 6, y);
        ctx.lineTo(x + w - 6, y);
        ctx.lineTo(x + w, y + 6);
        ctx.lineTo(x + w, y + h - 6);
        ctx.lineTo(x + w - 6, y + h);
        ctx.lineTo(x + w - 46, y + h);
        ctx.lineTo(x + w - 56, y + h - 16);
        ctx.lineTo(x + 56, y + h - 16);
        ctx.lineTo(x + 46, y + h);
        ctx.lineTo(x + 6, y + h);
        ctx.lineTo(x, y + h - 6);
        ctx.lineTo(x, y + 6);
        ctx.closePath();
        ctx.fillStyle = tint(background, 0.94);
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = tint(accent, 0.75);
        ctx.stroke();
        const stripes = [accent, ember, teal];
        for (let i = 0; i < 3; i++) {
            ctx.fillStyle = tint(stripes[i], 0.8);
            ctx.fillRect(x + 14, y + 12 + i * 6, w - 28, 3);
        }
        ctx.beginPath();
        ctx.roundedRect(x + 40, y + 38, w - 80, 44, 4, 4);
        ctx.fillStyle = tint("#000000", 0.35);
        ctx.fill();
        ctx.strokeStyle = tint(teal, 0.9);
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    draw: function (ctx) {
        const t = time, a = appear, v = level, tau = Math.PI * 2;
        const s = shell, cx = box.width / 2, cy = s.y + 60;
        spin += (t - lastTime) * (thinking ? 14 : 1.2 + 6 * v);
        lastTime = t;

        // The reels: a hub ring and six teeth each, and the tape wound on
        // them, the left one fuller.
        for (const [side, wound] of [[-1, 20], [1, 14]]) {
            const rx = cx + side * 52;
            ctx.beginPath();
            ctx.arc(rx, cy, wound, 0, tau);
            ctx.fillStyle = tint("#2a1608", 0.9 * a);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(rx, cy, 9, 0, tau);
            light(ctx, foreground, 1.4, a);
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
                const th = spin * side + k * tau / 6;
                ctx.moveTo(rx + Math.cos(th) * 4, cy + Math.sin(th) * 4);
                ctx.lineTo(rx + Math.cos(th) * 9, cy + Math.sin(th) * 9);
            }
            light(ctx, accent, 1.4, a);
        }

        // Thinking: a light runs along the label's stripes.
        if (thinking) {
            const run = s.x + 14 + ((t * 0.9) % 1) * (s.width - 28);
            let g = ctx.createLinearGradient(run - 30, 0, run + 30, 0);
            g.addColorStop(0, tint(foreground, 0));
            g.addColorStop(0.5, tint(foreground, 0.7 * a));
            g.addColorStop(1, tint(foreground, 0));
            ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = g;
            ctx.fillRect(run - 30, s.y + 12, 60, 15);
            ctx.globalCompositeOperation = "source-over";
        }

        // The voice either side: the newest at the cassette, older further
        // out, amber over a teal echo three pixels lower, fading at its tail.
        const reach = (cx - s.width / 2 - 24) * a;
        const step = 4;
        const n = Math.floor(reach / step);
        for (const side of [-1, 1]) {
            const x0 = cx + side * (s.width / 2 + 10);
            for (const [ink, dy, alpha] of [[teal, 3, 0.7], [accent, 0, 1]]) {
                let g = ctx.createLinearGradient(x0, 0, x0 + side * n * step, 0);
                g.addColorStop(0, tint(ink, alpha * a));
                g.addColorStop(1, tint(ink, 0));
                ctx.beginPath();
                for (let j = 0; j <= n; j++) {
                    const sv = thinking ? 0.05 : voice(samples - 1 - j);
                    const y = cy - 6 + dy + Math.sin(j * 1.3 + t * 9) * (2 + 26 * sv);
                    const x = x0 + side * j * step;
                    if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                light(ctx, g, 1.5, 1);
            }
        }
    }
}
