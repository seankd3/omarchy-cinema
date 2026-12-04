// Liquid Glass dictation popup: a translucent curved crystal capsule with a
// luminous top specular arc, subtle prismatic edge glint, and a smooth fluid
// azure speech waveform that breathes with voice loudness.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(560, 128)

    draw: function (ctx) {
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;
        const h = 76, y0 = (box.height - h) / 2, cy = y0 + h / 2;
        const w = (box.width - 44) * (0.38 + 0.62 * a);
        const x0 = (box.width - w) / 2;

        ctx.globalAlpha = a;

        // Soft layered optical drop shadow beneath the floating crystal pill.
        for (let k = 8; k > 0; k--) {
            const e = k * 2.5;
            ctx.beginPath();
            ctx.roundedRect(x0 - e, y0 - e + 8, w + 2 * e, h + 2 * e, h / 2 + e, h / 2 + e);
            ctx.fillStyle = "rgba(28, 44, 72, 0.028)";
            ctx.fill();
        }

        // Translucent frosted crystal pill body.
        let body = ctx.createLinearGradient(x0, y0, x0, y0 + h);
        body.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        body.addColorStop(0.50, "rgba(236, 244, 253, 0.84)");
        body.addColorStop(1, "rgba(216, 229, 246, 0.88)");
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, h / 2, h / 2);
        ctx.fillStyle = body;
        ctx.fill();

        // Top curved specular lens sheen clipped to the pill.
        ctx.save();
        ctx.beginPath();
        ctx.roundedRect(x0 + 1.5, y0 + 1.5, w - 3, h - 3, h / 2 - 1.5, h / 2 - 1.5);
        ctx.clip();
        let sheen = ctx.createLinearGradient(0, y0, 0, y0 + h * 0.56);
        sheen.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        sheen.addColorStop(0.55, "rgba(255, 255, 255, 0.30)");
        sheen.addColorStop(1, "rgba(255, 255, 255, 0.0)");
        ctx.fillStyle = sheen;
        ctx.fillRect(x0, y0, w, h * 0.56);

        // Subtle chromatic bottom bounce glow.
        let bounce = ctx.createLinearGradient(x0, y0 + h * 0.72, x0 + w, y0 + h);
        bounce.addColorStop(0, "rgba(56, 178, 255, 0.16)");
        bounce.addColorStop(0.5, "rgba(130, 148, 255, 0.18)");
        bounce.addColorStop(1, "rgba(0, 113, 227, 0.16)");
        ctx.fillStyle = bounce;
        ctx.fillRect(x0, y0 + h * 0.72, w, h * 0.28);
        ctx.restore();

        // Prismatic optical rim + crisp white inner specular lip.
        let rim = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
        rim.addColorStop(0, "rgba(255, 255, 255, 0.96)");
        rim.addColorStop(0.45, tint(accent, 0.52));
        rim.addColorStop(1, "rgba(136, 160, 205, 0.78)");
        ctx.beginPath();
        ctx.roundedRect(x0, y0, w, h, h / 2, h / 2);
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.roundedRect(x0 + 2, y0 + 2, w - 4, h - 4, h / 2 - 2, h / 2 - 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
        ctx.lineWidth = 1.0;
        ctx.stroke();

        // Left luminous liquid-sapphire lens orb.
        const ox = x0 + h / 2, R = 22;
        let orbBg = ctx.createRadialGradient(ox - 5, cy - 6, 2, ox, cy, R);
        orbBg.addColorStop(0, "rgba(255, 255, 255, 0.96)");
        orbBg.addColorStop(0.6, "rgba(220, 236, 252, 0.90)");
        orbBg.addColorStop(1, "rgba(182, 208, 238, 0.88)");
        ctx.beginPath();
        ctx.arc(ox, cy, R, 0, tau);
        ctx.fillStyle = orbBg;
        ctx.fill();
        ctx.strokeStyle = tint(accent, 0.45);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        if (thinking) {
            const turn = t * 5.0;
            ctx.beginPath();
            ctx.arc(ox, cy, R - 5, turn, turn + tau * 0.36);
            ctx.strokeStyle = accent;
            ctx.lineWidth = 3.0;
            ctx.lineCap = "round";
            ctx.stroke();
            ctx.lineCap = "butt";
        } else {
            ctx.beginPath();
            ctx.arc(ox, cy, 5 + 9 * v, 0, tau);
            ctx.fillStyle = tint(accent, 0.24 + 0.46 * v);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ox, cy, 3.5 + 3.5 * v, 0, tau);
            ctx.fillStyle = accent;
            ctx.fill();
        }

        // Smooth fluid liquid-glass speech ribbon across the right interior.
        const wl = ox + R + 18, wr = x0 + w - 26;
        const n = 60, dx = (wr - wl) / (n - 1);
        const amp = [];
        for (let j = 0; j < n; j++) {
            const s = thinking ? 0.09 * Math.sin(t * 6.5 - j * 0.26) : voice(samples - 1 - Math.floor(j * 1.5));
            const env = Math.sin((j / (n - 1)) * Math.PI);
            amp.push((1.6 + 21 * Math.abs(s)) * (0.28 + 0.72 * env));
        }

        const trace = (sign) => {
            ctx.moveTo(wl, cy + sign * amp[0]);
            for (let j = 1; j < n; j++) {
                const xm = wl + (j - 0.5) * dx;
                const ym = cy + sign * (amp[j - 1] + amp[j]) / 2;
                ctx.quadraticCurveTo(wl + (j - 1) * dx, cy + sign * amp[j - 1], xm, ym);
            }
            ctx.lineTo(wr, cy + sign * amp[n - 1]);
        };

        let waveGrad = ctx.createLinearGradient(wl, 0, wr, 0);
        waveGrad.addColorStop(0, accent);
        waveGrad.addColorStop(0.55, "#389bff");
        waveGrad.addColorStop(1, "#7b8cff");

        ctx.beginPath();
        trace(-1);
        trace(1);
        ctx.fillStyle = tint(accent, 0.18);
        ctx.fill();
        ctx.strokeStyle = waveGrad;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.globalAlpha = 1;
    }
}
