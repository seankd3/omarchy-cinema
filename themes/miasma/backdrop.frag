// omarchy-cinema contract 17
// Miasma: an olive-charcoal haze at dusk. Smoke-thick mist drifts slowly in
// layers over dark ground, lichen and moss crust the low edges of the world,
// and a warm ochre twilight smoulders low along the foot of the screen. The
// windows are panes of smoky glass the haze curls round; a moving one stirs
// it, and the focused one is ringed in moss olive. Dictating, the twilight
// kindles.

const vec3 CHAR = vec3(0.105, 0.105, 0.095);
const vec3 ASH = vec3(0.133, 0.133, 0.125);
const vec3 HAZE = vec3(0.215, 0.212, 0.180);
const vec3 SMOKE = vec3(0.315, 0.308, 0.262);
const vec3 OLIVE = vec3(0.471, 0.510, 0.294);
const vec3 MOSS = vec3(0.290, 0.400, 0.290);
const vec3 LICHEN = vec3(0.560, 0.580, 0.400);
const vec3 OCHRE = vec3(0.702, 0.427, 0.263);
const vec3 AMBER = vec3(0.788, 0.647, 0.329);
const vec3 BONE = vec3(0.760, 0.760, 0.690);

float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int k = 0; k < 3; k++) {
        s += a * noise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(3.1, 7.7);
        a *= 0.5;
    }
    return s / 0.875;
}

// The haze at p: mist warped by itself, so it curls instead of tiling, in
// two layers drifting opposite ways on slow closed loops; `stir` turns it.
float haze(vec2 p, vec2 stir) {
    vec2 q = p * 0.0016 + stir;
    vec2 warp = vec2(noise(q + orbit(240.0, 0.8)), noise(q + vec2(5.2, 1.3) - orbit(180.0, 0.7)));
    float low = fbm(q + warp * 1.6 + vec2(cycle(600.0) * 4.0, 0.0));
    float high = noise(q * 1.9 + warp * 0.8 - orbit(120.0, 0.9));
    return low * 0.65 + high * 0.35;
}

// Lichen crusting the low edges and corners: soft-edged colonies of olive
// and moss with a fine crust inside, eased out as the frost coarsens.
vec3 lichen(vec2 px, vec3 col) {
    vec2 uv = px / resolution;
    float edge = max(smoothstep(0.62, 1.0, uv.y), smoothstep(0.30, 0.0, min(uv.x, 1.0 - uv.x)) * smoothstep(0.35, 0.9, uv.y));
    if (edge < 0.01) return col;
    float field = fbm(px * 0.006 + 13.0);
    float colony = smoothstep(0.52, 0.70, field) * edge;
    if (colony < 0.01) return col;
    float fine = 1.0 - smoothstep(1.0, 4.0, spread);
    float crust = noise(px * 0.12) * fine + 0.5 * (1.0 - fine);
    vec3 tone = mix(MOSS, OLIVE, smoothstep(0.3, 0.7, noise(px * 0.02 + 4.0)));
    tone = mix(mix(tone, HAZE, 0.45), LICHEN, smoothstep(0.6, 0.9, crust) * 0.35);
    float ring = smoothstep(0.52, 0.58, field) - smoothstep(0.60, 0.70, field);
    col = mix(col, tone * 0.55, colony * 0.55);
    // A colony's rim grows paler than its heart, as lichen does.
    return mix(col, mix(LICHEN, HAZE, 0.5) * 0.6, ring * edge * 0.35);
}

// One-shot answers: x = mist light, y = olive ink, z = ochre dust.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.6) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // A breath of smoke rolls out where the pane was.
            float front = closingFront(px, e);
            if (front > 160.0) continue;
            float g = swell(age, 0.15, 1.0);
            a.x += exp(-front / 46.0) * 0.55 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 400.0) continue;
        if (kind == OPEN) {
            // The haze parts round the new pane, an olive thread settling on it.
            if (age > 0.8) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.15, 0.8);
            a.y += (1.0 - smoothstep(0.6, 2.2, on)) * 0.6 * g;
            a.x += exp(-on / 30.0) * 0.35 * g;
        } else if (kind == LAND) {
            // Dust lifts where it settled and rolls out, lit by the twilight.
            float f = d - age * 220.0;
            float g = (1.0 - smoothstep(0.0, 1.6, age)) * exp(-age * 1.2) * e.w;
            a.z += exp(-abs(f) / 55.0) * 0.9 * g;
            a.x += exp(-abs(f) / 90.0) * 0.4 * g;
        } else if (kind == FOCUS) {
            a.y += 0.5 * focusWarmth(d, e);
            a.z += 0.25 * focusWarmth(d, e);
        }
    }
    return a;
}

