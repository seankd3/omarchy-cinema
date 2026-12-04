// White's dictation popup: a matte white plate floating on a soft paper
// shadow, edged in a pale hairline. On the left, paper arcs that spread
// outward with the voice, pale to graphite; on the right, the voice as one
// graphite hairline, mirrored about a pale rule, and while transcribing, a
// graphite hairline drawing itself along that rule. No colour.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(540, 128)

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 76, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 40) * (0.5 + 0.5 * a);
        const x0 = (box.width - w) / 2;
        ctx.globalAlpha = a;

        // The plate floats: a contact shadow and a long soft one.
        for (let k = 9; k > 0; k--) {
            const e = k * 2.4;
            ctx.beginPath();
            ctx.roundedRect(x0 - e * 0.6, y0 - e * 0.4 + 9, w + e * 1.2, h + e, 10 + e, 10 + e);
            ctx.fillStyle = "rgba(0,0,0,0.016)";
            ctx.fill();
        }
        ctx.beginPath();
        ctx.roundedRect(x0, y0 + 1.5, w, h, 10, 10);
        ctx.fillStyle = "rgba(0,0,0,0.08)";
        ctx.fill();
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, 10, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#d4d4d4";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Paper arcs spreading from the plate's left edge.
        const ax = x0 + 14, R = 50;
        ctx.save();
        ctx.beginPath();
        ctx.roundedRect(x0 + 1, y0 + 1, R + 10, h - 2, 9, 9);
        ctx.clip();
        const greys = ["#3a3a3a", "#6e6e6e", "#a0a0a0", "#c8c8c8"];
        for (let r = 0; r < 4; r++) {
            const phase = ((thinking ? t * 0.6 : t * 0.35) + r / 4) % 1;
            const rr = 8 + phase * (R - 8) * (0.55 + 0.45 * (thinking ? 1 : Math.min(1, v * 1.8 + 0.2)));
            ctx.beginPath();
            ctx.arc(ax, cy, rr, -Math.PI / 2, Math.PI / 2);
            ctx.strokeStyle = greys[Math.min(3, Math.floor(phase * 4))];
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
        ctx.restore();

        // The graphite hairline.
        const left = ax + R + 16, right = x0 + w - 24;
        ctx.beginPath();
        ctx.moveTo(left, cy + 0.5);
        ctx.lineTo(right, cy + 0.5);
        ctx.strokeStyle = "#dcdcdc";
        ctx.lineWidth = 1;
        ctx.stroke();
        const n = 100, dx = (right - left) / (n - 1);
        for (const sign of [-1, 1]) {
            ctx.beginPath();
            for (let j = 0; j < n; j++) {
                const at = samples - 1 - Math.floor(j * 1.1);
                const s = thinking ? 0 : (voice(at) + voice(at - 1)) / 2;
                const y = cy + sign * (0.5 + 24 * s * Math.sin(Math.PI * j / (n - 1)));
                if (j === 0) ctx.moveTo(left, y);
                else ctx.lineTo(left + j * dx, y);
            }
            ctx.strokeStyle = "#1f1f1f";
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
        if (thinking) {
            const drawn = (t * 0.5) % 1;
            ctx.beginPath();
            ctx.moveTo(left, cy + 0.5);
            ctx.lineTo(left + drawn * (right - left), cy + 0.5);
            ctx.strokeStyle = "#1f1f1f";
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }
}
