// omarchy-cinema contract 17
// Tron Legacy: the Grid. A floor of light lines runs out to the horizon under
// a black sky, and light cycles race along it, trailing light. Around every
// window a circuit line is drawn, and pulses run along it; around the focused
// window they run orange, as Clu's do. The windows stand on the Grid, lit
// from the horizon behind them (specs/depth.md).

const vec3 ORANGE = vec3(1.0, 0.50, 0.08);
const vec3 HOT_CYAN = vec3(0.86, 0.99, 1.0);
const vec3 HOT_ORANGE = vec3(1.0, 0.90, 0.68);
const float CELL = 40.0; // grid spacing on the floor, in floor units
const vec2 HALO = vec2(0.25, 6.0); // how the Grid's lines glow (glowLine)
const vec2 CRISP = vec2(0.22, 3.2); // tighter halo for fine circuits and rims

// The light the glass reads: each colour's chroma raised by half in linear
// light, then each colour brighter than KNEE folded smoothly under CEILING,
// keeping its hue, so the Grid and the light cycles glow through the glass
// in cyan and orange, and the glass holds muted text at 4.5:1 over all of it.
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
const float KNEE = 0.07, CEILING = 0.12;
vec3 underGlass(vec3 c) {
    vec3 l = c * c;
    float y = dot(l, LUMA);
    l = max(vec3(y) + (l - y) * 1.5, 0.0);
    y = dot(l, LUMA);
    float over = max(y - KNEE, 0.0);
    float held = y - over + (CEILING - KNEE) * (1.0 - exp(-over / (CEILING - KNEE)));
    return sqrt(l * held / max(y, 1e-6));
}

// The floor under the point, in floor units: x across, z away from the viewer.
// The viewer glides forward a cell every two seconds; eight cells per sixteen
// seconds, so the hourly wrap moves the floor by whole cells. The viewer
// stands on the middle line, so the Grid stays symmetrical.
vec2 floorAt(vec2 px, float horizon) {
    float dy = max(px.y - horizon, 0.5);
    float depth = 140.0 * resolution.y / dy;
    float x = (px.x - resolution.x * 0.5) * depth / resolution.y;
    return vec2(x, depth + cycle(16.0) * 8.0 * CELL);
}

// The integral from 0 to x of a line's crisp core, 1 - smoothstep(0, w, |x|).
float coreArea(float x, float w) {
    float u = min(abs(x) / w, 1.0);
    return sign(x) * (min(abs(x), w) - w * u * u * u * (1.0 - 0.5 * u));
}

// Lines at every whole number of x, each a crisp core w wide round it, as
// glowLine's (where they overlap, the nearest one), the mean over x - h to
// x + h (contract.glsl's spread); w and h in x's units.
float linesArea(float x, float w) {
    return floor(x + 0.5) * 2.0 * coreArea(0.5, w) + coreArea(fract(x + 0.5) - 0.5, w);
}

float lines(float x, float w, float h) {
    float at = fract(x + 0.5) - 0.5;
    if (h <= 0.0) return 1.0 - smoothstep(0.0, w, abs(at));
    return (linesArea(at + h, w) - linesArea(at - h, w)) / (2.0 * h);
}

// A light cycle in lane `lane` (cells from the middle), riding away from the
// viewer and coming round again every `period` seconds, its luminous ribbon
// fading behind it; returns vec2(ribbon, noseFlare). `unit` is how many px a
// floor unit spans across.
vec2 lightCycle(vec2 world, float unit, float lane, float period, float phase) {
    float across = abs(world.x - lane * CELL) * unit;
    float behind = fract(cycle(period) + phase) * 1800.0 + 180.0 + cycle(16.0) * 8.0 * CELL - world.y;
    if (across >= 14.0 || behind < -8.0) return vec2(0.0);
    float ribbon = glowLine(across, 1.35, vec2(0.32, 4.2)) * exp(-max(behind, 0.0) / 360.0) * smoothstep(-4.0, 2.0, behind);
    float head = exp(-length(vec2(across, behind * unit * 0.7)) / 4.5) * exp(-max(behind, 0.0) / 35.0);
    return vec2(ribbon, head);
}