// A moving pane stirs the haze: the mist turns behind it and a smoky trail
// pulls from its corners.
void wake(vec2 px, Window w, inout float trail, inout vec2 stir) {
    float speed = length(w.velocity);
    if (speed < 40.0) return;
    float k = wakeStrength(w, 1000.0);
    vec4 r = w.rect;
    vec2 tail = -w.velocity * 0.32;
    for (int c = 0; c < 4; c++) {
        vec2 a = r.xy + r.zw * vec2(float(c & 1), float(c >> 1));
        float t = clamp(dot(px - a, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
        float dist = segment(px, a, a + tail);
        trail += exp(-dist / (6.0 + 30.0 * t)) * (1.0 - t) * 0.6 * k;
    }
    float behind = rectDistance(px, ago(w, 0.15), w.rounding);
    stir -= w.velocity * 0.0012 * k * exp(-max(behind, 0.0) / 90.0);
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float near = 0.0, lifted = 0.0, focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        near += exp(-d / 55.0) * w.alpha;
        if (w.lift > 0.0) lifted = max(lifted, w.lift * exp(-d / 110.0) * w.alpha);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    near = clamp(near, 0.0, 1.0);

    float shadow = 0.0, trail = 0.0;
    vec2 stir = vec2(0.0);
    if (nearest > -1.0) {
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 16.0 + 26.0 * w.lift, 26.0 + 34.0 * w.lift));
            wake(px, w, trail, stir);
        }
    }
    vec3 a = answers(px);
    vec2 uv = px / resolution;

    // Ground and twilight: dark ash, and the ochre smouldering low, kindled
    // by the voice. Under the smoky glass only this and the haze's broadest
    // drift show; the mist and lichen are drawn only where they are seen.
    vec3 ground = mix(ASH, CHAR, smoothstep(0.55, 1.0, uv.y));
    float glow = 0.85 + 0.15 * sin(cycle(30.0) * TAU);
    float dusk = exp(-pow((uv.y - 0.94) * 4.5, 2.0)) * exp(-pow((uv.x - 0.62) * 1.4, 2.0));
    float drift = noise(px * 0.0011 + orbit(240.0, 0.8));
    vec3 col = mix(ground, HAZE, smoothstep(0.3, 0.8, drift) * 0.4);
    col = mix(col, OCHRE, dusk * (0.20 * glow + 0.30 * voice) * 0.8);
    col = mix(col, ASH, 0.5);

    if (nearest > -1.0) {
        // The haze, pooling lighter in the middle air.
        float h = haze(px, stir + vec2(0.0, voice * 0.15));
        float band = exp(-pow((uv.y - 0.55) * 2.2, 2.0));
        vec3 world = mix(ground, HAZE, smoothstep(0.30, 0.75, h) * (0.55 + 0.35 * band));
        world = mix(world, SMOKE, smoothstep(0.62, 0.90, h) * 0.45 * band);
        world = mix(world, OCHRE, dusk * (0.20 * glow + 0.30 * voice) * (0.6 + 0.4 * h));
        world = mix(world, AMBER, dusk * voice * 0.20);
        world = lichen(px, world);

        // The haze curls round the panes and dims under their shadows.
        world = mix(world, HAZE, near * 0.12);
        world = mix(world, SMOKE, lifted * 0.06);
        world = mix(world, CHAR * 0.6, shadow * 0.55);

        // Moss olive round the focused pane, low and soft.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 60.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.4) : 0.0;
            world = mix(world, OLIVE, exp(-max(fd, 0.0) / 18.0) * (0.22 + 0.16 * flare) * focusAlpha);
        }

        float clear = smoothstep(4.0, 14.0, nearest);
        world = mix(world, mix(OLIVE, LICHEN, 0.4), min(a.y, 1.0) * 0.7 * clear);
        world = mix(world, OCHRE, min(a.z, 1.0) * 0.35 * clear);
        world = mix(world, SMOKE * 1.25, min(a.x + trail, 1.0) * 0.55 * clear);
        col = mix(world, col, inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float foot = exp(-max(r.y + r.w - px.y, 0.0) / 120.0);
        col = mix(col, OCHRE, 0.05 * foot * o.alpha * inside);
        col = mix(col, SMOKE, 0.05 * glassStreak(px, r) * o.alpha * inside);
    }

    float below;
    if (atBar(px, below)) {
        col = mix(col, CHAR, 0.4 * step(below, 0.0));
        col = mix(col, mix(OLIVE, HAZE, 0.5), (1.0 - smoothstep(0.3, 1.1, abs(below))) * 0.75);
    }
    return vec4(col, 1.0);
}

// Each pane's edge: smoked glass with an earthy, tactile rim. The haze
// outside bends through its outer pixels; an ash hairline holds it at rest,
// warmer on the side the twilight reaches from below; the focused pane
// wears one moss-olive line in a low olive glow.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 20.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.5);
    vec3 outside = worldAt(px + n * 11.0).rgb;
    float lowSide = max(n.y, 0.0);

    float edge = glassSide(d, 5.0);
    vec3 bent = mix(outside, SMOKE, 0.25);
    vec3 rest = mix(vec3(0.30, 0.30, 0.26), OCHRE * 0.8, 0.25 * lowSide);
    vec3 tint = focus ? mix(OLIVE * 1.25, LICHEN, 0.3) : rest;
    float line = focus
        ? (1.0 - smoothstep(0.8, 1.8, abs(d - 0.9))) * 0.95
        : (1.0 - smoothstep(0.35, 1.2, abs(d - 0.5))) * 0.78;
    float halo = focus ? exp(-max(d, 0.0) / 10.0) * step(0.0, d) * (0.22 + 0.18 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.6, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.6 * (1.0 - line) + tint * line + OLIVE * halo;
    return vec4(min(col, vec3(a)), a);
}
