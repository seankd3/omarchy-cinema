// omarchy-cinema contract 17
// Liquid Glass — Sunlit Prism: a morning sun pouring through champagne-gold,
// rose-opal and sky-aqua glass ribbons, split by a prism into a soft
// spectrum, over warm dusk-indigo depth. Every window is a clear slab of
// frosted crystal that lifts the sunlight through it, bends it through a
// thick curved rim split into its colours, and catches razor specular arcs.

const vec3 HORIZON  = vec3(0.070, 0.090, 0.250);
const vec3 DUSK     = vec3(0.200, 0.170, 0.430);
const vec3 SKY      = vec3(0.150, 0.470, 0.860);
const vec3 GOLD     = vec3(1.000, 0.760, 0.360);
const vec3 ROSE     = vec3(0.980, 0.440, 0.640);
const vec3 AQUA     = vec3(0.260, 0.850, 0.980);
const vec3 SAPPHIRE = vec3(0.020, 0.455, 0.910);
const vec3 AZURE    = vec3(0.280, 0.785, 1.000);
const vec3 SHADOW   = vec3(0.040, 0.030, 0.110);
const vec3 RIM_COOL = vec3(0.880, 0.860, 0.930);
const vec2 LIGHT    = vec2(-0.7071, -0.7071);
const vec3 SUN      = vec3(-0.42, -0.70, 0.58);

float stroke(float d, float w) {
    return 1.0 - smoothstep(w * 0.4, w * 1.4, d);
}

// A tube of glass lying along y = c(x) (uv), `w` deep either side, drawn over
// col: what lies behind it seen through its clear middle, tinted and dimmed,
// a fresnel glow thickening toward both sides, a razor specular crest from
// the top-left light, the caustic it focuses onto its far side, and its
// shadow on what lies below it.
vec3 ribbon(vec3 col, vec2 uv, float c, float slope, float w, vec3 tint, float crisp) {
    float s = (uv.y - c) / w;
    float below = s - 1.3;
    col *= 1.0 - 0.60 * exp(-below * below * 1.8);
    float cover = 1.0 - smoothstep(0.88, 1.0, abs(s));
    if (cover <= 0.0) return col;
    float z = sqrt(max(1.0 - s * s, 0.0));
    vec3 n = normalize(vec3(-slope * 0.5 * s, s, z));
    vec3 l = normalize(SUN);
    float diff = max(dot(n, l), 0.0);
    float h = max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0);
    float fres = pow(1.0 - z, 2.0);
    vec3 body = col * tint * 1.1 + tint * (0.20 + 0.42 * diff);
    body = mix(body, mix(tint, vec3(1.0), 0.25), fres * 0.95);
    body += vec3(1.0) * (pow(h, 220.0) * 1.4 * crisp + pow(h, 24.0) * 0.28);
    float caustic = exp(-pow((s - 0.68) * 9.0, 2.0));
    body += mix(tint, vec3(1.0), 0.60) * caustic * (0.30 + 0.50 * crisp);
    float lip = exp(-pow((abs(s) - 0.90) * 22.0, 2.0)) * crisp;
    body += mix(tint, vec3(1.0), 0.70) * lip * 0.45;
    return mix(col, body, cover);
}

