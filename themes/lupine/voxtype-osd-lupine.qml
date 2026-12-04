// Lupine's dictation popup: a white Swiss panel, square-cornered, ruled in
// neutral grey. On the left, a cobalt square that fills from its foot with
// the voice; on the right, the voice as a row of crisp cobalt bars standing
// on a black baseline, and while transcribing, a cobalt block sweeping
// along that baseline.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(540, 112)

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const h = 68, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 32) * (0.6 + 0.4 * a);
        const x0 = (box.width - w) / 2;
        ctx.globalAlpha = a;

        // A short, crisp cast shadow and the panel.
        ctx.fillStyle = tint("#3264eb", 0.10);
        ctx.fillRect(x0 + 4, y0 + 5, w, h);
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, 4, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#bdbdbd";
        ctx.lineWidth = 1;
        ctx.stroke();

        // The level square.
        const s = 28, sx = x0 + 22, sy = cy - s / 2;
        ctx.strokeStyle = "#3264eb";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx + 0.75, sy + 0.75, s - 1.5, s - 1.5);
        const fill = thinking ? 0.5 + 0.5 * Math.sin(t * 4) : Math.min(1, v * 1.6);
        ctx.fillStyle = "#3264eb";
        ctx.fillRect(sx + 4, sy + 4 + (s - 8) * (1 - fill), s - 8, (s - 8) * fill);

        // The bars on their baseline.
        const left = sx + s + 22, right = x0 + w - 22, base = cy + 16;
        const bars = 44, step = (right - left) / bars, bw = Math.max(2, step * 0.5);
        for (let j = 0; j < bars; j++) {
            const at = samples - bars * 2 + j * 2;
            const lvl = thinking ? 0.05 : Math.max(voice(at), voice(at + 1));
            const bh = 2 + 34 * lvl;
            ctx.fillStyle = "#3264eb";
            ctx.fillRect(left + j * step, base - bh, bw, bh);
        }
        ctx.fillStyle = "#212121";
        ctx.fillRect(left, base, right - left, 1);
        if (thinking) {
            const sweep = (t * 0.7) % 1;
            ctx.fillStyle = "#3264eb";
            ctx.fillRect(left + sweep * (right - left - 40), base - 4, 40, 3);
        }
        ctx.globalAlpha = 1;
    }
}
