// Flexoki Light's dictation popup: a card of Flexoki paper ruled off with
// one ink hairline. On the left, Flexoki's stippled ink orb, its dots
// filling in as the voice grows and turning slowly while transcribing; on
// the right, the voice written in black ink along a base-300 rule like a
// pen trace, the nib a cobalt point.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 120)

    // The orb's stipple: fixed points in a unit disc, each with the
    // darkness it needs before it inks, sparse toward the lit top left.
    readonly property var stipple: {
        const dots = [];
        let seed = 7;
        const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 900; i++) {
            const a = rand() * Math.PI * 2, r = Math.sqrt(rand());
            const x = Math.cos(a) * r, y = Math.sin(a) * r;
            const z = Math.sqrt(Math.max(0, 1 - r * r));
            const lit = Math.max(0, -0.55 * x - 0.6 * y + 0.58 * z);
            dots.push({ x: x, y: y, need: lit * 0.8 + rand() * 0.3 });
        }
        return dots;
    }

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 76, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 32) * (0.5 + 0.5 * a);
        const x0 = (box.width - w) / 2;
        ctx.globalAlpha = a;

        // The card lies on the desk: a short soft shadow down and right.
        for (let k = 4; k > 0; k--) {
            ctx.beginPath();
            ctx.roundedRect(x0 + k, y0 + k * 1.5, w, h, 6, 6);
            ctx.fillStyle = tint("#403e3c", 0.035);
            ctx.fill();
        }
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, 6, 6);
        ctx.fillStyle = "#fffcf0";
        ctx.fill();
        ctx.strokeStyle = "#878580";
        ctx.lineWidth = 1;
        ctx.stroke();

        // The ink orb.
        const ox = x0 + h / 2 + 4, R = 26;
        const turn = thinking ? t * 1.2 : 0;
        const ink = thinking ? 0.6 : 0.5 + 0.6 * v;
        ctx.fillStyle = "#100f0f";
        for (const d of stipple) {
            if (d.need > ink) continue;
            const x = d.x * Math.cos(turn) - d.y * Math.sin(turn);
            const y = d.x * Math.sin(turn) + d.y * Math.cos(turn);
            ctx.fillRect(ox + x * R - 0.75, cy + y * R - 0.75, 1.5, 1.5);
        }

        // The pen trace along its rule.
        const left = ox + R + 22, right = x0 + w - 22;
        ctx.beginPath();
        ctx.moveTo(left, cy + 0.5);
        ctx.lineTo(right, cy + 0.5);
        ctx.strokeStyle = "#b7b5ac";
        ctx.lineWidth = 1;
        ctx.stroke();
        const n = 110, dx = (right - left) / (n - 1);
        ctx.beginPath();
        let y = cy;
        for (let j = 0; j < n; j++) {
            const at = samples - n + j;
            const s = thinking ? 0.04 * Math.sin(t * 5 + j * 0.35) : voice(at) * (j % 2 ? 1 : -1);
            y = cy - s * 52;
            if (j === 0) ctx.moveTo(left, y);
            else ctx.lineTo(left + j * dx, y);
        }
        ctx.strokeStyle = "#100f0f";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(right, y, 3, 0, tau);
        ctx.fillStyle = "#205ea6";
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}
