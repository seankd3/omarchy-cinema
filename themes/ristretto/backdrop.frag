// omarchy-cinema contract 16
// Ristretto: a short dark espresso in a warm cafe studio. The world is the
// surface of the cup, deep espresso marbled with crema that turns slowly
// round itself, and a roasted terracotta-peach warmth pools round each
// window like the heat of the cup. Steam rises gently off every window's top
// edge. The focused window wears one warm peach line; dictating, the steam
// lifts and the roast glows along the foot.

const vec3 ESPRESSO = vec3(0.150, 0.122, 0.122);
const vec3 DARK_ROAST = vec3(0.090, 0.074, 0.074);
const vec3 CREMA_DARK = vec3(0.300, 0.190, 0.140);
const vec3 CREMA = vec3(0.520, 0.350, 0.240);
const vec3 FOAM = vec3(0.780, 0.640, 0.520);
const vec3 PEACH = vec3(0.953, 0.553, 0.439);
const vec3 TERRACOTTA = vec3(0.700, 0.330, 0.230);
const vec3 STEAM = vec3(0.900, 0.840, 0.820);
const vec3 BROWN_LINE = vec3(0.350, 0.272, 0.255);

float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int k = 0; k < 3; k++) {
        s += a * noise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(1.7, 9.2);
        a *= 0.5;
    }
    return s / 0.875;
}

// The crema at px: marbled bands of a field that turns slowly round the
// cup's middle, tighter toward it; `stir` turns it further.
float crema(vec2 px, vec2 stir) {
    vec2 c = resolution * vec2(0.58, 0.55);
    vec2 q = px - c;
    float r = length(q) / resolution.y;
    float turn = cycle(900.0) * TAU + 1.4 / (0.35 + r) + stir.x;
    float cs = cos(turn), sn = sin(turn);
    q = mat2(cs, sn, -sn, cs) * q;
    vec2 p = q * 0.0022 + stir;
    float f = fbm(p + vec2(noise(p * 1.3 + 2.0), noise(p * 1.3 + 7.0)) * 1.2);
    return f;
}

// Steam rising at px: soft wisps lifting forever without a seam, as two
// layers half a cycle apart, each fading as it ends its rise.
float steam(vec2 px) {
    float t = cycle(16.0);
    float sum = 0.0;
    for (int k = 0; k < 2; k++) {
        float phase = fract(t + 0.5 * float(k));
        vec2 p = vec2(px.x * 0.006 + sin(px.y * 0.008 + float(k) * 3.0) * 0.35, px.y * 0.0035 + phase * 1.6 + float(k) * 5.0);
        float wisp = smoothstep(0.55, 0.85, noise(p)) * smoothstep(0.3, 0.8, noise(p * 2.3 + 4.0));
        sum += wisp * (1.0 - abs(2.0 * phase - 1.0));
    }
    return sum;
}

// One-shot answers: x = crema light, y = peach ink, z = a ripple across
// the cup's surface.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.5) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // A last puff of steam where the window was.
            float front = closingFront(px, e);
            if (front > 150.0) continue;
            float g = swell(age, 0.12, 1.0);
            a.x += exp(-front / 36.0) * 0.5 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 420.0) continue;
        if (kind == OPEN) {
            // Crema blooms round the new window and settles onto its edge.
            if (age > 0.8) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.15, 0.8);
            a.y += (1.0 - smoothstep(0.6, 2.2, on)) * 0.6 * g;
            a.x += exp(-on / 22.0) * 0.45 * g;
        } else if (kind == LAND) {
            // A drop into the cup: rings run out across the crema.
            float f = d - age * 260.0;
            float g = (1.0 - smoothstep(0.0, 1.5, age)) * exp(-age * 1.4) * e.w;
            float rings = 0.5 + 0.5 * cos(clamp(f / 14.0, -9.42, 9.42));
            a.z += rings * exp(-abs(f) / 50.0) * 0.9 * g;
            a.y += exp(-abs(f - 8.0) / 14.0) * 0.35 * g;
        } else if (kind == FOCUS) {
            a.y += 0.55 * focusWarmth(d, e);
            a.x += 0.25 * focusWarmth(d, e);
        }
    }
    return a;
}

