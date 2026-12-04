// omarchy-cinema contract 16
// Everforest: a misty Pacific Northwest cedar forest seen from the canopy.
// Rows of cedar tops recede into cool fog, the nearest darkest; mist drifts
// slowly between the rows and sage-gold light falls in shafts through
// the gaps. Every window is a pane of slate-moss glass resting in the
// canopy, its edge a soft rounded bevel, the focused one ringed in calm sage.
// Dictating wakes fireflies along the forest floor.

const vec3 FLOOR = vec3(0.078, 0.098, 0.100);
const vec3 MOSS = vec3(0.176, 0.208, 0.231);
const vec3 FOG = vec3(0.300, 0.345, 0.338);
const vec3 HIGH_FOG = vec3(0.420, 0.468, 0.428);
const vec3 CEDAR_FAR = vec3(0.218, 0.258, 0.256);
const vec3 CEDAR_MID = vec3(0.160, 0.198, 0.196);
const vec3 CEDAR_NEAR = vec3(0.088, 0.112, 0.108);
const vec3 SAGE = vec3(0.655, 0.753, 0.502);
const vec3 SHAFT = vec3(0.880, 0.880, 0.700);
const vec3 TEAL = vec3(0.514, 0.753, 0.573);
const vec3 PARCHMENT = vec3(0.827, 0.776, 0.667);
const vec3 FIREFLY = vec3(0.860, 0.930, 0.560);
// The sun is high to the upper left, behind the canopy.
const vec2 SUN_DIR = vec2(0.42, 0.907);

float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int k = 0; k < 3; k++) {
        s += a * noise(p);
        p = p * 2.03 + vec2(17.1, 9.4);
        a *= 0.5;
    }
    return s / 0.875;
}

// One row of cedar tops: how much of a cedar covers px. Each tree is a
// narrow cone with tiers of drooping boughs; `base` is where the row's
// trunks vanish into the fog, `tall` its tallest top, `spacing` the trees'
// spacing, all in px; `seed` keeps rows apart.
float cedars(vec2 px, float base, float tall, float spacing, float seed, float soft) {
    float cover = 0.0;
    float cell = floor(px.x / spacing);
    for (int k = -1; k <= 1; k++) {
        float c = cell + float(k);
        float h = tall * (0.55 + 0.45 * hash(vec2(c, seed)));
        float cx = (c + 0.5 + 0.6 * (hash(vec2(c, seed + 3.1)) - 0.5)) * spacing;
        float top = base - h;
        float up = (px.y - top) / h;
        if (up < 0.0) continue;
        // Tiers of boughs: each widens and droops, so the cone's edge is a
        // soft saw-tooth instead of a straight line.
        float tier = fract(up * (5.0 + 3.0 * hash(vec2(c, seed + 7.7))));
        float half_ = spacing * 0.58 * pow(min(up, 1.0), 0.72) * (0.74 + 0.26 * tier);
        float edge = abs(px.x - cx) - half_;
        cover = max(cover, 1.0 - smoothstep(-soft, soft + spread, edge));
    }
    return cover;
}

// The forest's broad light: fog thickening toward the canopy's light above
// and shafts of it falling through, drifting slowly on closed loops as the
// canopy parts. This is all the glass shows of the forest. `lift`
// brightens the shafts (voice, a landing); `shafts` says where they fall.
vec3 canopyLight(vec2 px, float lift, out float shafts) {
    vec2 uv = px / resolution;
    vec3 col = mix(HIGH_FOG, FOG, smoothstep(0.0, 0.45, uv.y));
    col = mix(col, MOSS, smoothstep(0.35, 1.0, uv.y));
    vec2 across = vec2(SUN_DIR.y, -SUN_DIR.x);
    float u = dot(px, across) / resolution.x;
    float gaps = noise(vec2(u * 7.0, 0.0) + orbit(120.0, 1.6));
    float fine = noise(vec2(u * 19.0, 3.0) + orbit(60.0, 1.2));
    shafts = pow(smoothstep(0.42, 0.95, gaps * 0.75 + fine * 0.35), 1.6) * smoothstep(1.05, 0.05, uv.y);
    return mix(col, SHAFT, shafts * (0.10 + 0.10 * lift));
}

