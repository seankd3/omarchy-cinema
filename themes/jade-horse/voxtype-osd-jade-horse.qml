// Jade Horse's dictation popup: a tablet of deep carved jade with a bi disc
// set in it, the jade ring glowing from within as the voice rises, and the
// voice itself carved as a row of grooves lit jade green from inside the
// stone. While the words are worked out, light travels round the ring and
// ripples along the grooves.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 140)

    readonly property color stone: "#0f1e19"
    readonly property color celadon: "#8bcbb1"
    readonly property color pale: "#c7e6d6"
    readonly property color vein: "#64887b"

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 92, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const x0 = 20, w = box.width - 40;

        // The tablet: deep jade, paler toward its lit top edge, its carved
        // bevel catching the light above and falling into shade below.
        ctx.globalAlpha = a;
        const body = ctx.createLinearGradient(0, y0, 0, y0 + h);
        body.addColorStop(0, tint("#1f3a30", 0.97));
        body.addColorStop(1, tint(stone, 0.97));
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, 12, 12);
        ctx.fillStyle = body;
        ctx.fill();
        ctx.beginPath();
        ctx.roundedRect(x0 + 1.5, y0 + 1.5, w - 3, h - 3, 11, 11);
        const bevel = ctx.createLinearGradient(0, y0, 0, y0 + h);
        bevel.addColorStop(0, tint(pale, 0.45));
        bevel.addColorStop(0.5, tint(celadon, 0.12));
        bevel.addColorStop(1, tint("#000000", 0.35));
        ctx.strokeStyle = bevel;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Two mineral veins wandering through the stone.
        ctx.save();
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, 12, 12);
        ctx.clip();
        const veins = [[0.05, 0.2, 0.35, 0.9, 0.6, 0.1, 0.95, 0.7], [0.2, 1.0, 0.45, 0.4, 0.7, 0.9, 0.9, 0.0]];
        for (const l of veins) {
            ctx.beginPath();
            ctx.moveTo(x0 + l[0] * w, y0 + l[1] * h);
            ctx.bezierCurveTo(x0 + l[2] * w, y0 + l[3] * h, x0 + l[4] * w, y0 + l[5] * h, x0 + l[6] * w, y0 + l[7] * h);
            ctx.strokeStyle = tint(vein, 0.30);
            ctx.lineWidth = 1;
            ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = 1;

        // The bi disc: a jade ring glowing from within with the voice.
        const bx = x0 + 52, R = 28;
        const glow = ctx.createRadialGradient(bx, cy, R * 0.3, bx, cy, R * 1.6);
        glow.addColorStop(0, tint(celadon, (0.15 + 0.45 * v) * a));
        glow.addColorStop(1, tint(celadon, 0));
        ctx.beginPath();
        ctx.arc(bx, cy, R * 1.6, 0, tau);
        ctx.fillStyle = glow;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx, cy, R * 0.71, 0, tau);
        const ring = ctx.createLinearGradient(bx - R, cy - R, bx + R, cy + R);
        ring.addColorStop(0, tint(pale, (0.55 + 0.35 * v) * a));
        ring.addColorStop(1, tint(celadon, (0.35 + 0.35 * v) * a));
        ctx.strokeStyle = ring;
        ctx.lineWidth = R * 0.58;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx, cy, R * 0.42, 0, tau);
        ctx.strokeStyle = tint("#000000", 0.35 * a);
        ctx.lineWidth = 1;
        ctx.stroke();
        if (thinking) {
            const s0 = t * 2.4;
            ctx.beginPath();
            ctx.arc(bx, cy, R * 0.71, s0, s0 + 1.2);
            light(ctx, pale, 3, a);
        }

        // The grooves: the voice's last second, oldest at the left, each a
        // slot carved into the jade and lit from inside it.
        const gx0 = bx + R + 26, gx1 = x0 + w - 22;
        const n = 30;
        const pitch = (gx1 - gx0) / n;
        for (let i = 0; i < n; i++) {
            const k = samples - 1 - Math.floor((n - 1 - i) * (samples - 1) / (n - 1));
            const s = thinking ? 0.18 + 0.14 * Math.max(0, Math.sin(t * 5 - i * 0.4)) : Math.max(voice(k), voice(Math.max(k - 1, 0)));
            const gh = (8 + 54 * s) * a;
            const x = gx0 + i * pitch + pitch * 0.2;
            const gw = pitch * 0.6;
            ctx.beginPath();
            ctx.roundedRect(x, cy - gh / 2, gw, gh, gw / 2, gw / 2);
            ctx.fillStyle = tint("#000000", 0.35 * a);
            ctx.fill();
            ctx.beginPath();
            ctx.roundedRect(x + 1, cy - gh / 2 + 1, gw - 2, gh - 2, gw / 2 - 1, gw / 2 - 1);
            ctx.fillStyle = tint(celadon, (0.35 + 0.6 * s) * a);
            ctx.fill();
        }
    }
}