// A light cycle's wall: the ribbon of light it leaves standing on the floor
// in lane `lane`, WALL floor units high, seen in perspective, and its mirror
// in the glossy floor; vec2(wall, nose), the nose a hot flare at its head.
// The cycle rides away from the viewer as lightCycle()'s does.
const float WALL = 13.0;
vec2 lightWall(vec2 px, float horizon, float lane, float period, float phase) {
    float dx = px.x - resolution.x * 0.5;
    float d = lane * CELL * resolution.y / dx;
    if (d <= 0.0 || d > 5000.0) return vec2(0.0);
    float scale = resolution.y / d;
    float h = 140.0 - (px.y - horizon) / scale;
    float behind = fract(cycle(period) + phase) * 1800.0 + 180.0 - d;
    float back = behind * abs(dx) / d;
    if (back < -24.0 || h * scale > WALL * scale + 12.0 || h * scale < -WALL * scale - 2.0) return vec2(0.0);
    float run = exp(-max(behind, 0.0) / 420.0) * smoothstep(-1.5, 0.5, back) * exp(-d / 3200.0);
    float rise = h * scale, top = (WALL - h) * scale;
    float inWall = smoothstep(-0.7, 0.7, rise) * smoothstep(-0.7, 0.7, top);
    float wall = inWall * (0.07 + 0.2 * clamp(h / WALL, 0.0, 1.0)) + glowLine(abs(top), 1.0, CRISP) * 0.9;
    // The floor mirrors it, dimmer and fading down from the contact line.
    float m = -h;
    float mirror = smoothstep(0.0, 0.7, -rise) * smoothstep(-0.7, 0.7, (WALL - m) * scale) * 0.16 * exp(-m / (WALL * 0.6));
    float nose = exp(-length(vec2(back, rise - WALL * 0.35 * scale)) / (2.5 + 0.25 * WALL * scale)) * exp(-d / 2400.0);
    return vec2((wall + mirror) * run, nose);
}

// The distant city along the horizon: two rows of dark-glass towers, the
// nearer taller, each outlined in a hairline of light where it catches the
// haze, a few with a spire. `above` is px above the horizon; returns
// vec2(how much of a tower is here, the light on its edges). The towers part
// round the Portal.
vec2 city(float x, float above) {
    vec2 seen = vec2(0.0);
    for (int row = 0; row < 2; row++) {
        float n = row == 0 ? 150.0 : 76.0;
        float wide = resolution.x / n;
        float b = floor(x / wide);
        float seed = float(row) * 31.7;
        float u = (b + 0.5) / n;
        float mid = abs(u - 0.5);
        // Clustered in districts, thinning toward the screen's edges.
        float district = (0.25 + 0.75 * noise(vec2(mid * 16.0 + seed, 2.0))) * smoothstep(0.08, 0.17, mid) * (1.0 - 0.55 * smoothstep(0.3, 0.5, mid));
        float keep = step(1.0 - district * 1.4, hash(vec2(b, 3.1 + seed)));
        float tall = keep * (row == 0 ? 8.0 + 30.0 * hash(vec2(b, 7.7 + seed)) : 22.0 + 70.0 * pow(hash(vec2(b, 19.1 + seed)), 1.8)) * (0.6 + 0.6 * district);
        if (tall <= 0.0) continue;
        float inset = wide * (0.14 + 0.24 * hash(vec2(b, 5.3 + seed)));
        float side = min(x - b * wide, (b + 1.0) * wide - x) - inset;
        float sd = max(-side, above - tall);
        float body = 1.0 - smoothstep(-0.7, 0.7, sd);
        float spire = step(0.78, hash(vec2(b, 41.0 + seed))) * (1.0 - smoothstep(0.0, 0.9, abs(x - (b + 0.5) * wide)))
            * smoothstep(tall + 24.0, tall, above) * step(tall, above);
        // A few lit floors, faint bands across the glass.
        float floors = body * step(0.86, hash(vec2(b, floor(above / 6.0) + seed))) * step(1.5, side) * 0.05;
        float lit = (row == 0 ? 0.1 : 0.2) * glowLine(abs(sd), 0.7, CRISP) * smoothstep(0.0, 4.0, above);
        seen.x = max(seen.x, body * (row == 0 ? 0.6 : 0.9));
        seen.y += lit + spire * 0.4 + floors;
    }
    return seen;
}