// The light behind the glass: dusk depth under a morning sky, the sun's
// bloom and its prism spectrum, warm bokeh, and three sculpted ribbons, back
// to front.
vec3 liquidWorld(vec2 px, float leanX, float ripple) {
    vec2 uv = px / resolution;
    float aspect = resolution.x / max(resolution.y, 1.0);
    float crisp = 1.0 - smoothstep(1.0, 4.0, spread);
    float t1 = cycle(30.0) * TAU;
    float t2 = cycle(60.0) * TAU;
    float t3 = cycle(20.0) * TAU;

    vec3 col = mix(SKY, DUSK, smoothstep(0.0, 0.75, uv.y + 0.15 * uv.x));
    col = mix(col, HORIZON, smoothstep(0.55, 1.10, uv.y));
    vec2 sun = (uv - vec2(0.14 - leanX * 0.04, 0.04)) * vec2(aspect, 1.0);
    col += GOLD * 0.70 * exp(-dot(sun, sun) * 4.0);
    col += vec3(1.0, 0.95, 0.85) * 0.50 * exp(-dot(sun, sun) * 40.0);

    vec2 ray = vec2(0.86, 0.50);
    float along = dot((uv - vec2(0.14, 0.04)) * vec2(aspect, 1.0), ray);
    float across = dot((uv - vec2(0.14, 0.04)) * vec2(aspect, 1.0), vec2(-ray.y, ray.x));
    float fan = across / (0.04 + 0.16 * max(along, 0.0));
    vec3 spectrum = 0.5 + 0.5 * cos(TAU * (clamp(fan * 0.5 + 0.5, 0.0, 1.0) * 0.8 + vec3(0.0, 0.33, 0.67)));
    float beam = exp(-fan * fan * 1.6) * smoothstep(0.05, 0.40, along) * exp(-along * 0.9);
    col += spectrum * beam * (0.30 + 0.06 * sin(t3));

    for (int i = 0; i < 7; i++) {
        float f = float(i);
        vec2 at = vec2(fract(0.31 + f * 0.381), fract(0.57 + f * 0.617));
        at += 0.025 * vec2(sin(t2 + f * 1.3), cos(t1 + f * 2.1));
        float r = 0.030 + 0.045 * fract(f * 0.737);
        float d = length((uv - at) * vec2(aspect, 1.0)) / r;
        float disk = 1.0 - smoothstep(0.86, 1.0, d);
        float edge = exp(-pow((d - 0.93) * 9.0, 2.0));
        vec3 tint = mod(f, 3.0) < 1.0 ? GOLD : (mod(f, 3.0) < 2.0 ? ROSE : AQUA);
        col += tint * (disk * 0.07 + edge * 0.10);
    }

    float x = uv.x;
    float c1 = 0.30 + 0.38 * x + 0.06 * sin(x * 3.6 + t1 + leanX * 0.4);
    float s1 = 0.38 + 0.216 * cos(x * 3.6 + t1 + leanX * 0.4);
    float w1 = 0.080 + 0.035 * sin(x * 3.0 - t2);
    col = ribbon(col, uv, c1, s1 / aspect, w1, mix(ROSE, GOLD, 0.5 + 0.5 * sin(x * 3.0 + t2)), crisp);

    float c2 = 0.62 - 0.30 * x + 0.07 * sin(x * 3.0 - t2 + 0.8);
    float s2 = -0.30 + 0.21 * cos(x * 3.0 - t2 + 0.8);
    float w2 = 0.075 + 0.030 * cos(x * 2.6 + t1);
    col = ribbon(col, uv, c2, s2 / aspect, w2, mix(AQUA, SKY + vec3(0.2), 0.5 + 0.5 * sin(x * 2.5 - t1)), crisp);

    float c3 = 0.88 - 0.06 * x + 0.045 * sin(x * 5.0 + t3 - 0.6);
    float s3 = -0.06 + 0.225 * cos(x * 5.0 + t3 - 0.6);
    float w3 = 0.055 + 0.022 * sin(x * 4.0 + t2);
    col = ribbon(col, uv, c3, s3 / aspect, w3, mix(ROSE, GOLD, 0.30) + vec3(0.08, 0.10, 0.14), crisp);

    if (ripple > 0.01) col = mix(col, vec3(1.0), min(ripple, 1.0) * 0.30);
    float vig = dot(uv - 0.5, uv - 0.5);
    col = mix(col, HORIZON, clamp(vig * 0.60, 0.0, 0.28));

    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        float span = exp(-pow((uv.x - 0.5) * 2.1, 2.0));
        float shimmer = 0.85 + 0.15 * sin(uv.x * 16.0 - cycle(6.0) * TAU);
        float spill = exp(-fromFoot / (44.0 + 76.0 * voice)) * span * voice * shimmer;
        col = mix(col, GOLD, clamp(spill * 0.70, 0.0, 0.70));
        col = mix(col, vec3(1.0), exp(-fromFoot / 6.0) * span * voice * 0.82);
    }
    return col;
}

