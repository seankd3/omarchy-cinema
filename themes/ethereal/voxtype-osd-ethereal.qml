// Ethereal's dictation popup: a small nebula orb, periwinkle at its heart and
// peach at its rim, breathing with the voice, and a ring of stardust round it
// that the voice of the last second pushes outward, the newest at the top.
// While the words are worked out the dust swirls inward and the orb warms to
// peach.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(520, 170)

    readonly property int motes: 48

    function hash(n) {
        const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return x - Math.floor(x);
    }

    draw: function (ctx) {
        const cx = box.width / 2, cy = box.height / 2;
        const t = time, a = appear, v = level, tau = Math.PI * 2;

        // A soft dark veil behind it all, so it reads over any window.
        let veil = ctx.createRadialGradient(cx, cy, 0, cx, cy, 150);
        veil.addColorStop(0, tint(background, 0.85 * a));
        veil.addColorStop(0.6, tint(background, 0.6 * a));
        veil.addColorStop(1, tint(background, 0));
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, box.width, box.height);

        // The orb: two soft glows, breathing.
        const r = (22 + 16 * v + 3 * Math.sin(t * 1.6)) * (0.6 + 0.4 * a);
        const heart = thinking ? foreground : accent;
        ctx.globalCompositeOperation = "lighter";
        let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.6);
        g.addColorStop(0, tint("#ffffff", 0.7 * a));
        g.addColorStop(0.2, tint(heart, 0.6 * a));
        g.addColorStop(0.55, tint(foreground, 0.22 * a));
        g.addColorStop(1, tint(accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 2.6, 0, tau);
        ctx.fill();

        // The dust: each mote on its own ellipse, pushed out by the voice at
        // its place round the ring, twinkling.
        const swirl = t * (thinking ? 1.6 : 0.18);
        for (let i = 0; i < motes; i++) {
            const seed = hash(i);
            const th = swirl + i / motes * tau + seed * 0.3;
            const k = Math.abs(((i / motes + 0.25) % 1) - 0.5) * 2;
            const s = thinking ? 0 : voice(samples - 1 - Math.floor(k * (samples - 1)));
            const inward = thinking ? 0.7 + 0.3 * Math.cos(t * 2 + seed * 6) : 1;
            const out = (r * 1.6 + 18 + 70 * s + 10 * seed) * inward;
            const x = cx + Math.cos(th) * out * 1.9, y = cy + Math.sin(th) * out * 0.75;
            const tw = 0.5 + 0.5 * Math.sin(t * 3 + seed * 40);
            let m = ctx.createRadialGradient(x, y, 0, x, y, 5);
            const ink = seed > 0.6 ? foreground : accent;
            m.addColorStop(0, tint(ink, (0.4 + 0.5 * tw) * a));
            m.addColorStop(1, tint(ink, 0));
            ctx.fillStyle = m;
            ctx.fillRect(x - 5, y - 5, 10, 10);
        }
        ctx.globalCompositeOperation = "source-over";
    }
}