// A wave through the grid from an impulse at `at`, `age` seconds old: a ring
// `speed` px a second out, squashed into the floor's perspective, `width`
// soft, fading as it goes.
float wave(vec2 px, vec2 at, float age, float speed, float width) {
    float r = length((px - at) * vec2(1.0, 2.4));
    return exp(-abs(r - age * speed) / width) * exp(-age * 1.6);
}

// Where impulse k touches the floor: the foot of the window it happened to
// (windows stand on the Grid), or its point itself.
vec2 foot(int k) {
    vec4 r = impulseRect(k);
    return vec2(impulses[k].x, r.y + r.w);
}

// How much the grid lights up at px, from everything that happened lately:
// cyan energy (x) and Clu's orange focus pulse (y).
vec2 gridLit(vec2 px) {
    vec2 lit = vec2(0.0);
    for (int i = 0; i < impulseCount; i++) {
        vec4 e = impulses[i];
        int kind = impulseKinds[i];
        // Calm, except where windows move: landing rings out bright, closing is a
        // gentle ring, focus sends a brief warm pulse into the floor.
        if (kind == LAND) lit.x += 3.6 * e.w * wave(px, foot(i), e.z, 900.0, 48.0);
        else if (kind == CLOSE) lit.x += 1.1 * wave(px, foot(i), e.z, 900.0, 60.0);
        else if (kind == OPEN && e.z < 0.6) {
            // Drawn in: the ring closes on the window's foot as it opens.
            float r = length((px - foot(i)) * vec2(1.0, 2.4));
            lit.x += 1.1 * exp(-abs(r - (1.0 - e.z / 0.6) * 900.0) / 50.0);
        } else if (kind == FOCUS && e.z < 0.9) {
            lit.y += 1.5 * e.w * wave(px, foot(i), e.z, 760.0, 55.0);
        }
    }
    return lit;
}