// The world as a slab of frosted crystal scatters it: lifted toward light
// with its hue kept, the deepest tones most, so even the ocean's darkest
// water reads blue through the glass.
vec3 frosted(vec3 c) {
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float gain = 1.4 + 2.8 * (1.0 - smoothstep(0.0, 0.45, l));
    return clamp((0.68 + 0.32 * l) + (c - l) * gain, 0.0, 1.0);
}

// One-shot liquid impulse answers: x = specular white swell, y = sapphire rim,
// z = caustic brighten.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.2) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            float front = closingFront(px, e);
            if (front > 130.0) continue;
            float g = swell(age, 0.08, 0.85);
            a.x += exp(-front / 28.0) * 0.42 * g;
            a.y += stroke(front, 1.8) * 0.56 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 380.0) continue;
        if (kind == OPEN) {
            if (age > 0.75) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.10, 0.75);
            a.y += (stroke(on, 2.0) * 0.72 + 0.24 * exp(-on / 16.0)) * g;
            a.x += exp(-on / 22.0) * 0.48 * g;
        } else if (kind == LAND) {
            float front = d - age * 440.0;
            float g = (1.0 - smoothstep(0.0, 1.2, age)) * exp(-age * 1.5) * e.w;
            a.x += (exp(-abs(front) / 24.0) * 0.85 + exp(-abs(front) / 76.0) * 0.26) * g;
            a.y += (stroke(abs(front - 12.0), 2.2) * 0.72 + 0.26 * exp(-abs(front - 12.0) / 20.0)) * g;
            a.z += exp(-abs(front) / 60.0) * 1.4 * g;
        } else if (kind == FOCUS) {
            a.y += 0.62 * focusWarmth(d, e);
            a.x += 0.30 * focusWarmth(d, e);
        }
    }
    return a;
}

// Drag wake: refracting liquid glass trails when moving windows.
void wake(vec2 px, Window w, inout float whiteTrail, inout float blueTrail) {
    vec2 v = w.velocity;
    float speed = length(v);
    if (speed < 40.0) return;
    float k = wakeStrength(w, 1200.0);
    vec4 r = w.rect;
    vec2 tail = -v * 0.26;
    for (int c = 0; c < 4; c++) {
        vec2 a = r.xy + r.zw * vec2(float(c & 1), float(c >> 1));
        float t = clamp(dot(px - a, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
        float dist = segment(px, a, a + tail);
        float width = 2.5 + 15.0 * t;
        whiteTrail += exp(-dist / width) * (1.0 - t) * 0.92 * k;
        blueTrail += exp(-dist / (width * 2.2)) * (1.0 - t) * 0.50 * k;
    }
    for (int g = 1; g <= 3; g++) {
        float d = rectDistance(px, ago(w, 0.045 * float(g)), w.rounding);
        blueTrail += stroke(abs(d - 3.0), 1.4) * (1.0 - 0.28 * float(g)) * k * 0.40;
    }
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);

    vec3 a = answers(px);
    float leanX = clamp(focusVelocity().x * 0.0005, -1.0, 1.0);
    vec3 world = liquidWorld(px, leanX, a.z);
    vec3 col = world;

    if (nearest > -1.0) {
        float shadow = 0.0, whiteTrail = 0.0, blueTrail = 0.0;
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 16.0 + 26.0 * w.lift, 22.0 + 32.0 * w.lift));
            wake(px, w, whiteTrail, blueTrail);
        }
        col = mix(col, SHADOW, 0.50 * shadow);

        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 60.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            float bloom = exp(-max(fd, 0.0) / 20.0) * (0.30 + 0.22 * flare) * focusAlpha;
            col = mix(col, AZURE, clamp(bloom, 0.0, 0.60));
        }

        float clear = smoothstep(5.0, 16.0, nearest);
        col = mix(col, SAPPHIRE, min(a.y + blueTrail, 1.0) * 0.72 * clear);
        col = mix(col, vec3(1.0), min(a.x + whiteTrail, 1.0) * 0.86);
    }

    // Through the glass: the world bent by the slab's thick curved rim (its
    // colours split as it bends) and lifted by the frost, with the rim's
    // inner lip catching the light on the corners facing it and away.
    int over = seen.over;
    if (over >= 0 && inside > 0.0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float into = max(-edgeDistance(o), 0.0);
        vec2 n = edgeNormal(px, r, o.rounding);
        float lens = 1.0 - smoothstep(0.0, 46.0, into);
        lens *= lens;
        vec3 seenThrough = world;
        if (lens > 0.01) {
            vec2 bend = n * lens * 58.0;
            seenThrough = vec3(
                liquidWorld(px + bend * 1.30, leanX, a.z).r,
                liquidWorld(px + bend, leanX, a.z).g,
                liquidWorld(px + bend * 0.70, leanX, a.z).b);
        }
        vec3 glass = frosted(seenThrough);
        float lit = pow(max(dot(n, LIGHT), 0.0), 3.0);
        float counter = pow(max(dot(n, -LIGHT), 0.0), 3.0);
        glass = mix(glass, vec3(1.0), exp(-into / 7.0) * (0.30 + 0.60 * lit + 0.45 * counter));
        glass = mix(glass, SAPPHIRE, exp(-pow((into - 18.0) / 8.0, 2.0)) * 0.18);
        float topSheen = exp(-max(px.y - r.y, 0.0) / 90.0);
        glass = mix(glass, vec3(1.0), (0.26 * glassStreak(px, r) + 0.16 * topSheen) * o.alpha);
        if (over == focusedIndex && focusAlpha > 0.0) {
            glass = mix(glass, AZURE, exp(-into / 40.0) * 0.16 * focusAlpha * o.alpha);
        }
        col = mix(col, glass, inside);
    }

    // A clear glass bar with a crisp catchlight on its lower lip.
    float below;
    if (atBar(px, below)) {
        col = mix(col, frosted(col), 0.80 * step(below, 0.0));
        col = mix(col, vec3(1.0), stroke(abs(below + 1.2), 0.9) * 0.85);
        col = mix(col, RIM_COOL, stroke(abs(below), 1.1) * 0.65);
    }

    return vec4(col, 1.0);
}