// A moving window stirs the crema behind it and trails warmth from its
// corners.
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
        trail += exp(-dist / (3.0 + 18.0 * t)) * (1.0 - t) * 0.7 * k;
    }
    float behind = rectDistance(px, ago(w, 0.14), w.rounding);
    stir -= w.velocity * 0.0010 * k * exp(-max(behind, 0.0) / 70.0);
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float warm = 0.0, lifted = 0.0, rising = 0.0, focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        warm += exp(-d / 120.0) * w.alpha;
        if (w.lift > 0.0) lifted = max(lifted, w.lift * exp(-d / 120.0) * w.alpha);
        if (w.i == focusedIndex) focusRounding = w.rounding;
        // Steam lifts off the window's top edge, across its width.
        vec4 r = w.rect;
        float above = r.y - px.y;
        float across = smoothstep(-20.0, 40.0, px.x - r.x) * smoothstep(-20.0, 40.0, r.x + r.z - px.x);
        rising = max(rising, step(0.0, above) * exp(-above / 160.0) * across * w.alpha);
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    warm = clamp(warm, 0.0, 1.0);

    float shadow = 0.0, trail = 0.0;
    vec2 stir = vec2(0.0);
    if (nearest > -1.0) {
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.1, 1.0), 14.0 + 24.0 * w.lift, 22.0 + 30.0 * w.lift));
            wake(px, w, trail, stir);
        }
    }
    vec3 a = answers(px);
    vec2 uv = px / resolution;

    // The cup: espresso darkening to its rim. Under the espresso glass only
    // its broad warmth shows; the crema and steam are drawn only where they
    // are seen.
    vec3 cup = mix(ESPRESSO, DARK_ROAST, smoothstep(0.15, 0.9, length((uv - vec2(0.58, 0.55)) * vec2(1.2, 1.0))));
    vec3 col = mix(mix(cup, TERRACOTTA, warm * 0.06), ESPRESSO, 0.5);

    if (nearest > -1.0) {
        // Crema marbled across the cup, with fine pale streaks where it
        // folds, eased into the frost.
        float f = crema(px, stir);
        float marble = 0.5 + 0.5 * sin(f * 26.0);
        float body = smoothstep(0.42, 0.72, f);
        vec3 world = mix(cup, CREMA_DARK, body * 0.55);
        world = mix(world, CREMA, body * smoothstep(0.6, 1.0, marble) * 0.30);
        float fold = pow(marble, 10.0) * (1.0 - smoothstep(1.0, 5.0, spread));
        world = mix(world, FOAM * 0.75, body * fold * 0.22);
        world = mix(world, CREMA_DARK * 1.15, a.z * 0.6);

        // The roast's warmth round the windows, and a lifted window's glow.
        world = mix(world, TERRACOTTA, warm * 0.14);
        world = mix(world, PEACH, lifted * 0.06);
        world = mix(world, DARK_ROAST * 0.6, shadow * 0.55);

        // Steam off the windows, and a little everywhere low in the cup.
        float lift = rising * (0.55 + 0.45 * voice) + smoothstep(0.55, 1.0, uv.y) * (0.12 + 0.4 * voice);
        world = mix(world, STEAM, steam(px) * lift * 0.16);

        // Peach warmth round the focused window.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 60.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.4) : 0.0;
            world = mix(world, PEACH, exp(-max(fd, 0.0) / 16.0) * (0.20 + 0.16 * flare) * focusAlpha);
        }

        float clear = smoothstep(4.0, 14.0, nearest);
        world = mix(world, PEACH, min(a.y + trail * 0.6, 1.0) * 0.6 * clear);
        world = mix(world, FOAM, min(a.x + trail * 0.4, 1.0) * 0.45 * clear);

        // The roast glows along the foot while dictating.
        if (voice > 0.005) {
            float foot = resolution.y - px.y;
            world = mix(world, PEACH, exp(-foot / (24.0 + 60.0 * voice)) * voice * 0.4 * clear);
        }
        col = mix(world, col, inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float foot = exp(-max(r.y + r.w - px.y, 0.0) / 130.0);
        col = mix(col, TERRACOTTA, 0.06 * foot * o.alpha * inside);
        col = mix(col, FOAM, 0.04 * glassStreak(px, r) * o.alpha * inside);
    }

    float below;
    if (atBar(px, below)) {
        col = mix(col, DARK_ROAST, 0.4 * step(below, 0.0));
        col = mix(col, mix(PEACH, BROWN_LINE, 0.55), (1.0 - smoothstep(0.3, 1.1, abs(below))) * 0.8);
    }
    return vec4(col, 1.0);
}

// Each window's edge: warm espresso glass with a soft rounded rim. The cup
// outside bends through its outer pixels; a roasted-brown hairline holds it
// at rest, its top catching the crema's light; the focused window wears one
// peach line in a warm glow.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 20.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.5);
    vec3 outside = worldAt(px + n * 10.0).rgb;
    float top = max(-n.y, 0.0);

    float edge = glassSide(d, 5.0);
    vec3 bent = mix(outside, TERRACOTTA, 0.15);
    vec3 rest = mix(BROWN_LINE, FOAM, 0.30 * top);
    vec3 tint = focus ? mix(PEACH, FOAM, 0.2 * top) : rest;
    float line = focus
        ? (1.0 - smoothstep(0.8, 1.8, abs(d - 0.9))) * 0.95
        : (1.0 - smoothstep(0.35, 1.2, abs(d - 0.5))) * 0.78;
    float halo = focus ? exp(-max(d, 0.0) / 10.0) * step(0.0, d) * (0.22 + 0.18 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.62, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.62 * (1.0 - line) + tint * line + PEACH * halo;
    return vec4(min(col, vec3(a)), a);
}