vec4 backdrop(vec2 px) {
    vec3 cyan = accent;
    float horizon = resolution.y * 0.40;
    vec3 col = background;
    vec3 light = vec3(0.0);

    // One pass over the windows: the nearest, for its circuit line and
    // pulses; the one whose glass this point is behind; the light pooled
    // round them, adding up in the seams; and the floor under them. It gives
    // near a window's foot, pulled toward it so the lines bend round its
    // weight, less as focus lifts it. Lit from the horizon, a pane throws its
    // shadow forward onto the floor before its foot, longer and softer as
    // focus lifts it; the floor seen through the glass stays lit (1 in full
    // shadow). A moving window trails its circuit as fading light outside
    // itself, drawn only within its five glows' reach (7 px out, to a
    // hundredth of a level) of where it was in the last 0.125 s.
    bool ground = px.y > horizon;
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0;
    vec2 pull = vec2(0.0);
    vec3 trail = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 90.0);
        vec4 r = w.rect;
        if (ground) {
            // The pull moves no point a hundredth of a px past 700 px.
            vec2 to = vec2(clamp(px.x, r.x, r.x + r.z), r.y + r.w) - px;
            if (abs(to.y) < 700.0 / 2.4)
                pull += to * 0.18 * (1.0 - 0.7 * w.lift) * w.alpha * exp(-length(to * vec2(1.0, 2.4)) / 70.0);
            float reach = 36.0 + 70.0 * w.lift;
            float below = px.y - (r.y + r.w);
            if (below >= -2.0 && below <= reach * 2.0) {
                float across = max(r.x - px.x, px.x - (r.x + r.z));
                float side = 1.0 - smoothstep(-12.0, 14.0 + 20.0 * w.lift, across);
                shadow = max(shadow, side * exp(-max(below, 0.0) / reach) * smoothstep(-2.0, 3.0, below) * w.alpha);
            }
        }
        float speed = length(w.velocity);
        if (speed >= 40.0 && w.d > 0.0 && edgeDistance(w) < 10.0 + glowReach(5.0 * 5.0 * 1.8 * 0.25, 6.6) + speed * 0.125) {
            float strength = wakeStrength(w, 1500.0);
            vec3 tint = i == focusedIndex ? ORANGE : cyan;
            for (int k = 1; k <= 5; k++) {
                float d = rectDistance(px, ago(w, 0.025 * float(k)), w.rounding);
                trail += tint * glowLine(abs(d - 10.0), 1.05, HALO) * (0.75 - 0.13 * float(k)) * strength;
            }
        }
    }
    float nearest = seen.nearest;
    int closest = seen.closest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    // The floor under every point, even above the horizon, so how far it
    // moves across a drawn pixel is taken here, where every pixel of a quad
    // takes it: a derivative in a branch that differs within a quad is
    // undefined on some drivers.
    vec2 world = floorAt(px + pull, horizon);
    vec2 unit = fwidth(px.x) / max(fwidth(world), vec2(1e-4));
    near = clamp(near, 0.0, 1.0);

    // Center vanishing-point Portal beam glow, shared across sky and floor reflection.
    float centerBeam = exp(-abs(px.x - resolution.x * 0.5) / (resolution.x * 0.11));

    if (ground) {
        // Lines 1.04 px wide; every 4th cell is a major sector line for Grid scale.
        vec2 cells = CELL * unit;
        float across = lines(world.x / CELL, 1.04 / cells.x, 0.5 * spread / cells.x);
        float along = lines(world.y / CELL, 1.04 / cells.y, 0.5 * spread / cells.y);
        float grid = max(across, along);
        if (spread > 0.0) grid += min(across, along) * (1.0 - grid);
        vec2 majorCells = (CELL * 4.0) * unit;
        float major = max(
            lines(world.x / (CELL * 4.0), 1.25 / majorCells.x, 0.5 * spread / majorCells.x),
            lines(world.y / (CELL * 4.0), 1.25 / majorCells.y, 0.5 * spread / majorCells.y)
        );
        // The floor fades into the distance by its depth on the screen, so
        // its glide never jumps when it comes round.
        float fade = exp(-(world.y - cycle(16.0) * 8.0 * CELL + 4.0 * CELL) / 2000.0);
        float shade = 1.0 - 0.7 * shadow;
        vec2 lit = gridLit(px);
        float totalLit = lit.x + lit.y;
        vec3 gridCol = mix(cyan, ORANGE, clamp(lit.y / max(totalLit + 0.5, 0.5), 0.0, 0.85));
        light += gridCol * (grid + major * 0.36) * fade * (0.42 + 0.9 * near) * (1.0 + totalLit) * shade;
        // The waves carry a soft band of their own, so they read through
        // frosted glass as well as in the seams.
        light += (cyan * lit.x + ORANGE * lit.y) * 0.06 * fade * shade;
        // Glossy black-glass floor reflection of the horizon mist and Portal beam.
        float belowH = px.y - horizon;
        light += cyan * (0.15 * exp(-belowH / 48.0) + 0.05 * exp(-belowH / 220.0)) * (1.0 + 0.45 * voice) * shade;
        light += mix(cyan, HOT_CYAN, 0.35) * centerBeam * 0.11 * exp(-belowH / 240.0) * shade;
        // The Portal's shaft mirrored in the floor, a thin streak broken by the glide.
        float dxc = abs(px.x - resolution.x * 0.5);
        float glint = 0.6 + 0.4 * sin(world.y * 0.08);
        light += HOT_CYAN * exp(-dxc / (1.5 + belowH * 0.03)) * exp(-belowH / 120.0) * 0.5 * glint * shade;

        // Four balanced light-cycle lanes with luminous ribbons and hot nose flares.
        vec2 c1 = lightCycle(world, unit.x, -5.0, 12.0, 0.18);
        vec2 c2 = lightCycle(world, unit.x, -2.0, 9.0, 0.52);
        vec2 c3 = lightCycle(world, unit.x, 2.0, 10.0, 0.12);
        vec2 c4 = lightCycle(world, unit.x, 5.0, 15.0, 0.72);
        light += (cyan * c1.x * 0.95 + HOT_CYAN * c1.y * 1.4) * fade;
        light += (mix(cyan, HOT_CYAN, 0.55) * c2.x * 1.05 + HOT_CYAN * c2.y * 1.8) * fade;
        light += (cyan * c3.x * 0.95 + HOT_CYAN * c3.y * 1.5) * fade;
        light += (ORANGE * c4.x * 1.2 + HOT_ORANGE * c4.y * 2.1) * fade;

        // Their walls of light, standing on the floor behind them.
        vec2 w1 = lightWall(px, horizon, -5.0, 12.0, 0.18);
        vec2 w2 = lightWall(px, horizon, -2.0, 9.0, 0.52);
        vec2 w3 = lightWall(px, horizon, 2.0, 10.0, 0.12);
        vec2 w4 = lightWall(px, horizon, 5.0, 15.0, 0.72);
        light += cyan * (w1.x + w3.x) + mix(cyan, HOT_CYAN, 0.4) * w2.x + ORANGE * w4.x * 1.15;
        light += HOT_CYAN * (w1.y + w2.y + w3.y) * 1.6 + HOT_ORANGE * w4.y * 2.0;
    } else {
        // Obsidian sky over a smooth band of haze along the horizon, thin
        // cloud lit from below, the distant city, and the Portal: a hairline
        // shaft of white light rising at the vanishing point.
        float above = horizon - px.y;
        float skyGlow = 0.3 * exp(-above / (44.0 + 34.0 * voice)) * (1.0 + 0.75 * voice)
            + 0.045 * exp(-above / 260.0);
        float beam = centerBeam * 0.07 * exp(-above / 300.0) * (1.0 + 0.5 * voice);
        float cloud = 0.05 * smoothstep(0.35, 0.85, noise(vec2(px.x * 0.0018, px.y * 0.016) + orbit(120.0, 1.5)))
            * exp(-above / 260.0) * smoothstep(0.0, 30.0, above);
        vec2 towers = city(px.x, above);
        float dxc = abs(px.x - resolution.x * 0.5);
        float shaft = (exp(-dxc / 1.2) * 0.8 * exp(-above / (70.0 + 60.0 * voice)) + exp(-dxc / 14.0) * 0.16 * exp(-above / 160.0)) * (1.0 + 0.6 * voice);
        light += cyan * (skyGlow + cloud) * (1.0 - towers.x) + mix(cyan, HOT_CYAN, 0.3) * (beam + towers.y);
        light += HOT_CYAN * shaft;
    }
    // Crisp continuous horizon seam tying sky mist and glossy floor reflection together.
    float hLine = glowLine(abs(px.y - horizon), 1.0, vec2(0.28, 5.0));
    light += mix(cyan, HOT_CYAN, 0.35) * hLine * (0.34 + 0.28 * voice) * (0.7 + 0.5 * centerBeam);
    // The Portal's anamorphic flare, a long streak along the horizon.
    vec2 fromPortal = vec2(px.x - resolution.x * 0.5, px.y - horizon);
    float flare = exp(-abs(fromPortal.y) / 2.2) * exp(-abs(fromPortal.x) / (resolution.x * 0.12)) * 0.7
        + exp(-length(fromPortal * vec2(0.25, 1.0)) / 9.0) * 0.6;
    light += HOT_CYAN * flare * (1.0 + 0.5 * voice);

    // A circuit line around every window, 10 px off its edge (cleanly outside
    // the 6 px glass slab), with two pulses chasing round it; Clu's orange
    // around the focused one.
    if (closest >= 0 && nearest > 0.0 && nearest < 60.0) {
        Window c = window(px, closest);
        bool isFocus = closest == focusedIndex;
        vec3 tint = isFocus ? ORANGE : cyan;
        vec3 hot = isFocus ? HOT_ORANGE : HOT_CYAN;
        float circuit = glowLine(abs(nearest - 10.0), 0.95, CRISP);
        float around = around(px, c.rect);
        float pulse = 0.0;
        for (int k = 0; k < 2; k++) {
            float ahead = fract(cycle(isFocus ? 4.0 : 8.0) - around + float(k) * 0.5);
            pulse += exp(-ahead * 30.0) * 3.0;
        }
        // Focus taken: the circuit flashes.
        for (int i = 0; i < impulseCount; i++)
            if (impulseKinds[i] == FOCUS && impulseWindows[i] == closest)
                pulse += 1.4 * exp(-impulses[i].z * 3.0);
        float vBoost = isFocus ? (1.0 + 0.35 * voice) : 1.0;
        vec3 cTint = mix(tint, hot, clamp(pulse * 0.18, 0.0, 0.55));
        light += cTint * circuit * (0.48 + pulse) * vBoost * c.alpha;
    }

    light += trail;

    // The glass catches the Grid's light: behind each window the world draws
    // the sheen that falls on it, a soft diagonal streak whose place follows
    // the window across the screen, as a real reflection slides when the pane
    // moves, and the horizon's glow along its upper glass. Only the glass
    // shows it; the window's text stays over it, opaque.
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float streak = glassStreak(px, r);
        float top = exp(-(px.y - r.y) / 90.0);
        light += mix(cyan, vec3(1.0), 0.5) * (0.045 * streak + 0.05 * top) * o.alpha;
    }

    // Light pools in the seams between windows.
    light += cyan * near * (1.0 - inside) * 0.12;

    // The bar's lower edge is a line of light, with pulses running along it
    // both ways, and a little of it fills the glass bar above.
    float below;
    if (atBar(px, below)) {
        float edge = glowLine(abs(below), 1.2, HALO);
        float along = px.x / resolution.x;
        float a1 = fract(cycle(6.0) - along), a2 = fract(along + cycle(10.0));
        float pulses = exp(-a1 * 25.0) * smoothstep(0.0, 0.004, a1) * 2.5 + exp(-a2 * 25.0) * smoothstep(0.0, 0.004, a2) * 1.5;
        light += cyan * edge * (0.5 + pulses);
        light += cyan * 0.06 * step(below, 0.0);
    }

    // A lens's falloff: the corners dim, so the eye rests on the windows.
    // Drawn coarse, the world is the glass's alone (its frost and the
    // frames' sides), and it is folded to the light the glass reads.
    vec2 lens = px / resolution - 0.5;
    light *= 1.0 - 0.6 * dot(lens, lens);
    col += 1.0 - exp(-light * 1.3);
    return vec4(spread > 0.0 ? underGlass(col) : col, 1.0);
}

