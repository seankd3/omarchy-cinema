// Solitude's dictation popup: a still pool on a slab of slate, seen low and
// from the side, with soft 6 px corners and stock Solitude's border, slate
// to mist. Each syllable falls into it as a raindrop, and its ripple spreads
// out over the next second and fades; the louder, the wider. While the words
// are worked out the rain stops, and one slow ripple rises from the middle
// each second.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 140)

    readonly property color mist: "#cacccc"
    readonly property color slate: "#798186"

    still: function (ctx) {
        const w = 500, h = 92, x = (box.width - w) / 2, y = (box.height - h) / 2;
        ctx.beginPath();
        ctx.roundedRect(x, y, w, h, 6, 6);
        const body = ctx.createLinearGradient(0, y, 0, y + h);
        body.addColorStop(0, tint(Qt.lighter(background, 1.5), 0.95));
        body.addColorStop(1, tint(background, 0.95));
        ctx.fillStyle = body;
        ctx.fill();
        const edge = ctx.createLinearGradient(x, y, x + h, y + h + w * 0.2);
        edge.addColorStop(0, tint(slate, 0.75));
        edge.addColorStop(1, tint(mist, 0.75));
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    // A ripple at (x, y), `r` across, `alpha` strong: a flattened ring and a
    // fainter one just inside, as light catches a ripple's two faces.
    function ripple(ctx, x, y, r, alpha) {
        if (alpha <= 0.01 || r <= 0.5) return;
        ctx.beginPath();
        ctx.ellipse(x - r, y - r * 0.28, r * 2, r * 0.56);
        light(ctx, mist, 1, alpha);
        if (r > 6) {
            ctx.beginPath();
            ctx.ellipse(x - r * 0.8, y - r * 0.22, r * 1.6, r * 0.44);
            light(ctx, slate, 0.8, alpha * 0.5);
        }
    }

    draw: function (ctx) {
        const t = time, a = appear;
        const cx = box.width / 2, cy = box.height / 2 + 4;

        if (thinking) {
            for (let k = 0; k < 2; k++) {
                const age = (t + k) % 2;
                ripple(ctx, cx, cy, 8 + age * 70, (1 - age / 2) * 0.8 * a);
            }
        } else {
            // A drop for each syllable's peak in the last 1.2 s, where along
            // the pool its time puts it, newest in the middle.
            for (let i = 2; i < samples - 2; i++) {
                const v = voice(i);
                if (v < 0.15 || v < voice(i - 1) || v < voice(i + 1) || v < voice(i - 2) || v < voice(i + 2)) continue;
                const age = (samples - 1 - i) / 100;
                // Seeded by when it fell, so a drop stays where it landed.
                const seed = Math.abs(Math.sin(Math.round((t - age) * 10) * 12.9898) * 43758.5453);
                const x = cx + ((seed - Math.floor(seed)) - 0.5) * 360 * a;
                ripple(ctx, x, cy + ((seed * 7) % 1 - 0.5) * 18, 4 + age * 60 * (0.6 + 0.6 * v), (1 - age / 1.2) * Math.min(1, v * 1.5) * a);
            }
        }

        // The pool's still surface, a fine line of mist light across it.
        const g = ctx.createLinearGradient(cx - 220, 0, cx + 220, 0);
        g.addColorStop(0, tint(mist, 0));
        g.addColorStop(0.5, tint(mist, (0.35 + 0.35 * level) * a));
        g.addColorStop(1, tint(mist, 0));
        ctx.beginPath();
        ctx.moveTo(cx - 220, cy);
        ctx.lineTo(cx + 220, cy);
        light(ctx, g, 0.7, 1);
    }
}