// The forest in that light: three rows of cedars receding into the fog,
// mist drifting between the rows, the shafts showing in the air between the
// trees. `stir` pushes the mist (a moving pane parting it).
vec3 forest(vec2 px, vec3 light, float shafts, vec2 stir, float lift) {
    vec2 uv = px / resolution;
    vec2 m = px * vec2(0.0016, 0.0042) + stir;
    float mist = fbm(m + orbit(180.0, 1.4) + vec2(cycle(360.0) * 6.0, 0.0));
    float mist2 = noise(m * 1.7 + vec2(4.0, 1.0) - orbit(120.0, 1.1));

    float far = cedars(px, resolution.y * 0.74, resolution.y * 0.34, 84.0, 1.0, 3.0);
    float mid = cedars(px + vec2(31.0, 0.0), resolution.y * 0.92, resolution.y * 0.38, 140.0, 2.0, 1.8);
    float near = cedars(px + vec2(57.0, 0.0), resolution.y * 1.10, resolution.y * 0.44, 240.0, 3.0, 1.2);

    vec3 col = mix(light, CEDAR_FAR, far * 0.80);
    col = mix(col, FOG, smoothstep(0.35, 0.85, mist) * 0.38 * smoothstep(0.25, 0.75, uv.y));
    col = mix(col, CEDAR_MID, mid * 0.90);
    col = mix(col, mix(FOG, HIGH_FOG, 0.3), smoothstep(0.40, 0.90, mist2) * 0.26 * smoothstep(0.45, 0.95, uv.y));
    col = mix(col, CEDAR_NEAR, near);
    col = mix(col, FLOOR, smoothstep(0.82, 1.0, uv.y) * 0.6);

    // The shafts glow in the air between the trees, softer on the boughs,
    // and catch the tips of the middle row in sage.
    col = mix(col, SHAFT, shafts * (1.0 - 0.55 * max(near, mid * 0.7)) * (0.08 + 0.06 * lift));
    return mix(col, mix(SAGE, SHAFT, 0.4), shafts * mid * (1.0 - near) * (0.10 + 0.08 * lift));
}

// Fireflies along the forest floor while dictating: soft points rising and
// fading, as many as the voice is loud.
float fireflies(vec2 px) {
    if (voice < 0.01) return 0.0;
    float rise = resolution.y - px.y;
    if (rise > resolution.y * 0.55) return 0.0;
    vec2 cell = floor(px / 72.0);
    float sum = 0.0;
    for (int k = 0; k < 2; k++) {
        vec2 c = cell + vec2(0.0, float(k));
        float seed = hash(c + 5.3);
        float t = fract(cycle(12.0) + seed);
        vec2 at = (c + vec2(0.2 + 0.6 * hash(c + 1.7), 1.0 - t)) * 72.0 + vec2(sin(t * TAU + seed * 9.0) * 10.0, 0.0);
        float r = length(px - at);
        float lit = step(seed, voice * 0.9) * sin(t * 3.14159);
        sum += lit * (exp(-r / (2.5 + spread)) + 0.35 * exp(-r / 14.0));
    }
    return sum * smoothstep(resolution.y * 0.55, resolution.y * 0.25, rise);
}

// One-shot answers: x = mist light, y = sage ink, z = shaft light.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.4) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // The mist closes over where the pane was, a soft ring thinning.
            float front = closingFront(px, e);
            if (front > 140.0) continue;
            float g = swell(age, 0.12, 1.0);
            a.x += exp(-front / 34.0) * 0.55 * g;
            a.y += (1.0 - smoothstep(0.6, 2.0, front)) * 0.35 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 380.0) continue;
        if (kind == OPEN) {
            // A new leaf unfurls: a sage line settling onto the pane.
            if (age > 0.8) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.15, 0.8);
            a.y += (1.0 - smoothstep(0.6, 2.2, on)) * 0.80 * g;
            a.x += exp(-on / 22.0) * 0.30 * g;
        } else if (kind == LAND) {
            // Light shivers out through the canopy from where it settled.
            float f = d - age * 300.0;
            float g = (1.0 - smoothstep(0.0, 1.4, age)) * exp(-age * 1.4) * e.w;
            a.z += exp(-abs(f) / 60.0) * 1.2 * g;
            a.x += exp(-abs(f) / 26.0) * 0.45 * g;
            a.y += (1.0 - smoothstep(0.8, 2.6, abs(f - 18.0))) * 0.45 * g;
        } else if (kind == FOCUS) {
            a.y += 0.55 * focusWarmth(d, e);
            a.z += 0.6 * focusWarmth(d, e);
        }
    }
    return a;
}

