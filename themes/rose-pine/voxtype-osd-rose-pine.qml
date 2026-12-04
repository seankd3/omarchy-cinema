// Rosé Pine's dictation popup: a pill of morning mist, parchment warming to
// rose. On the left, a dawn flower whose five petals, rose, iris, foam, gold
// and love, open with the voice and turn slowly while transcribing; on the
// right, the voice as a soft ribbon of dawn light running foam to iris to
// rose.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 128)

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 84, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 36) * (0.4 + 0.6 * a);
        const x0 = (box.width - w) / 2;
        const petals = ["#d7827e", "#907aa9", "#56949f", "#ea9d34", "#b4637a"];
        ctx.globalAlpha = a;

        // A diffuse lilac shadow, then the mist.
        for (let k = 8; k > 0; k--) {
            const e = k * 2.6;
            ctx.beginPath();
            ctx.roundedRect(x0 - e, y0 - e + 8, w + 2 * e, h + 2 * e, h / 2 + e, h / 2 + e);
            ctx.fillStyle = tint("#575279", 0.022);
            ctx.fill();
        }
        let mist = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
        mist.addColorStop(0, "#fffaf3");
        mist.addColorStop(0.6, "#faf4ed");
        mist.addColorStop(1, "#f4e2dc");
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, h / 2, h / 2);
        ctx.fillStyle = mist;
        ctx.fill();
        ctx.strokeStyle = "#cecacd";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // The dawn flower.
        const fx = x0 + h / 2, fy = cy;
        const open = thinking ? 0.55 : 0.35 + 0.65 * v;
        const spin = thinking ? t * 0.9 : Math.sin(t * 0.6) * 0.08;
        for (let p = 0; p < 5; p++) {
            const ang = spin + p * tau / 5 - Math.PI / 2;
            const len = 13 + 14 * open;
            ctx.save();
            ctx.translate(fx + Math.cos(ang) * len * 0.55, fy + Math.sin(ang) * len * 0.55);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.ellipse(-len * 0.55, -6, len * 1.1, 12, 0, 0, tau);
            ctx.fillStyle = tint(petals[p], 0.55);
            ctx.fill();
            ctx.strokeStyle = tint(petals[p], 0.9);
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(fx, fy, 5, 0, tau);
        ctx.fillStyle = "#ea9d34";
        ctx.fill();

        // The ribbon of dawn light.
        const left = fx + 40, right = x0 + w - h / 2 + 8;
        const n = 90, dx = (right - left) / (n - 1);
        const amp = [];
        for (let j = 0; j < n; j++) {
            const at = samples - 1 - Math.floor(j * 1.2);
            const s = thinking ? 0.06 + 0.04 * Math.sin(t * 4 - j * 0.2) : (voice(at) + voice(at - 1)) / 2;
            const ends = Math.sin(Math.PI * j / (n - 1));
            amp.push((2 + 26 * s) * ends);
        }
        let light = ctx.createLinearGradient(left, 0, right, 0);
        light.addColorStop(0, "#56949f");
        light.addColorStop(0.5, "#907aa9");
        light.addColorStop(1, "#d7827e");
        ctx.beginPath();
        ctx.moveTo(left, cy);
        for (let j = 0; j < n; j++) ctx.lineTo(left + j * dx, cy - amp[j]);
        for (let j = n - 1; j >= 0; j--) ctx.lineTo(left + j * dx, cy + amp[j]);
        ctx.closePath();
        ctx.globalAlpha = a * 0.35;
        ctx.fillStyle = light;
        ctx.fill();
        ctx.globalAlpha = a;
        ctx.strokeStyle = light;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
    }
}
