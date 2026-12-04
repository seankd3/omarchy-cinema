// omarchy-cinema contract 16
// Jade Horse: a slab of deep carved celadon jade in a dark studio. The
// stone's surface is softly sculpted and lit from above; mineral veins run
// through it at two depths, and jade-green light glows up from inside it,
// slowly drifting like light through translucent stone, gathering under and
// around every window as if each were a lamp sunk into the jade. The focused
// window's carved bevel glows from within. Dictating, the stone breathes.

const vec3 STONE = vec3(0.078, 0.149, 0.125);
const vec3 STONE_DEEP = vec3(0.039, 0.090, 0.075);
const vec3 STONE_LIGHT = vec3(0.150, 0.262, 0.215);
const vec3 CLOUD = vec3(0.235, 0.380, 0.320);
const vec3 CELADON = vec3(0.545, 0.796, 0.694);
const vec3 PALE = vec3(0.780, 0.900, 0.840);
const vec3 VEIN = vec3(0.420, 0.620, 0.540);
const vec3 INNER = vec3(0.300, 0.620, 0.500);
const vec3 SHADE = vec3(0.020, 0.045, 0.038);
// The studio light falls from the upper left.
const vec2 LIGHT = vec2(-0.45, -0.89);

float fbm3(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int k = 0; k < 3; k++) {
        s += a * noise(p);
        p = p * 2.07 + vec2(5.3, 11.9);
        a *= 0.5;
    }
    return s / 0.875;
}

// The carved surface's height at p, a broad sculpted swell.
float carving(vec2 p) {
    return fbm3(p * 0.0025 + vec2(3.0, 7.0));
}

// Veins at p: long wandering threads where a stretched, warped field crosses
// its middle, broken into lengths that fade in and out as veins in stone
// do; `scale` is px across a vein's wander, `width` its width in field units.
float veins(vec2 p, float scale, float width, float seed) {
    vec2 q = p / scale;
    q += vec2(noise(q * 0.5 + seed), noise(q * 0.5 + seed + 4.7)) * 1.4;
    float f = noise(mat2(0.8, 0.6, -0.6, 0.8) * q * vec2(1.0, 2.4) + seed);
    float lengths = smoothstep(0.35, 0.7, noise(q * 0.35 + seed + 2.0));
    return exp(-abs(f - 0.5) / width) * lengths;
}

// The stone's inner light at p, drifting slowly: soft clouds of
// luminescence, brighter low in the slab.
float innerLight(vec2 p) {
    vec2 uv = p / resolution;
    float drift = fbm3(p * 0.0018 + orbit(240.0, 1.3)) * 0.7 + noise(p * 0.0035 - orbit(120.0, 0.9)) * 0.3;
    float low = exp(-pow((uv.x - 0.55) * 1.6, 2.0) - pow((uv.y - 0.95) * 1.8, 2.0));
    return smoothstep(0.35, 0.85, drift) * 0.6 + low * 0.5;
}

// One-shot answers: x = inner light, y = celadon ink, z = vein light.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.5) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // The lamp goes out: its light sinks back into the stone.
            float front = closingFront(px, e);
            if (front > 160.0) continue;
            float g = swell(age, 0.1, 1.0);
            a.x += exp(-front / 40.0) * 0.6 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 420.0) continue;
        if (kind == OPEN) {
            // Light wells up through the stone and settles round the window.
            if (age > 0.8) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.15, 0.8);
            a.x += exp(-on / 26.0) * 0.8 * g;
            a.y += (1.0 - smoothstep(0.6, 2.0, on)) * 0.5 * g;
        } else if (kind == LAND) {
            // A tap on jade: light rings out through the veins.
            float f = d - age * 320.0;
            float g = (1.0 - smoothstep(0.0, 1.5, age)) * exp(-age * 1.3) * e.w;
            a.z += exp(-abs(f) / 50.0) * 2.0 * g;
            a.x += exp(-abs(f) / 30.0) * 0.5 * g;
        } else if (kind == FOCUS) {
            a.x += 0.8 * focusWarmth(d, e);
            a.y += 0.4 * focusWarmth(d, e);
        }
    }
    return a;
}

