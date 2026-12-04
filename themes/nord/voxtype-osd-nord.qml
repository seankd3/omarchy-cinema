// Nord's dictation popup: a quiet pane of polar glass, a frost-blue hairline
// round it. The voice hangs in it as an aurora: a ribbon whose hem follows
// the last second of speech, rays rising from it green into violet. While
// the words are worked out the ribbon lies still and an ice-cyan glint runs
// along it.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(540, 140)

    readonly property color frost: "#81a1c1"
    readonly property color moss: "#a3be8c"
    readonly property color heather: "#b48ead"

    draw: function (ctx) {
        const w = box.width, h = box.height;
        const t = time, a = appear;
        const x0 = 22, y0 = 22, pw = w - 44, ph = h - 44;

        ctx.beginPath();
        ctx.roundedRect(x0, y0, pw, ph, 4, 4);
        ctx.fillStyle = tint(background, 0.9 * a);
        ctx.fill();
        ctx.beginPath();
        ctx.roundedRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1, 4, 4);
        ctx.strokeStyle = tint(frost, 0.65 * a);
        ctx.lineWidth = 1;
        ctx.stroke();

        // The hem: the voice, oldest at the left, newest at the right,
        // drawn in as the popup opens.
        const n = 96, left = x0 + 18, span = (pw - 36) * a;
        const base = y0 + ph * 0.72;
        const hem = [];
        for (let k = 0; k < n; k++) {
            const i0 = Math.floor(k / (n - 1) * (samples - 1));
            const s = thinking ? 0 : voice(i0);
            hem.push(base - s * ph * 0.42 + Math.sin(k * 0.21 + t * 0.9) * 3);
        }
        // Rays climbing from it, green at the hem fading to violet.
        for (let k = 0; k < n; k += 2) {
            const x = left + span * k / (n - 1);
            const top = hem[k] - ph * 0.3;
            let ray = ctx.createLinearGradient(0, hem[k], 0, top);
            ray.addColorStop(0, tint(moss, 0.55 * a));
            ray.addColorStop(0.6, tint(heather, 0.18 * a));
            ray.addColorStop(1, tint(heather, 0));
            ctx.beginPath();
            ctx.moveTo(x, hem[k]);
            ctx.lineTo(x, top);
            ctx.strokeStyle = ray;
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }
        ctx.beginPath();
        for (let k = 0; k < n; k++) {
            const x = left + span * k / (n - 1);
            if (k === 0) ctx.moveTo(x, hem[k]);
            else ctx.lineTo(x, hem[k]);
        }
        light(ctx, Qt.tint(moss, Qt.rgba(accent.r, accent.g, accent.b, 0.35)), 1.6, 0.9 * a);

        if (thinking) {
            const k = Math.floor((0.5 - 0.5 * Math.cos(t * 1.8)) * (n - 1));
            const x = left + span * k / (n - 1);
            let glint = ctx.createRadialGradient(x, hem[k], 0, x, hem[k], 26);
            glint.addColorStop(0, tint(accent, 0.9 * a));
            glint.addColorStop(1, tint(accent, 0));
            ctx.fillStyle = glint;
            ctx.fillRect(x - 26, hem[k] - 26, 52, 52);
        }
    }
}
