// omarchy-cinema contract 17
// Tron Legacy: the Sea of Simulation. An obsidian sea under a storm-dark sky
// rolls lines of light toward the shore; the Portal burns white on the
// horizon past the Outlands' ridges and shatters into glints on the water,
// and a Solar Sailer rides its beam across the sky. The windows stand in the
// sea: what happens to them rings out over the water as ripples, cyan, and
// Clu's orange for focus.

const vec3 ORANGE = vec3(1.0, 0.50, 0.08);
const vec3 HOT_CYAN = vec3(0.86, 0.99, 1.0);
const vec3 HOT_ORANGE = vec3(1.0, 0.90, 0.68);
const vec3 SAILER = vec3(1.0, 0.88, 0.62);
const vec2 HALO = vec2(0.25, 6.0); // how the sea's lines glow (glowLine)
const vec2 CRISP = vec2(0.22, 3.2); // tighter halo for fine circuits and rims

// The light the glass reads: each colour's chroma raised by half in linear
// light, then each colour brighter than KNEE folded smoothly under CEILING,
// keeping its hue, so the sea and the Portal glow through the glass in cyan
// and orange, and the glass holds muted text at 4.5:1 over all of it.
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

// The water under the point, in sea units: x across, z away from the viewer.
vec2 seaAt(vec2 px, float horizon) {
    float dy = max(px.y - horizon, 0.5);
    float depth = 140.0 * resolution.y / dy;
    return vec2((px.x - resolution.x * 0.5) * depth / resolution.y, depth);
}

// The integral from 0 to x of a line's crisp core, 1 - smoothstep(0, w, |x|).
float coreArea(float x, float w) {
    float u = min(abs(x) / w, 1.0);
    return sign(x) * (min(abs(x), w) - w * u * u * u * (1.0 - 0.5 * u));
}

// Lines at every whole number of x, each a crisp core w wide round it, the
// mean over x - h to x + h (contract.glsl's spread); w and h in x's units.
float linesArea(float x, float w) {
    return floor(x + 0.5) * 2.0 * coreArea(0.5, w) + coreArea(fract(x + 0.5) - 0.5, w);
}

float lines(float x, float w, float h) {
    float at = fract(x + 0.5) - 0.5;
    if (h <= 0.0) return 1.0 - smoothstep(0.0, w, abs(at));
    return (linesArea(at + h, w) - linesArea(at - h, w)) / (2.0 * h);
}

// Where the waves stand at a point of the sea: whole numbers are crests,
// rolling toward the shore, one past every 15 seconds, bent by two swells.
// A finer chop rides between them at three times the count.
float swellPhase(vec2 sea) {
    return sea.y / 46.0
        + 0.32 * sin(sea.x / 130.0 + cycle(30.0) * TAU)
        + 0.16 * sin((sea.x * 0.7 - sea.y * 0.35) / 48.0 - cycle(20.0) * TAU)
        + cycle(15.0);
}

// The Outlands: a low jagged ridge along the horizon, parted round the Portal.
float ridge(float x) {
    float u = x / resolution.x;
    float mid = abs(u - 0.5);
    float r = noise(vec2(u * 9.0, 1.0)) * 0.6 + noise(vec2(u * 31.0, 4.0)) * 0.28 + noise(vec2(u * 97.0, 7.0)) * 0.12;
    return (4.0 + 34.0 * r * r) * smoothstep(0.06, 0.2, mid);
}

// A ripple from an impulse at `at`, `age` seconds old: three rings `speed`
// px a second out, squashed into the sea's perspective, `width` soft,
// fading as they go.
float ripple(vec2 px, vec2 at, float age, float speed, float width) {
    float r = length((px - at) * vec2(1.0, 2.6));
    float front = age * speed;
    float rings = 0.0;
    for (int k = 0; k < 3; k++) {
        float ring = front - float(k) * 34.0;
        rings += step(0.0, ring) * exp(-abs(r - ring) / width) * (1.0 - 0.28 * float(k));
    }
    return rings * exp(-age * 1.5);
}

// Where impulse k meets the water: the foot of the window it happened to.
vec2 foot(int k) {
    vec4 r = impulseRect(k);
    return vec2(impulses[k].x, r.y + r.w);
}

// How much the sea lights up at px from everything that happened lately:
// cyan (x) and Clu's orange focus (y).
vec2 seaLit(vec2 px) {
    vec2 lit = vec2(0.0);
    for (int i = 0; i < impulseCount; i++) {
        vec4 e = impulses[i];
        int kind = impulseKinds[i];
        if (kind == LAND) lit.x += 3.0 * e.w * ripple(px, foot(i), e.z, 720.0, 30.0);
        else if (kind == CLOSE) lit.x += 1.1 * ripple(px, foot(i), e.z, 620.0, 40.0);
        else if (kind == OPEN && e.z < 0.6) {
            // Drawn in: the rings close on the window's foot as it opens.
            float r = length((px - foot(i)) * vec2(1.0, 2.6));
            lit.x += 1.1 * exp(-abs(r - (1.0 - e.z / 0.6) * 760.0) / 40.0);
        } else if (kind == FOCUS && e.z < 1.0) {
            lit.y += 2.2 * e.w * ripple(px, foot(i), e.z, 600.0, 36.0);
        }
    }
    return lit;
}

