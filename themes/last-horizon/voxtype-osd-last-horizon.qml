// Last Horizon's dictation popup: a pane of smoked glass with the horizon
// across it, a hairline of rose-ash under a band of bronze light. The voice
// breathes on it: the band swells with how loud you speak, and embers lift
// off the line, the newest in the middle and older ones further out, each
// as high as it was loud, cooling as it climbs. While the words are worked
// out the embers settle and one warm glow drifts along the horizon and back.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(600, 150)

    readonly property color bronze: "#dc9e70"
    readonly property color ember: "#ff9a61"

    still: function (ctx) {
        const w = 540, h = 100, x = (box.width - w) / 2, y = (box.height - h) / 2;
        ctx.beginPath();
        ctx.roundedRect(x, y, w, h, 4, 4);
        const body = ctx.createLinearGradient(0, y, 0, y + h);
        body.addColorStop(0, tint(Qt.lighter(background, 1.8), 0.94));
        body.addColorStop(0.7, tint(background, 0.94));
        body.addColorStop(1, tint("#000000", 0.94));
        ctx.fillStyle = body;
        ctx.fill();
        ctx.strokeStyle = tint(accent, 0.3);
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    draw: function (ctx) {
        const t = time, a = appear;
        const cx = box.width / 2, hy = box.height / 2 + 22, half = 250 * a;

        // The band of light over the horizon, swelling with the voice.
        const tall = 14 + 30 * (thinking ? 0.25 : level);
        const band = ctx.createLinearGradient(0, hy - tall, 0, hy);
        band.addColorStop(0, tint(bronze, 0));
        band.addColorStop(1, tint(bronze, 0.4 * a));
        ctx.fillStyle = band;
        ctx.fillRect(cx - half, hy - tall, half * 2, tall);
        // Faded out toward both ends, as the horizon's light is.
        const ends = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
        ends.addColorStop(0, "#00000000");
        ends.addColorStop(0.5, "#ffffffff");
        ends.addColorStop(1, "#00000000");
        ctx.globalCompositeOperation = "destination-in";
        ctx.fillStyle = ends;
        ctx.fillRect(0, 0, box.width, box.height);
        ctx.globalCompositeOperation = "source-over";

        // Thinking: one warm glow drifting along the horizon and back.
        if (thinking) {
            // Flattened along the horizon, as light lies along it.
            const gx = cx + Math.sin(t * 1.4) * half * 0.8;
            ctx.save();
            ctx.translate(gx, hy);
            ctx.scale(1, 0.3);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 70);
            g.addColorStop(0, tint(ember, 0.6 * a));
            g.addColorStop(1, tint(ember, 0));
            ctx.fillStyle = g;
            ctx.fillRect(-70, -70, 140, 140);
            ctx.restore();
        }

        // The horizon itself.
        const line = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
        line.addColorStop(0, tint(accent, 0));
        line.addColorStop(0.5, tint(accent, a));
        line.addColorStop(1, tint(accent, 0));
        ctx.beginPath();
        ctx.moveTo(cx - half, hy);
        ctx.lineTo(cx + half, hy);
        light(ctx, line, 1, 1);

        // The embers: 24 a side, each the voice that many frames back.
        if (!thinking) {
            for (let j = 0; j < 24; j++) {
                const s = Math.max(voice(samples - 1 - j * 4), voice(samples - 3 - j * 4));
                if (s < 0.08) continue;
                const rise = s * 52;
                for (const side of [-1, 1]) {
                    const x = cx + side * (6 + j * 10) * a;
                    const cool = Math.min(1, rise / 52), y = hy - 4 - rise;
                    const c = cool > 0.6 ? accent : ember, alpha = (1 - 0.5 * cool) * a;
                    const halo = ctx.createRadialGradient(x, y, 0, x, y, 6);
                    halo.addColorStop(0, tint(c, 0.45 * alpha));
                    halo.addColorStop(1, tint(c, 0));
                    ctx.fillStyle = halo;
                    ctx.fillRect(x - 6, y - 6, 12, 12);
                    ctx.beginPath();
                    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
                    ctx.fillStyle = tint(c, alpha);
                    ctx.fill();
                }
            }
        }
    }
}