// Each window's edge (specs/depth.md, part 2): a slab of glass standing on the
// Grid. Its outer six pixels show the world from behind them, the way the
// side of a thick pane bends it, and its rim is a crisp line of the window's own
// light, brighter toward the horizon it is lit from and as focus lifts it;
// orange on the focused window, as the circuit is.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 30.0) return vec4(0.0);
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    bool focus = w.i == focusedIndex;
    float lift = w.lift;
    float flare = windowFlare(w.i, 1.4);
    vec3 tint = focus ? ORANGE : accent;
    vec3 hot = focus ? HOT_ORANGE : HOT_CYAN;
    float edge = glassSide(d, 6.0);
    float toward = 0.62 + 0.38 * clamp(-n.y, 0.0, 1.0);
    // One look at the world 10 px in behind the glass: what the edge bends
    // into view, and light passing behind the window, a cycle or a wave,
    // which catches its rim.
    vec3 behind = d < 12.0 ? worldAt(px - n * 10.0).rgb : background;
    float passing = smoothstep(0.15, 0.6, dot(behind, vec3(0.3, 0.5, 0.2)));
    float rim = glowLine(abs(d - 0.5), focus ? 1.25 : 1.0, CRISP) * toward * (1.05 + 0.85 * lift + 1.5 * passing + 0.75 * flare);
    vec3 rimCol = mix(tint, hot, clamp((toward - 0.6) * 0.85 + passing * 0.45, 0.0, 0.55)) * rim;
    rimCol = 1.0 - exp(-rimCol * 1.25);
    // Clu's orange burns round the focused window: a soft halo off its rim.
    float halo = focus ? (0.2 + 0.1 * lift + 0.25 * flare) * exp(-max(d, 0.0) / 7.0) * step(0.0, d) : 0.0;
    rimCol += ORANGE * halo;
    float a = clamp(max(max(edge * 0.9, min(rim, 1.0)), halo), 0.0, 1.0);
    vec3 col = behind * 1.12 * edge * 0.9 * (1.0 - halo) + rimCol;
    return vec4(col, a);
}
