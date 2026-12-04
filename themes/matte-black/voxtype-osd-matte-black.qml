// Matte Black's dictation popup: a chamfered slab of black-anodized metal
// milled into fine fins, like a heat sink. The voice runs across the fins
// from the middle out, each fin lit amber to the loudness it heard, newest at
// the middle; a steel glint rides the chamfer facing the light. While the
// words are worked out the fins go dark and one band of amber heat sweeps
// across them and back.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(600, 132)

    readonly property int fins: 41
    readonly property color steel: "#cfd0d4"

    // The slab with its chamfered corners, as a path.
    function slab(ctx, x, y, w, h, c) {
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w - c, y);
        ctx.lineTo(x + w, y + c);
        ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x + c, y + h);
        ctx.lineTo(x, y + h - c);
        ctx.lineTo(x, y + c);
        ctx.closePath();
    }

    still: function (ctx) {
        const w = 520, h = 84, x = (box.width - w) / 2, y = (box.height - h) / 2;
        slab(ctx, x, y, w, h, 12);
        const body = ctx.createLinearGradient(0, y, 0, y + h);
        body.addColorStop(0, tint(Qt.lighter(background, 1.6), 0.96));
        body.addColorStop(1, tint(background, 0.96));
        ctx.fillStyle = body;
        ctx.fill();
        // The chamfers: steel on the top left, where the light falls.
        ctx.beginPath();
        ctx.moveTo(x, y + h - 12);
        ctx.lineTo(x, y + 12);
        ctx.lineTo(x + 12, y);
        ctx.lineTo(x + w - 12, y);
        ctx.strokeStyle = tint(steel, 0.35);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + w - 12, y);
        ctx.lineTo(x + w, y + 12);
        ctx.lineTo(x + w, y + h - 12);
        ctx.lineTo(x + w - 12, y + h);
        ctx.lineTo(x + 12, y + h);
        ctx.lineTo(x, y + h - 12);
        ctx.strokeStyle = tint(steel, 0.12);
        ctx.stroke();
        // The milled grooves between the fins.
        const pitch = 11, x0 = box.width / 2 - (fins - 1) / 2 * pitch;
        for (let i = 0; i < fins; i++) {
            ctx.fillStyle = tint("#000000", 0.32);
            ctx.fillRect(x0 + i * pitch - 1, y + 16, 2, h - 32);
        }
    }

    draw: function (ctx) {
        const t = time, a = appear;
        const h = 84, y = (box.height - h) / 2, cx = box.width / 2;
        const pitch = 11, mid = (fins - 1) / 2, span = h - 32;

        // The steel glint gliding along the top chamfer every four seconds.
        const gx = cx - 250 + 500 * ((t / 4) % 1);
        const glint = ctx.createLinearGradient(gx - 60, 0, gx + 60, 0);
        glint.addColorStop(0, tint(steel, 0));
        glint.addColorStop(0.5, tint(steel, 0.55 * a));
        glint.addColorStop(1, tint(steel, 0));
        ctx.beginPath();
        ctx.moveTo(Math.max(cx - 248, gx - 60), y);
        ctx.lineTo(Math.min(cx + 248, gx + 60), y);
        ctx.strokeStyle = glint;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        for (let i = 0; i < fins; i++) {
            const k = Math.abs(i - mid);
            if (k > mid * a + 0.5) continue;
            let lit;
            if (thinking) {
                const head = mid + mid * Math.sin(t * 2.2);
                lit = Math.exp(-Math.pow((i - head) / 2.4, 2));
            } else {
                // Newest voice at the middle, older outward, 3 frames a fin.
                const s = Math.max(voice(samples - 1 - k * 3), voice(samples - 2 - k * 3));
                lit = s * (1 - 0.45 * k / mid);
            }
            const fh = Math.max(3, span * lit);
            const x = cx + (i - mid) * pitch;
            ctx.beginPath();
            ctx.moveTo(x, y + 16 + (span - fh) / 2);
            ctx.lineTo(x, y + 16 + (span + fh) / 2);
            light(ctx, accent, 2.2, (0.18 + 0.82 * lit) * a);
        }

        // A fine amber hairline under the fins, warming with the voice.
        ctx.beginPath();
        ctx.moveTo(cx - 230 * a, y + h - 8);
        ctx.lineTo(cx + 230 * a, y + h - 8);
        light(ctx, accent, 0.8, (0.35 + 0.5 * level) * a);
    }
}