// A moving window draws its light through the stone behind it.
void wake(vec2 px, Window w, inout float glow) {
    float speed = length(w.velocity);
    if (speed < 40.0) return;
    float k = wakeStrength(w, 1100.0);
    for (int g = 1; g <= 3; g++) {
        float d = rectDistance(px, ago(w, 0.07 * float(g)), w.rounding);
        glow += exp(-max(d, 0.0) / 40.0) * (1.0 - 0.25 * float(g)) * 0.45 * k;
    }
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float lamp = 0.0, lifted = 0.0, focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        lamp += exp(-d / 120.0) * w.alpha;
        if (w.lift > 0.0) lifted = max(lifted, w.lift * exp(-d / 120.0) * w.alpha);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    lamp = clamp(lamp, 0.0, 1.0);

    float shadow = 0.0, glow = 0.0;
    if (nearest > -1.0) {
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, -LIGHT, 14.0 + 24.0 * w.lift, 20.0 + 30.0 * w.lift));
            wake(px, w, glow);
        }
    }
    vec3 a = answers(px);

    // Light inside the stone: drifting, gathered round the windows,
    // breathing with the voice. Under the glass the jade is calm, only the
    // stone's own tone and this inner glow; the carving, its clouds and its
    // veins are drawn only where they are seen.
    vec2 uv = px / resolution;
    float breath = voice * (0.6 + 0.4 * sin(cycle(2.0) * TAU));
    float light = innerLight(px) * (0.30 + 0.25 * breath) + lamp * 0.22 + lifted * 0.12 + glow + a.x;
    vec3 col = mix(STONE, STONE_DEEP, 0.3 * uv.y) + INNER * light * 0.20;

    if (nearest > -1.0) {
        // The sculpted surface, lit from the upper left by differences of
        // the swell's broadest octave, where its shape is; never derivatives.
        float h = carving(px);
        vec2 cp = px * 0.0025 + vec2(3.0, 7.0);
        float h0 = noise(cp);
        vec2 slope = vec2(noise(cp + vec2(0.015, 0.0)) - h0, noise(cp + vec2(0.0, 0.015)) - h0) * 40.0;
        float lit = clamp(0.5 + dot(slope, -LIGHT), 0.0, 1.0);
        vec3 world = mix(STONE_DEEP, STONE, smoothstep(0.0, 0.8, h));
        world = mix(world, STONE_LIGHT, lit * 0.45 * (1.0 - 0.5 * uv.y));
        world *= 1.0 - 0.35 * dot(uv - 0.5, uv - 0.5);
        // Translucent clouds in the jade, paler where the stone is thinner.
        float cloud = fbm3(px * 0.0011 + vec2(11.0, 2.0) + orbit(360.0, 0.6));
        world = mix(world, CLOUD, smoothstep(0.48, 0.85, cloud) * 0.6);
        world = mix(world, STONE_DEEP * 0.7, smoothstep(0.42, 0.18, cloud) * 0.5);
        world += INNER * light * 0.34;

        // Veins: a deep, soft set lit by the inner light, and a fine set
        // near the surface, eased into the frost's coarser pixels.
        float fine = 1.0 - smoothstep(1.0, 5.0, spread);
        float deep = veins(px, 600.0, 0.06, 1.0);
        float near = veins(px + 40.0, 300.0, 0.012 + spread * 0.005, 9.0);
        world = mix(world, VEIN, deep * (0.10 + 0.25 * min(light, 1.0)));
        world = mix(world, PALE, near * fine * (0.12 + 0.18 * min(light + a.z, 1.5)));
        world = mix(world, CELADON, near * min(a.z, 1.0) * 0.5);

        world = mix(world, SHADE, shadow * 0.55);

        // The focused window's light, a jade glow on its rounding.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 60.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            world = mix(world, CELADON, exp(-max(fd, 0.0) / 16.0) * (0.18 + 0.18 * flare) * focusAlpha);
        }
        float clear = smoothstep(4.0, 14.0, nearest);
        world = mix(world, CELADON, min(a.y, 1.0) * 0.6 * clear);
        col = mix(world, col, inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float foot = exp(-max(r.y + r.w - px.y, 0.0) / 140.0);
        col = mix(col, INNER, (0.05 * glassStreak(px, r) + 0.10 * foot) * o.alpha * inside);
    }

    float below;
    if (atBar(px, below)) {
        col = mix(col, STONE_DEEP, 0.4 * step(below, 0.0));
        col = mix(col, CELADON, (1.0 - smoothstep(0.3, 1.1, abs(below))) * 0.40);
        col = mix(col, INNER, exp(-max(below, 0.0) / 16.0) * step(0.0, below) * 0.08);
    }
    return vec4(col, 1.0);
}

// Each window's edge: a carved jade bevel. The stone outside bends through
// its outer pixels; the side facing the studio light catches a pale celadon
// highlight and the side away falls into shade, as a carved edge does; and
// the focused window's bevel glows jade from within.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 20.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.5);
    vec3 outside = worldAt(px + n * 10.0).rgb;
    float facing = dot(n, -LIGHT);

    float edge = glassSide(d, 5.0);
    vec3 bent = mix(outside, INNER, 0.20);
    vec3 rest = mix(vec3(0.20, 0.34, 0.29), PALE, 0.45 * max(facing, 0.0));
    rest = mix(rest, SHADE * 4.0, 0.5 * max(-facing, 0.0));
    vec3 tint = focus ? mix(CELADON, PALE, 0.35 * max(facing, 0.0)) : rest;
    float line = focus
        ? (1.0 - smoothstep(0.8, 1.8, abs(d - 0.9))) * 0.95
        : (1.0 - smoothstep(0.35, 1.2, abs(d - 0.5))) * 0.78;
    float halo = focus ? exp(-max(d, 0.0) / 11.0) * step(0.0, d) * (0.22 + 0.20 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.65, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.65 * (1.0 - line) + tint * line + INNER * halo * 1.4;
    return vec4(min(col, vec3(a)), a);
}
