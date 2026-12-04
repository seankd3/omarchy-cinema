// Lumon's dictation popup: a terminal's bevelled pane with the company's globe
// in the middle, turning slowly, its rim brightening with the voice. Either
// side lies a strip of the refinement field: the voice of the last second
// swells its points, the newest by the globe, and loud speech makes them
// shiver as the scary numbers do. While the words are worked out the globe
// turns faster and the refiner's lens sweeps the field.
import QtQuick

FilmOsd {
    id: osd
    box: Qt.size(600, 150)

    readonly property color ice: "#d1eef8"
    readonly property int columns: 13
    readonly property int rows: 3
    readonly property real pitch: 16
    readonly property rect pane: Qt.rect(20, 25, box.width - 40, box.height - 50)

    // The pane: the terminal's dark glass, lit from above, so its top edge is
    // a pale line and its bottom a dark one.
    still: function (ctx) {
        const p = pane;
        ctx.fillStyle = tint(background, 0.92);
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.lineWidth = 1;
        ctx.strokeStyle = tint(ice, 0.55);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + 0.5);
        ctx.lineTo(p.x + p.width, p.y + 0.5);
        ctx.stroke();
        ctx.strokeStyle = tint("#000000", 0.5);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + p.height - 0.5);
        ctx.lineTo(p.x + p.width, p.y + p.height - 0.5);
        ctx.stroke();
        ctx.strokeStyle = tint(accent, 0.25);
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.width - 1, p.height - 1);
    }

    function hash(n) {
        const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return x - Math.floor(x);
    }

    draw: function (ctx) {
        const cx = box.width / 2, cy = box.height / 2;
        const t = time, a = appear, v = level;
        const tau = Math.PI * 2;

        // The globe: a ring, latitudes cut to it, and two meridians whose
        // width swings as it turns.
        const R = 30 * (0.7 + 0.3 * a);
        const turn = t * (thinking ? 2.4 : 0.5);
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, tau);
        light(ctx, ice, 1.6, (0.6 + 0.4 * v) * a);
        ctx.beginPath();
        for (const k of [-0.55, 0, 0.55]) {
            const y = cy + k * R, half = Math.sqrt(1 - k * k) * R;
            ctx.moveTo(cx - half, y);
            ctx.lineTo(cx + half, y);
        }
        light(ctx, accent, 1, 0.6 * a);
        for (const off of [0, Math.PI / 2]) {
            const w = Math.abs(Math.cos(turn + off)) * R;
            ctx.beginPath();
            ctx.ellipse(cx - w, cy - R, 2 * w, 2 * R);
            light(ctx, accent, 1, 0.55 * a);
        }

        // The field either side: column k is the voice k steps back, a
        // column every 80 ms.
        const lens = (t * 0.6) % 1;
        for (const side of [-1, 1]) {
            for (let k = 0; k < columns; k++) {
                const s = thinking ? 0 : Math.max(voice(samples - 1 - k * 8), voice(samples - 2 - k * 8));
                const x0 = cx + side * (R + 26 + k * pitch);
                for (let r = 0; r < rows; r++) {
                    const seed = hash(k * 7 + r * 31 + (side > 0 ? 101 : 0));
                    const shiver = s > 0.55 ? (s - 0.55) * 2.2 : 0;
                    const bob = Math.sin(t * 1.05 + seed * tau) * (1 + 2 * shiver) + Math.sin(t * 19 + seed * 40) * 1.6 * shiver;
                    let swell = 1 + 2.2 * s;
                    if (thinking) {
                        const at = (side < 0 ? 1 - lens : lens) * columns;
                        swell = 1 + 1.6 * Math.exp(-Math.pow(k - at, 2) / 3);
                    }
                    const y = cy + (r - 1) * pitch + bob;
                    const rad = (1.1 + 0.6 * seed) * swell * (0.4 + 0.6 * a);
                    ctx.beginPath();
                    ctx.arc(x0, y, rad, 0, tau);
                    ctx.fillStyle = tint(swell > 1.6 ? ice : accent, (0.35 + 0.4 * Math.min(swell - 1, 1)) * a * (1 - k / (columns + 4)));
                    ctx.fill();
                }
            }
        }
    }
}
