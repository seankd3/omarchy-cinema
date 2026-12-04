// Anduril Bluechip's dictation popup: a carbon plate with two corners cut at
// 45 degrees and warm tungsten light along its top edge, carrying the
// backdrop's micro-grid as a field of points. The voice wakes it: each
// column of points lights cobalt out from the middle row as far as the voice
// was loud, the newest in the middle and older ones outward. While the words
// are worked out the field holds dark and one square front sweeps across it
// and back. No text, no readouts.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(600, 140)

    readonly property color tungsten: "#d6d4cd"
    readonly property int columns: 41
    readonly property int rows: 7

    function plate(ctx, x, y, w, h, c) {
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x, y + h);
        ctx.lineTo(x, y + c);
        ctx.closePath();
    }

    still: function (ctx) {
        const w = 540, h = 92, x = (box.width - w) / 2, y = (box.height - h) / 2;
        plate(ctx, x, y, w, h, 14);
        ctx.fillStyle = tint(background, 0.95);
        ctx.fill();
        ctx.strokeStyle = tint(tungsten, 0.14);
        ctx.lineWidth = 1;
        ctx.stroke();
        // The tungsten edge light along the top.
        const edge = ctx.createLinearGradient(x, 0, x + w, 0);
        edge.addColorStop(0, tint(tungsten, 0.1));
        edge.addColorStop(0.5, tint(tungsten, 0.7));
        edge.addColorStop(1, tint(tungsten, 0.1));
        ctx.beginPath();
        ctx.moveTo(x + 14, y);
        ctx.lineTo(x + w, y);
        ctx.strokeStyle = edge;
        ctx.stroke();
    }

    draw: function (ctx) {
        const t = time, a = appear;
        const cx = box.width / 2, cy = box.height / 2 + 2;
        const pitch = 12, mid = (columns - 1) / 2, half = (rows - 1) / 2;
        const sweep = mid + mid * Math.sin(t * 2.0);

        for (let i = 0; i < columns; i++) {
            const k = Math.abs(i - mid);
            if (k > mid * a + 0.5) continue;
            let reach;
            if (thinking) {
                reach = Math.max(0, 1 - Math.abs(i - sweep) / 1.2) * (half + 1);
            } else {
                const s = Math.max(voice(samples - 1 - k * 2), voice(samples - 2 - k * 2));
                reach = s * (half + 1.6);
            }
            for (let j = 0; j < rows; j++) {
                const r = Math.abs(j - half);
                const on = Math.max(0, Math.min(1, reach - r));
                const x = cx + (i - mid) * pitch, y = cy + (j - half) * pitch;
                ctx.beginPath();
                ctx.arc(x, y, on > 0 ? 1.6 : 1.0, 0, Math.PI * 2);
                ctx.fillStyle = on > 0 ? tint(accent, (0.35 + 0.65 * on) * a) : tint(tungsten, 0.16 * a);
                ctx.fill();
                if (on > 0.5) {
                    ctx.beginPath();
                    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
                    light(ctx, accent, 1.2, 0.5 * on * a);
                }
            }
        }

        // Thinking: the square front, a fine cobalt line through the field.
        if (thinking) {
            const x = cx + (sweep - mid) * pitch;
            ctx.beginPath();
            ctx.moveTo(x, cy - (half + 0.8) * pitch);
            ctx.lineTo(x, cy + (half + 0.8) * pitch);
            light(ctx, accent, 1, 0.8 * a);
        }
    }
}