vec4 backdrop(vec2 px) {
    vec3 cyan = accent;
    float horizon = resolution.y * 0.46;
    vec3 col = background;
    vec3 light = vec3(0.0);

    // One pass over the windows: the nearest, for its circuit; the one whose
    // glass this point is behind; the light pooled round them; and a moving
    // window's wake, its circuit trailing as fading light, drawn only within
    // its five glows' reach of where it was in the last 0.125 s.
    Seen seen = UNSEEN;
    float near = 0.0;
    vec3 trail = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 90.0);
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
    near = clamp(near, 0.0, 1.0);

    // The sea under every point and its waves' phase, taken where every
    // pixel of a quad takes them: a derivative in a branch that differs
    // within a quad is undefined on some drivers.
    vec2 sea = seaAt(px, horizon);
    float phase = swellPhase(sea);
    float perPx = fwidth(phase) / max(fwidth(px.x), 1e-4);
    float dxc = abs(px.x - resolution.x * 0.5);
    vec2 fromPortal = vec2(px.x - resolution.x * 0.5, px.y - horizon);

    if (px.y > horizon) {
        float belowH = px.y - horizon;
        vec2 lit = seaLit(px);
        float totalLit = lit.x + lit.y;
        float fade = exp(-sea.y / 2200.0);
        // Crests: lines of light that break up and gather again as they roll.
        float crest = lines(phase, 1.15 * perPx, 0.5 * spread * perPx);
        float chop = lines(phase * 3.0, 3.0 * perPx, 1.5 * spread * perPx);
        float breakup = smoothstep(0.32, 0.62, noise(sea * vec2(0.011, 0.005) + vec2(floor(phase + 0.5) * 3.7, 0.0) + orbit(60.0, 0.6)));
        crest = crest * (0.25 + 0.95 * breakup) + chop * 0.22 * breakup;
        float shore = 1.0 + 0.9 * voice * exp(-(resolution.y - px.y) / 160.0);
        vec3 crestCol = mix(cyan, ORANGE, clamp(lit.y / max(totalLit + 0.5, 0.5), 0.0, 0.85));
        light += crestCol * crest * fade * (0.5 + 0.45 * near) * (1.0 + totalLit) * shore;
        // The ripples carry a soft band of their own, so they read through
        // frosted glass as well as in the seams.
        light += (cyan * lit.x + ORANGE * lit.y) * 0.07 * fade;
        // Haze on the far water, and the Portal shattered into glints.
        light += cyan * (0.16 * exp(-belowH / 40.0) + 0.04 * exp(-belowH / 200.0)) * (1.0 + 0.45 * voice);
        float glints = pow(0.5 + 0.5 * cos(phase * TAU * 2.0), 10.0);
        float column = exp(-dxc / (2.0 + belowH * 0.16)) * exp(-belowH / 380.0);
        light += HOT_CYAN * column * (0.08 + 0.9 * glints) * (1.0 + 0.5 * voice);
    } else {
        // Storm-dark sky: haze along the horizon, cloud lit from beneath by
        // the Portal, the Outlands' ridge, the Portal's shaft, and the Solar
        // Sailer's beam with the Sailer riding it.
        float above = horizon - px.y;
        float sky = 0.26 * exp(-above / (40.0 + 30.0 * voice)) * (1.0 + 0.75 * voice) + 0.04 * exp(-above / 260.0);
        float c = noise(vec2(px.x * 0.0022, px.y * 0.011) + orbit(120.0, 1.2)) * 0.65
            + noise(vec2(px.x * 0.007, px.y * 0.03) - orbit(60.0, 0.8)) * 0.35;
        float cloud = smoothstep(0.42, 0.78, c) * (0.04 + 0.14 * exp(-dxc / (resolution.x * 0.18))) * exp(-above / 300.0) * smoothstep(0.0, 24.0, above);
        float r = ridge(px.x);
        float rd = above - r;
        float land = 1.0 - smoothstep(-0.7, 0.7, rd);
        float rim = glowLine(abs(rd), 0.7, CRISP) * 0.14 * smoothstep(1.0, 5.0, r);
        float shaft = (exp(-dxc / 1.2) * 0.8 * exp(-above / (80.0 + 60.0 * voice)) + exp(-dxc / 14.0) * 0.16 * exp(-above / 170.0)) * (1.0 + 0.6 * voice);
        vec2 a = vec2(-0.05, 0.31) * resolution, b = vec2(1.05, 0.12) * resolution;
        float beam = glowLine(segment(px, a, b), 0.9, CRISP) * 0.3;
        float along = dot(px - a, b - a) / dot(b - a, b - a);
        float at = cycle(60.0) * 1.3 - 0.15;
        float sailer = exp(-length(px - mix(a, b, at)) / 4.0) * 1.6
            + glowLine(segment(px, a, b), 1.1, CRISP) * exp(-max(at - along, 0.0) * 9.0) * step(along, at) * 0.9;
        light += cyan * (sky + cloud) * (1.0 - land) + mix(cyan, HOT_CYAN, 0.3) * (rim + beam) + HOT_CYAN * shaft;
        light += SAILER * sailer * (1.0 - land);
    }
    // The horizon, a crisp seam of light, and the Portal's anamorphic flare.
    light += mix(cyan, HOT_CYAN, 0.35) * glowLine(abs(px.y - horizon), 1.0, vec2(0.28, 5.0)) * (0.3 + 0.28 * voice);
    float flare = exp(-abs(fromPortal.y) / 2.2) * exp(-abs(fromPortal.x) / (resolution.x * 0.14)) * 0.7
        + exp(-length(fromPortal * vec2(0.25, 1.0)) / 9.0) * 0.6;
    light += HOT_CYAN * flare * (1.0 + 0.5 * voice);

    // A circuit line round every window, 10 px off its edge, with two pulses
    // chasing round it; Clu's orange round the focused one.
    if (closest >= 0 && nearest > 0.0 && nearest < 60.0) {
        Window c = window(px, closest);
        bool isFocus = closest == focusedIndex;
        vec3 tint = isFocus ? ORANGE : cyan;
        vec3 hot = isFocus ? HOT_ORANGE : HOT_CYAN;
        float circuit = glowLine(abs(nearest - 10.0), 0.95, CRISP);
        float lap = around(px, c.rect);
        float pulse = 0.0;
        for (int k = 0; k < 2; k++) pulse += exp(-fract(cycle(isFocus ? 4.0 : 8.0) - lap + float(k) * 0.5) * 30.0) * 3.0;
        // Focus taken: the circuit flashes.
        for (int i = 0; i < impulseCount; i++)
            if (impulseKinds[i] == FOCUS && impulseWindows[i] == closest) pulse += 1.4 * exp(-impulses[i].z * 3.0);
        float vBoost = isFocus ? 1.0 + 0.35 * voice : 1.0;
        light += mix(tint, hot, clamp(pulse * 0.18, 0.0, 0.55)) * circuit * (0.4 + pulse) * vBoost * c.alpha;
    }
    light += trail;

    // The glass catches the sea's light: a soft diagonal streak that slides
    // as the pane moves, and the horizon's glow along its upper glass.
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        light += mix(cyan, vec3(1.0), 0.5) * (0.045 * glassStreak(px, r) + 0.05 * exp(-(px.y - r.y) / 90.0)) * o.alpha;
    }

    // Light pools in the seams between windows.
    light += cyan * near * (1.0 - inside) * 0.12;

    // The bar's lower edge is a line of light with pulses running along it
    // both ways, and a little of it fills the glass bar above.
    float below;
    if (atBar(px, below)) {
        float along = px.x / resolution.x;
        float a1 = fract(cycle(6.0) - along), a2 = fract(along + cycle(10.0));
        float pulses = exp(-a1 * 25.0) * smoothstep(0.0, 0.004, a1) * 2.5 + exp(-a2 * 25.0) * smoothstep(0.0, 0.004, a2) * 1.5;
        light += cyan * glowLine(abs(below), 1.2, HALO) * (0.5 + pulses);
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

// Each window's edge: a slab of glass standing in the sea. Its outer six
// pixels show the world bent through them, and its rim is a crisp line of
// the window's own light, brighter toward the horizon and as focus lifts it,
// catching light that passes behind; Clu's orange burns round the focused one.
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
    vec3 behind = d < 12.0 ? worldAt(px - n * 10.0).rgb : background;
    float passing = smoothstep(0.15, 0.6, dot(behind, vec3(0.3, 0.5, 0.2)));
    float rim = glowLine(abs(d - 0.5), focus ? 1.25 : 1.0, CRISP) * toward * (1.05 + 0.85 * lift + 1.5 * passing + 0.75 * flare);
    vec3 rimCol = mix(tint, hot, clamp((toward - 0.6) * 0.85 + passing * 0.45, 0.0, 0.55)) * rim;
    rimCol = 1.0 - exp(-rimCol * 1.25);
    float halo = focus ? (0.2 + 0.1 * lift + 0.25 * flare) * exp(-max(d, 0.0) / 7.0) * step(0.0, d) : 0.0;
    rimCol += ORANGE * halo;
    float a = clamp(max(max(edge * 0.9, min(rim, 1.0)), halo), 0.0, 1.0);
    vec3 col = behind * 1.12 * edge * 0.9 * (1.0 - halo) + rimCol;
    return vec4(col, a);
}
