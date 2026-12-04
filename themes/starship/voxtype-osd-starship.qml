// Starship's dictation popup: a titanium pane looking down on the planet's
// limb. The voice rides the limb as an amber hairline, the newest at the
// right where the sun is rising, which glows as you speak. While the words
// are worked out the trace lies on the limb and a satellite crosses the orbit
// above it, again and again.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(600, 150)

    readonly property color limb: "#a6dcef"
    readonly property color sunrise: "#ffc27a"
    readonly property rect pane: Qt.rect(24, 22, box.width - 48, box.height - 44)
    // The planet: its centre far below the pane, and its radius.
    readonly property real radius: 1400
    readonly property point centre: Qt.point(box.width / 2, pane.y + pane.height - 22 + radius)

    function onLimb(x, lift) {
        const dx = x - centre.x;
        return centre.y - Math.sqrt(radius * radius - dx * dx) - lift;
    }

    // The pane: machined titanium, its top edge catching the light, and the
    // limb's hairline across it.
    still: function (ctx) {
        const p = pane;
        ctx.beginPath();
        ctx.roundedRect(p.x, p.y, p.width, p.height, 6, 6);
        ctx.fillStyle = tint(background, 0.93);
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = tint("#8e8e93", 0.45);
        ctx.stroke();
        ctx.strokeStyle = tint("#f5f5f7", 0.35);
        ctx.beginPath();
        ctx.moveTo(p.x + 6, p.y + 0.5);
        ctx.lineTo(p.x + p.width - 6, p.y + 0.5);
        ctx.stroke();
        ctx.save();
        ctx.beginPath();
        ctx.rect(p.x + 1, p.y + 1, p.width - 2, p.height - 2);
        ctx.clip();
        ctx.beginPath();
        for (let x = p.x; x <= p.x + p.width; x += 4) {
            const y = onLimb(x, 0);
            if (x === p.x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        light(ctx, limb, 1, 0.7);
        ctx.restore();
    }

    draw: function (ctx) {
        const p = pane, t = time, a = appear, v = level;
        const x0 = p.x + 20, x1 = p.x + p.width - 20;

        // The sunrise at the right end of the limb, swelling with the voice,
        // kept inside the pane.
        const sx = x1 - 30, sy = onLimb(sx, 0);
        let g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 60 + 50 * v);
        g.addColorStop(0, tint(sunrise, (0.55 + 0.4 * v) * a));
        g.addColorStop(1, tint(sunrise, 0));
        ctx.save();
        ctx.beginPath();
        ctx.roundedRect(p.x, p.y, p.width, p.height, 6, 6);
        ctx.clip();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = g;
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.restore();

        // The voice on the limb: x across the pane is how long ago, the
        // newest at the right.
        const n = 110;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
            const f = i / n;
            const s = thinking ? 0 : voice(Math.floor(f * (samples - 1)));
            const x = x0 + (x1 - x0) * f * a;
            const y = onLimb(x, 4 + 40 * s * Math.abs(Math.sin(i * 0.7 + t * 6)));
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        let ink = ctx.createLinearGradient(x0, 0, x1, 0);
        ink.addColorStop(0, tint(accent, 0));
        ink.addColorStop(0.6, tint(accent, 0.8 * a));
        ink.addColorStop(1, tint(sunrise, a));
        light(ctx, ink, 1.4, 1);

        // Thinking: a satellite crosses on an orbit above the limb.
        if (thinking) {
            const f = (t * 0.45) % 1;
            const x = x0 + (x1 - x0) * f;
            const y = onLimb(x, 46);
            ctx.beginPath();
            for (let xx = x0; xx <= x1; xx += 6) {
                const yy = onLimb(xx, 46);
                if (xx === x0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
            }
            light(ctx, "#8e8e93", 0.8, 0.45 * a);
            ctx.beginPath();
            ctx.arc(x, y, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = tint(accent, a);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            light(ctx, accent, 1, 0.5 * a);
        }
    }
}
