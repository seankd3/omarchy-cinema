// omarchy-cinema contract 17
// Rosé Pine: Dawn. A tranquil morning sky warming from iris to rose over
// parchment, slow mist banks drifting through it, and soft organic shapes in
// rose, foam, iris and pine floating in the haze, one stippled with pine
// dots and one ringed with contour lines like a garden map. Windows are
// panes of morning mist with diffuse lilac shadows. A dragged pane leaves a
// trail of rose petal light, a landing sends pond ripples through the mist,
// and dictation raises a gold sun from the foot of the screen. Focus is a
// halo whose light drifts round the pane from foam through iris to rose.

const vec3 BASE = vec3(0.980, 0.957, 0.929);
const vec3 SURFACE = vec3(1.0, 0.980, 0.953);
const vec3 OVERLAY = vec3(0.949, 0.914, 0.882);
const vec3 HIGHLIGHT = vec3(0.808, 0.792, 0.804);
const vec3 SUBTLE = vec3(0.475, 0.459, 0.576);
const vec3 TEXT = vec3(0.341, 0.322, 0.475);
const vec3 LOVE = vec3(0.706, 0.388, 0.478);
const vec3 GOLD = vec3(0.918, 0.616, 0.204);
const vec3 ROSE = vec3(0.843, 0.510, 0.494);
const vec3 PINE = vec3(0.157, 0.412, 0.514);
const vec3 FOAM = vec3(0.337, 0.580, 0.624);
const vec3 IRIS = vec3(0.565, 0.478, 0.663);

float fineness() {
    return 1.0 - smoothstep(0.8, 3.0, spread);
}

// Distance to an organic shape round c of radius r, its outline breathing
// slowly on its own period: negative inside.
float shape(vec2 px, vec2 c, float r, float seconds, float seed) {
    vec2 p = px - c;
    float a = atan(p.y, p.x);
    float t = cycle(seconds) * TAU;
    float wobble = 0.11 * sin(3.0 * a + t + seed) + 0.06 * sin(5.0 * a - t * 2.0 + seed * 2.3) + 0.04 * sin(2.0 * a + seed);
    return length(p) - r * (1.0 + wobble);
}

// The dawn light at `at`, 0 to 1 round: foam, iris, rose and back to foam.
vec3 dawnHue(float at) {
    at = fract(at);
    vec3 c = mix(FOAM, IRIS, smoothstep(0.0, 0.34, at));
    c = mix(c, ROSE, smoothstep(0.33, 0.67, at));
    return mix(c, FOAM, smoothstep(0.66, 1.0, at));
}