// The slab's edge above the window: the world bent through its curved side
// and split into its colours, a razor rim lit brightest on the corner arcs
// facing the light and away from it, a crisp inner lip, and on the focused
// window a sapphire aura that flares as it opens, lands or takes focus.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -3.0 || d > 40.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.6);

    float side = glassSide(d, 8.0);
    vec3 bent = vec3(
        worldAt(px + n * 30.0).r,
        worldAt(px + n * 19.0).g,
        worldAt(px + n * 9.0).b);
    float mean = (bent.r + bent.g + bent.b) / 3.0;
    bent = clamp(mix(frosted(bent), bent, 0.45) + (bent - mean) * 0.9, 0.0, 1.0);

    float lit = pow(max(dot(n, LIGHT), 0.0), 4.0);
    float counter = pow(max(dot(n, -LIGHT), 0.0), 4.0);
    float rim = 1.0 - smoothstep(0.30, 1.30, abs(d - 0.5));
    float lip = 1.0 - smoothstep(0.25, 1.00, abs(d + 1.3));
    float spec = rim * (0.55 + 0.45 * lit + 0.40 * counter) + lip * (0.30 + 0.70 * lit + 0.30 * counter)
               + side * (0.55 * lit + 0.30 * counter);
    spec = min(spec, 1.0);

    float ring = focus ? (1.0 - smoothstep(0.6, 1.6, abs(d - 2.4))) * (0.80 + 0.20 * flare) : 0.0;
    float aura = focus ? exp(-max(d - 2.0, 0.0) / 11.0) * step(1.0, d) * (0.30 + 0.30 * flare) : 0.0;

    float a = side * 0.92;
    vec3 col = bent * a;
    col = col * (1.0 - aura) + AZURE * aura;
    a = a + aura * (1.0 - a);
    vec3 ringTint = mix(SAPPHIRE, AZURE, 0.35);
    col = col * (1.0 - ring) + ringTint * ring;
    a = a + ring * (1.0 - a);
    col = col * (1.0 - spec) + vec3(1.0) * spec;
    a = a + spec * (1.0 - a);
    return vec4(min(col, vec3(a)), a);
}
