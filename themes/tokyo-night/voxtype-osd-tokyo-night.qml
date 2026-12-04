// Tokyo Night's dictation popup: a pane of dark glass traced by a neon tube,
// blue running into violet. Inside, the voice rises as a skyline, the newest
// towers in the middle and older ones out to either side, each mirrored dim
// in the wet street below it. While the words are worked out the towers
// settle and a violet light runs across the roofs, as a train's does.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 150)

    readonly property color violet: "#bb9af7"
    readonly property color cyan: "#7dcfff"

    draw: function (ctx) {
        const w = box.width, h = box.height;
        const t = time, a = appear;
        const x0 = 24, y0 = 24, pw = w - 48, ph = h - 48;
        const street = y0 + ph * 0.66;

        // The dark glass pane, so it reads over any window.
        ctx.beginPath();
        ctx.roundedRect(x0, y0, pw, ph, 6, 6);
        ctx.fillStyle = tint(background, 0.86 * a);
        ctx.fill();

        // The neon tube round it, blue into violet.
        let tube = ctx.createLinearGradient(x0, 0, x0 + pw, 0);
        tube.addColorStop(0, tint(accent, 1));
        tube.addColorStop(1, tint(violet, 1));
        ctx.beginPath();
        ctx.roundedRect(x0, y0, pw, ph, 6, 6);
        light(ctx, tube, 1.4, (0.7 + 0.3 * level) * a);

        // The skyline: towers from the middle out, the newest voice nearest
        // the middle, each a little shorter the older it is.
        const cell = 10, gap = 3;
        const n = Math.floor((pw / 2 - 20) / cell * a);
        const cx = w / 2;
        for (const side of [-1, 1]) {
            for (let j = 0; j < n; j++) {
                const i0 = samples - 1 - j * 2;
                const s = thinking ? 0.12 + 0.06 * Math.sin(j * 1.7) : Math.max(voice(i0), voice(i0 - 1));
                const tall = 3 + (ph * 0.55) * s * (1 - 0.6 * j / Math.max(n, 1));
                const x = cx + side * (j * cell + gap) - (side < 0 ? cell - gap : 0);
                const fade = 1 - j / Math.max(n, 1);
                let g = ctx.createLinearGradient(0, street - tall, 0, street);
                g.addColorStop(0, tint(j % 3 === 0 ? cyan : accent, 0.95 * fade * a));
                g.addColorStop(1, tint(violet, 0.35 * fade * a));
                ctx.fillStyle = g;
                ctx.fillRect(x, street - tall, cell - gap, tall);
                // Its reflection in the wet street, broken by ripples.
                ctx.fillStyle = tint(violet, 0.18 * fade * a);
                for (let k = 0; k < tall * 0.5; k += 3)
                    ctx.fillRect(x + Math.sin(t * 3 + k * 0.4 + j) * 1.2, street + 2 + k, cell - gap, 1.5);
            }
        }

        // The street line.
        ctx.beginPath();
        ctx.moveTo(x0 + 12, street + 0.5);
        ctx.lineTo(x0 + pw - 12, street + 0.5);
        ctx.strokeStyle = tint(accent, 0.35 * a);
        ctx.lineWidth = 1;
        ctx.stroke();

        // Thinking: a violet light runs across the roofs and back.
        if (thinking) {
            const run = 0.5 - 0.5 * Math.cos(t * 2.2);
            const sx = x0 + 16 + (pw - 32) * run;
            ctx.beginPath();
            ctx.moveTo(sx - 30, street - ph * 0.14);
            ctx.lineTo(sx + 30, street - ph * 0.14);
            light(ctx, violet, 2.2, a);
        }
    }
}
