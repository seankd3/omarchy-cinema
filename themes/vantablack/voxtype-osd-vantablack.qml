// Vantablack's dictation popup: a well of black with nothing in it but the
// light the voice casts. A razor ring of silver lies in the dark, and the
// last second of voice bends it outward round its circle, newest at the top,
// as a caustic bends in a black cup. Either side a thin line of light runs
// out level and fades. While the words are worked out the ring lies still
// and a single glint circles it, as on the focused window's rim.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(520, 170)

    readonly property color silver: "#e2e3e6"
    readonly property color graphite: "#5c5d60"

    still: function (ctx) {
        const cx = box.width / 2, cy = box.height / 2;
        // The well: black, its edge lost in the dark.
        const well = ctx.createRadialGradient(cx, cy, 20, cx, cy, 84);
        well.addColorStop(0, tint("#000000", 0.96));
        well.addColorStop(0.8, tint("#000000", 0.9));
        well.addColorStop(1, tint("#000000", 0));
        ctx.fillStyle = well;
        ctx.beginPath();
        ctx.arc(cx, cy, 84, 0, Math.PI * 2);
        ctx.fill();
    }

    draw: function (ctx) {
        const cx = box.width / 2, cy = box.height / 2;
        const t = time, a = appear, tau = Math.PI * 2;
        const R = 46 * (0.7 + 0.3 * a);

        // The ring, bent by the voice: 96 points round it, each the voice
        // that many frames back, mirrored left and right from the top.
        ctx.beginPath();
        const n = 96;
        for (let i = 0; i <= n; i++) {
            const u = i / n;
            const k = Math.round(Math.min(u, 1 - u) * 2 * (samples - 1));
            const s = thinking ? 0 : voice(samples - 1 - k);
            const r = R + s * 18 * (1 - Math.min(u, 1 - u));
            const ang = -Math.PI / 2 + u * tau;
            const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        light(ctx, silver, 1.1, (0.55 + 0.45 * level) * a);

        // A fainter graphite ring inside it, the fold's soft side.
        ctx.beginPath();
        ctx.arc(cx, cy, R - 5, 0, tau);
        light(ctx, graphite, 0.8, 0.5 * a);

        // Thinking: one glint circles the ring with a short tail.
        if (thinking) {
            const g = -Math.PI / 2 + ((t / 1.6) % 1) * tau;
            ctx.beginPath();
            ctx.arc(cx, cy, R, g - 0.7, g);
            const tail = ctx.createLinearGradient(cx + Math.cos(g - 0.7) * R, cy + Math.sin(g - 0.7) * R, cx + Math.cos(g) * R, cy + Math.sin(g) * R);
            tail.addColorStop(0, tint(silver, 0));
            tail.addColorStop(1, tint(silver, a));
            light(ctx, tail, 1.8, 1);
        }

        // The level lines either side, running out to the voice's reach.
        const reach = (60 + 150 * (thinking ? 0.3 : level)) * a;
        for (const side of [-1, 1]) {
            const x0 = cx + side * (R + 22);
            const g = ctx.createLinearGradient(x0, 0, x0 + side * reach, 0);
            g.addColorStop(0, tint(silver, 0.8 * a));
            g.addColorStop(1, tint(silver, 0));
            ctx.beginPath();
            ctx.moveTo(x0, cy);
            ctx.lineTo(x0 + side * reach, cy);
            light(ctx, g, 0.8, 1);
        }
    }
}