// A moving pane parts the mist: pale ribbons trailing from its corners and
// the fog it pushes aside.
void wake(vec2 px, Window w, inout float trail, inout vec2 stir) {
    float speed = length(w.velocity);
    if (speed < 40.0) return;
    float k = wakeStrength(w, 1100.0);
    vec4 r = w.rect;
    vec2 tail = -w.velocity * 0.28;
    for (int c = 0; c < 4; c++) {
        vec2 a = r.xy + r.zw * vec2(float(c & 1), float(c >> 1));
        float t = clamp(dot(px - a, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
        float dist = segment(px, a, a + tail);
        trail += exp(-dist / (4.0 + 22.0 * t)) * (1.0 - t) * 0.85 * k;
    }
    float behind = rectDistance(px, ago(w, 0.12), w.rounding);
    stir -= w.velocity * 0.0009 * k * exp(-max(behind, 0.0) / 80.0);
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float near = 0.0, lifted = 0.0, focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        near += exp(-d / 70.0) * w.alpha;
        if (w.lift > 0.0) lifted = max(lifted, w.lift * exp(-d / 110.0) * w.alpha);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    near = clamp(near, 0.0, 1.0);

    // Second look at the windows, only outside them: shadows and wakes.
    float shadow = 0.0, trail = 0.0;
    vec2 stir = vec2(0.0);
    if (nearest > -1.0) {
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, SUN_DIR, 14.0 + 26.0 * w.lift, 22.0 + 30.0 * w.lift));
            wake(px, w, trail, stir);
        }
    }

    vec3 a = answers(px);
    float lift = voice * 0.8 + min(a.z, 1.5);
    float shafts;
    vec3 light = canopyLight(px, lift, shafts);

    // Under the glass only the canopy's broad light shows, held low so
    // text reads; the forest itself is drawn only where it is seen.
    vec3 col = mix(light, MOSS, 0.45);
    if (nearest > -1.0) {
        vec3 world = forest(px, light, shafts, stir, lift);

        // Mist gathers softly round the panes; a lifted pane catches more light.
        world = mix(world, FOG, near * 0.10);
        world = mix(world, SHAFT, lifted * 0.08);
        world = mix(world, FLOOR, shadow * 0.45);

        // Calm sage glow round the focused pane, following its rounding.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 60.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.4) : 0.0;
            world = mix(world, SAGE, exp(-max(fd, 0.0) / 18.0) * (0.20 + 0.16 * flare) * focusAlpha);
        }

        // Answers and wakes, sage ink kept off the glass.
        float clear = smoothstep(4.0, 14.0, nearest);
        world = mix(world, SAGE, min(a.y, 1.0) * 0.75 * clear);
        world = mix(world, mix(HIGH_FOG, PARCHMENT, 0.3), min(a.x + trail, 1.0) * 0.60 * clear);
        world += FIREFLY * fireflies(px) * 0.8 * clear;
        col = mix(world, col, inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float top = exp(-max(px.y - r.y, 0.0) / 110.0);
        col = mix(col, SHAFT, (0.05 * glassStreak(px, r) + 0.05 * top) * o.alpha * inside);
    }

    // The bar's lower edge: a fine sage hairline with mist above it.
    float below;
    if (atBar(px, below)) {
        col = mix(col, MOSS, 0.35 * step(below, 0.0));
        col = mix(col, SAGE, (1.0 - smoothstep(0.3, 1.1, abs(below))) * 0.45);
        col = mix(col, SAGE, exp(-max(below, 0.0) / 14.0) * step(0.0, below) * 0.06);
    }
    return vec4(col, 1.0);
}

// Each pane's edge: a soft rounded bevel of slate-moss glass. The forest just
// outside bends through its outer pixels, the edge facing the canopy's light
// catches a parchment glint, a calm moss-grey hairline holds it at rest, and
// the focused pane wears one sage line in a soft sage glow.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 20.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.5);
    vec3 outside = worldAt(px + n * 10.0).rgb;
    float lit = max(dot(n, -SUN_DIR), 0.0);

    float edge = glassSide(d, 5.0);
    vec3 bent = mix(outside, SHAFT, 0.16 + 0.10 * lit);
    vec3 rest = mix(vec3(0.33, 0.39, 0.37), PARCHMENT, 0.35 * lit);
    vec3 tint = focus ? mix(SAGE, TEAL, 0.25 * (1.0 - lit)) : rest;
    float line = focus
        ? (1.0 - smoothstep(0.8, 1.8, abs(d - 0.9))) * 0.95
        : (1.0 - smoothstep(0.35, 1.2, abs(d - 0.5))) * 0.72;
    float glint = line * lit * 0.30;
    float halo = focus ? exp(-max(d, 0.0) / 9.0) * step(0.0, d) * (0.20 + 0.18 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.62, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.62 * (1.0 - line) + tint * line + PARCHMENT * glint + SAGE * halo;
    return vec4(min(col, vec3(a)), a);
}
