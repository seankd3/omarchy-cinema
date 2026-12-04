// Tron Legacy's dictation popup: an identity disc, its rim brightening with
// the voice, and the voice itself running out either side as a light-cycle
// trail that turns only at right angles. While the words are worked out the
// disc spins up and Clu's orange chases round it.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(640, 170)

    readonly property color orange: "#ff8a1f"
    readonly property color hot: "#e9fdff"

    // A white-hot hairline down the middle of the path just lit, as the
    // Grid's light lines burn.
    function core(ctx, color, alpha) {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.9;
        ctx.globalAlpha = alpha;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
    }

    draw: function (ctx) {
        const cx = box.width / 2, cy = box.height / 2;
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const R = 56 * (0.6 + 0.4 * a);

        // Soft obsidian shadow behind the horizontal light-cycle trails so
        // they stay razor-sharp over bright orange or cyan window frames.
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.18);
        let wing = ctx.createRadialGradient(0, 0, R * 0.7, 0, 0, box.width * 0.49);
        wing.addColorStop(0, tint(background, 0.72 * a));
        wing.addColorStop(0.55, tint(background, 0.36 * a));
        wing.addColorStop(0.85, tint(background, 0.1 * a));
        wing.addColorStop(1, tint(background, 0));
        ctx.fillStyle = wing;
        ctx.beginPath();
        ctx.arc(0, 0, box.width * 0.49, 0, tau);
        ctx.fill();
        ctx.restore();

        // The disc's obsidian-glass body with a soft halo rim, so it reads
        // crisply over any window without a harsh aliased cutout edge.
        let discBg = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R + 12);
        discBg.addColorStop(0, tint(background, 0.92 * a));
        discBg.addColorStop(0.82, tint(background, 0.84 * a));
        discBg.addColorStop(1, tint(background, 0));
        ctx.fillStyle = discBg;
        ctx.beginPath();
        ctx.arc(cx, cy, R + 12, 0, tau);
        ctx.fill();

        // Subtle machined outer blade bezel.
        ctx.beginPath();
        ctx.arc(cx, cy, R + 5.5, 0, tau);
        light(ctx, accent, 0.8, 0.25 * a);

        // The rim: four arcs between notches, turning; brighter as the voice
        // rises, spun up while thinking.
        const spin = t * (thinking ? 4.5 : 0.35);
        for (let i = 0; i < 4; i++) {
            const s0 = spin + i * tau / 4 + 0.09;
            ctx.beginPath();
            ctx.arc(cx, cy, R, s0, s0 + tau / 4 - 0.18);
            light(ctx, accent, 2.6, (0.58 + 0.42 * v) * a);
            core(ctx, hot, (0.25 + 0.6 * v) * a);
        }
        if (thinking) {
            const s0 = -t * 3;
            ctx.beginPath();
            ctx.arc(cx, cy, R + 5.5, s0, s0 + 1.15);
            light(ctx, orange, 2.4, a);
            core(ctx, "#fff2d6", 0.7 * a);
        }

        // The inner ring in eight cells that light with the voice, wrapping
        // smoothly round the circle while thinking, and a glowing hub core.
        const lit = thinking ? 8 * ((t * 1.5) % 1) : Math.round(v * 8 + 0.4);
        for (let i = 0; i < 8; i++) {
            const s0 = -Math.PI / 2 + i * tau / 8 + 0.06;
            ctx.beginPath();
            ctx.arc(cx, cy, R * 0.68, s0, s0 + tau / 8 - 0.12);
            const dist = Math.min(Math.abs(i - lit), 8 - Math.abs(i - lit));
            const on = thinking ? Math.max(0, 1 - dist / 1.5) : (i < lit ? 1 : 0);
            light(ctx, thinking && on > 0 ? orange : accent, 1.6, (0.22 + 0.78 * on) * a);
        }

        const hubColor = thinking ? orange : accent;
        let hubGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.32);
        hubGlow.addColorStop(0, tint("#ffffff", (0.35 + 0.35 * v) * a));
        hubGlow.addColorStop(0.45, tint(hubColor, (0.32 + 0.35 * v) * a));
        hubGlow.addColorStop(1, tint(hubColor, 0));
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = hubGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.32, 0, tau);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";

        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.24, 0, tau);
        light(ctx, foreground, 1.4, (0.65 + 0.35 * v) * a);

        // The trail either side: the newest voice at the disc, older further
        // out, each step a straight run with square corners, fading at its
        // tail. Thinking, it lies flat and an orange light-cycle pulse runs in.
        const cell = 9;
        const reach = (box.width / 2 - R - 30) * a;
        const n = Math.max(0, Math.floor(reach / cell));
        for (const side of [-1, 1]) {
            const x0 = cx + side * (R + 12);
            let trail = ctx.createLinearGradient(x0, 0, x0 + side * n * cell, 0);
            trail.addColorStop(0, tint(accent, (thinking ? 0.65 : 1) * a));
            trail.addColorStop(0.7, tint(accent, (thinking ? 0.3 : 0.48) * a));
            trail.addColorStop(1, tint(accent, 0));
            ctx.beginPath();
            ctx.moveTo(x0, cy);
            for (let j = 0; j < n; j++) {
                const i0 = samples - 1 - j * 2;
                const s = thinking ? 0 : Math.max(voice(i0), voice(i0 - 1));
                const ny = cy - Math.round(s * 5) * 7 * (j % 2 ? 1 : -1) * (1 - j / n);
                const x = x0 + side * (j + 1) * cell;
                ctx.lineTo(x - side * cell, ny);
                ctx.lineTo(x, ny);
            }
            light(ctx, trail, 2, 1);

            if (thinking) {
                const span = n * cell;
                for (let k = 0; k < 2; k++) {
                    const d = span * (1 - ((t * 0.95 + k * 0.5) % 1));
                    const edgeFade = Math.min(1, (span - d) / 28) * Math.min(1, d / 16);
                    if (edgeFade <= 0.02) continue;
                    const xHead = x0 + side * d;
                    const xTail = x0 + side * Math.min(d + 36, span);
                    let pulse = ctx.createLinearGradient(xHead, 0, xTail, 0);
                    pulse.addColorStop(0, tint("#fff2d6", a * edgeFade));
                    pulse.addColorStop(0.25, tint(orange, 0.95 * a * edgeFade));
                    pulse.addColorStop(1, tint(orange, 0));
                    ctx.beginPath();
                    ctx.moveTo(xTail, cy);
                    ctx.lineTo(xHead, cy);
                    light(ctx, pulse, 2.5, 1);
                }
            }
        }
    }
}
