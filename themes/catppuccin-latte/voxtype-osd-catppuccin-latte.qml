// Catppuccin Latte's dictation popup: a café-cream porcelain pill with a
// soft lavender shadow. On the left, a latte seen from above, its foam rings
// rippling out with the voice and stirring round while transcribing; on the
// right, the voice as the backdrop's stacked pastel layers, peach over pink
// over lavender over sky, each a little later than the one above.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 128)

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 82, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 36) * (0.4 + 0.6 * a);
        const x0 = (box.width - w) / 2;
        const layers = ["#fe640b", "#ea76cb", "#7287fd", "#04a5e5"];
        ctx.globalAlpha = a;

        // A soft lavender shadow under the porcelain.
        for (let k = 7; k > 0; k--) {
            const e = k * 2.2;
            ctx.beginPath();
            ctx.roundedRect(x0 - e, y0 - e + 6, w + 2 * e, h + 2 * e, h / 2 + e, h / 2 + e);
            ctx.fillStyle = tint("#7287fd", 0.028);
            ctx.fill();
        }

        // Café-cream porcelain, lit from above, with a bright lip.
        let body = ctx.createLinearGradient(0, y0, 0, y0 + h);
        body.addColorStop(0, "#fbfbfd");
        body.addColorStop(1, "#e9ebf1");
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, h / 2, h / 2);
        ctx.fillStyle = body;
        ctx.fill();
        ctx.strokeStyle = "#acb0be";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.roundedRect(x0 + 2, y0 + 2, w - 4, h - 4, h / 2 - 2, h / 2 - 2);
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // The cup: a porcelain rim round warm latte, foam rings rippling out.
        const cx = x0 + h / 2, R = 28;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, tau);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#9ca0b0";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, R - 5, 0, tau);
        ctx.fillStyle = "#e6c7b0";
        ctx.fill();
        for (let r = 0; r < 3; r++) {
            const phase = thinking ? (t * 0.8 + r / 3) % 1 : (t * 0.9 + r / 3) % 1;
            const rr = 3 + phase * (R - 10) * (thinking ? 1 : 0.5 + 0.5 * v + 0.2);
            ctx.beginPath();
            if (thinking) {
                const turn = t * 2.4 + r * 2.1;
                ctx.arc(cx, cy, rr, turn, turn + tau * 0.6);
            } else {
                ctx.arc(cx, cy, Math.min(rr, R - 7), 0, tau);
            }
            ctx.strokeStyle = tint("#fbf5ef", 0.95 * (1 - phase));
            ctx.lineWidth = 2.6;
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 3 + 4 * v, 0, tau);
        ctx.fillStyle = tint("#fbf5ef", 0.95);
        ctx.fill();

        // The voice as stacked pastel layers, each a beat behind the one
        // above, fading in and out at the ends of the pill.
        const left = cx + R + 20, right = x0 + w - h / 2 + 8;
        const n = 120, dx = (right - left) / (n - 1);
        for (let l = 0; l < layers.length; l++) {
            const base = cy - 15 + l * 10;
            let ink = ctx.createLinearGradient(left, 0, right, 0);
            ink.addColorStop(0, tint(layers[l], 0));
            ink.addColorStop(0.12, tint(layers[l], 0.9));
            ink.addColorStop(0.88, tint(layers[l], 0.9));
            ink.addColorStop(1, tint(layers[l], 0));
            ctx.beginPath();
            for (let j = 0; j < n; j++) {
                const at = samples - 1 - Math.floor(j * 0.9) - l * 5;
                const s = thinking ? 0.05 : (voice(at) + voice(at - 1) + voice(at - 2)) / 3;
                const amp = 1.5 + 26 * s;
                const y = base + Math.sin(j * 0.26 - t * (thinking ? 3 : 6) + l * 0.9) * amp;
                if (j === 0) ctx.moveTo(left, y);
                else ctx.lineTo(left + j * dx, y);
            }
            ctx.strokeStyle = ink;
            ctx.lineWidth = 2.2;
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }
}