// The dawn at px: the sky, the floating shapes with their dots and contours,
// and the mist.
vec3 dawn(vec2 px, float sunrise) {
    vec2 uv = px / resolution;
    float fine = fineness();
    float soft = 1.5 + spread;

    vec3 col = mix(mix(BASE, IRIS, 0.13), mix(BASE, ROSE, 0.20), smoothstep(0.0, 0.55, uv.y));
    col = mix(col, mix(BASE, GOLD, 0.12 + 0.20 * sunrise), smoothstep(0.45, 0.85, uv.y));
    col = mix(col, mix(BASE, FOAM, 0.12), smoothstep(0.8, 1.05, uv.y));

    float h = resolution.y;
    // Rose, with contour rings like a garden map.
    vec2 c1 = vec2(0.20, 0.30) * resolution + orbit(900.0, 46.0);
    float d1 = shape(px, c1, 0.24 * h, 120.0, 0.0);
    float in1 = 1.0 - smoothstep(-soft, soft, d1);
    float rings = 1.0 - smoothstep(0.5, 1.4, abs(mod(-d1, 18.0) - 9.0) - 7.6);
    col = mix(col, mix(BASE, ROSE, 0.30), in1 * 0.9);
    col = mix(col, mix(BASE, LOVE, 0.36), in1 * mix(0.25, rings, fine) * 0.55 * smoothstep(-6.0, -20.0, d1));

    // Foam, stippled with pine dots.
    vec2 c2 = vec2(0.80, 0.25) * resolution + orbit(600.0, 36.0);
    float d2 = shape(px, c2, 0.21 * h, 90.0, 2.1);
    float in2 = 1.0 - smoothstep(-soft, soft, d2);
    vec2 cell = mod(px, 16.0) - 8.0;
    float dots = 1.0 - smoothstep(1.2, 2.2, length(cell));
    col = mix(col, mix(BASE, FOAM, 0.30), in2 * 0.9);
    col = mix(col, mix(BASE, PINE, 0.55), in2 * mix(0.05, dots, fine) * 0.6 * smoothstep(-4.0, -14.0, d2));

    // Iris, plain and hazy, low on the left.
    vec2 c3 = vec2(0.36, 0.82) * resolution + orbit(720.0, 40.0);
    float d3 = shape(px, c3, 0.19 * h, 150.0, 4.2);
    col = mix(col, mix(BASE, IRIS, 0.28), (1.0 - smoothstep(-soft, soft, d3)) * 0.85);

    // Pine, a small deep shape low on the right.
    vec2 c4 = vec2(0.86, 0.80) * resolution + orbit(450.0, 28.0);
    float d4 = shape(px, c4, 0.12 * h, 60.0, 1.3);
    col = mix(col, mix(BASE, PINE, 0.22), (1.0 - smoothstep(-soft, soft, d4)) * 0.85);

    // Mist banks drifting across, thicker low down.
    vec2 m = px * vec2(0.0016, 0.0042) + orbit(600.0, 1.1);
    float mist = smoothstep(0.35, 0.85, noise(m) * 0.65 + noise(m * 2.3 + 4.0) * 0.35);
    col = mix(col, SURFACE, mist * (0.30 + 0.20 * uv.y));

    if (sunrise > 0.001) {
        vec2 sun = vec2(0.5 * resolution.x, resolution.y + 170.0 - 210.0 * sunrise);
        float glow = exp(-length(px - sun) / (190.0 + 140.0 * sunrise));
        col = mix(col, mix(GOLD, SURFACE, 0.45), glow * sunrise * 0.85);
    }
    return col;
}

