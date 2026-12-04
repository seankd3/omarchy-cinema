// Catppuccin's dictation popup: a soft pill of frosted glass in a warm mauve
// halo. A soft orb glows in its middle, swelling with the voice, and the
// voice drifts out either side as a row of pastel beads, lavender to mauve
// to pink, each as big as the voice was. While the words are worked out the
// beads settle and a gentle wave runs through them.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(520, 140)

    readonly property color lavender: "#b4befe"
    readonly property color pink: "#f5c2e7"
    readonly property color peach: "#fab387"

    function pastel(k) {
        return k < 0.5 ? Qt.tint(lavender, Qt.rgba(accent.r, accent.g, accent.b, k * 2))
                       : Qt.tint(accent, Qt.rgba(pink.r, pink.g, pink.b, (k - 0.5) * 2));
    }

    draw: function (ctx) {
        const w = box.width, h = box.height;
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const cx = w / 2, cy = h / 2;
        const pw = (w - 40) * (0.7 + 0.3 * a), ph = h - 44;
        const x0 = cx - pw / 2, y0 = cy - ph / 2;

        // The frosted pill, so it reads over any window, in a warm halo.
        ctx.beginPath();
        ctx.roundedRect(x0, y0, pw, ph, ph / 2, ph / 2);
        ctx.fillStyle = tint(background, 0.88 * a);
        ctx.fill();
        ctx.beginPath();
        ctx.roundedRect(x0 - 3, y0 - 3, pw + 6, ph + 6, ph / 2 + 3, ph / 2 + 3);
        light(ctx, peach, 4, 0.16 * a);
        ctx.beginPath();
        ctx.roundedRect(x0, y0, pw, ph, ph / 2, ph / 2);
        light(ctx, accent, 1.2, 0.55 * a);

        // The orb, breathing gently, swelling with the voice.
        const r = (9 + 10 * v + 1.5 * Math.sin(t * 2.4)) * (0.6 + 0.4 * a);
        let orb = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2);
        orb.addColorStop(0, tint("#f5e0dc", 0.95 * a));
        orb.addColorStop(0.35, tint(thinking ? peach : accent, 0.8 * a));
        orb.addColorStop(1, tint(accent, 0));
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 2.2, 0, tau);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";

        // The beads either side, newest at the orb.
        const step = 13;
        const n = Math.max(0, Math.floor((pw / 2 - ph / 2 - 26) / step));
        for (const side of [-1, 1]) {
            for (let j = 0; j < n; j++) {
                const i0 = samples - 1 - j * 3;
                const s = thinking ? 0.25 + 0.2 * Math.sin(t * 4 - j * 0.6) : Math.max(voice(i0), voice(i0 - 1), voice(i0 - 2));
                const fade = 1 - j / Math.max(n, 1);
                const br = 1.6 + 4.2 * s * (0.5 + 0.5 * fade);
                const bx = cx + side * (30 + j * step);
                ctx.beginPath();
                ctx.arc(bx, cy, br, 0, tau);
                ctx.fillStyle = tint(pastel(j / Math.max(n - 1, 1)), (0.35 + 0.6 * fade) * a);
                ctx.fill();
            }
        }
    }
}