// Brief answers: x mist light, y pine ripple ink, z rose petal light.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        float age = e.z;
        if (age > 1.8) break;
        int kind = impulseKinds[k];
        if (kind == CLOSE) {
            if (age > 1.2) continue;
            float front = closingFront(px, e);
            if (front > 160.0) continue;
            float g = swell(age, 0.1, 1.2);
            a.x += exp(-front / 36.0) * 0.6 * g;
            a.z += exp(-front / 12.0) * 0.25 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 560.0) continue;
        if (kind == OPEN) {
            if (age > 0.8) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.15, 0.8);
            a.z += exp(-on / 14.0) * 0.65 * g;
            a.x += exp(-on / 30.0) * 0.30 * g;
        } else if (kind == LAND) {
            // Pond ripples: three soft rings spreading through the mist.
            float g = exp(-age * 1.7) * e.w;
            for (int r = 0; r < 3; r++) {
                float front = d - (age - 0.13 * float(r)) * 300.0;
                a.y += exp(-abs(front) / 5.0) * 0.45 * g * (1.0 - 0.28 * float(r)) * step(0.0, age - 0.13 * float(r));
            }
            a.x += exp(-abs(d - age * 300.0) / 40.0) * 0.35 * g;
        } else if (kind == FOCUS) {
            a.z += 0.45 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float lifted = 0.0, shadow = 0.0, petals = 0.0, focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        lifted = max(lifted, w.lift * exp(-d / 130.0) * w.alpha);
        shadow = max(shadow, windowShadow(px, w, vec2(0.15, 1.0), 14.0 + 18.0 * w.lift, 26.0 + 30.0 * w.lift));
        // A dragged pane leaves a lane of rose petal light behind it.
        float k = wakeStrength(w, 1000.0);
        if (k > 0.0) {
            vec2 c = w.rect.xy + w.rect.zw * 0.5;
            vec2 tail = -w.velocity * 0.32;
            float t = clamp(dot(px - c, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
            float lane = length(px - c - tail * t) - min(w.rect.z, w.rect.w) * 0.45 * (1.0 - t);
            petals = max(petals, exp(-max(lane, 0.0) / 34.0) * (1.0 - t) * k);
        }
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }

    vec3 world = dawn(px, voice);
    vec3 col = world;
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    vec3 a = answers(px);

    if (nearest > -1.0) {
        col = mix(col, mix(ROSE, SURFACE, 0.72), lifted * 0.28);
        col *= mix(vec3(1.0), vec3(0.88, 0.86, 0.93), shadow * 0.6);
        col = mix(col, mix(ROSE, SURFACE, 0.5), petals * 0.42);

        // The dawn halo: its light drifts round the pane, foam, iris, rose.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 64.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            vec3 hue = dawnHue(around(px, focused) + cycle(60.0));
            float halo = exp(-max(fd, 0.0) / 18.0) * (0.30 + 0.20 * flare) * focusAlpha;
            col = mix(col, mix(hue, SURFACE, 0.35), clamp(halo, 0.0, 0.6));
        }

        float clear = smoothstep(4.0, 14.0, nearest);
        col = mix(col, mix(PINE, FOAM, 0.4), min(a.y, 1.0) * 0.6 * clear);
        col = mix(col, mix(ROSE, SURFACE, 0.3), min(a.z, 1.0) * 0.6 * clear);
        col = mix(col, SURFACE, min(a.x, 1.0) * 0.7);
    }

    // Morning-mist glass: the dawn blooms through, softened, with a faint
    // rose light caught along the top of the pane.
    if (inside > 0.0) {
        col = mix(col, mix(world, SURFACE, 0.45), inside);
        int over = seen.over;
        if (over >= 0) {
            Window o = window(px, over);
            float top = exp(-max(px.y - o.rect.y, 0.0) / 90.0);
            col = mix(col, mix(ROSE, SURFACE, 0.8), top * 0.35 * o.alpha * inside);
            col = mix(col, SURFACE, glassStreak(px, o.rect) * 0.22 * o.alpha * inside);
        }
    }

    // The bar: parchment, ruled with a hairline that runs foam to iris.
    float below;
    if (atBar(px, below)) {
        col = mix(col, mix(BASE, SURFACE, 0.5), 0.72 * step(below, 0.0));
        vec3 rule = mix(FOAM, IRIS, px.x / resolution.x);
        col = mix(col, rule, (1.0 - smoothstep(0.3, 1.1, abs(below - 0.5))) * 0.55);
        col *= 1.0 - 0.04 * step(0.0, below) * exp(-below / 10.0);
    }
    return vec4(col, 1.0);
}

// Each window's edge: a soft highlight-grey line at rest, lit toward the
// top; with focus, one 2 px ring whose colour drifts round it from foam
// through iris to rose, in a petal-soft halo.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 22.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float lit = max(-n.y, 0.0);
    float flare = windowFlare(w.i, 0.6);

    float edge = glassSide(d, 4.0);
    vec3 bent = mix(worldAt(px + n * 9.0).rgb, SURFACE, 0.35);

    float line = focus
        ? (1.0 - smoothstep(1.0, 2.0, abs(d - 1.0))) * 0.95
        : (1.0 - smoothstep(0.35, 1.2, abs(d - 0.5))) * 0.78;
    vec3 ring = dawnHue(around(px, w.rect) + cycle(60.0));
    vec3 tint = focus ? ring : mix(mix(HIGHLIGHT, SUBTLE, 0.35), SURFACE, lit * 0.4);
    float halo = focus ? exp(-max(d, 0.0) / 10.0) * step(0.0, d) * (0.22 + 0.18 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.7, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.7 * (1.0 - line) + tint * line + mix(ring, SURFACE, 0.4) * halo * (1.0 - line);
    return vec4(min(col, vec3(a)), a);
}
