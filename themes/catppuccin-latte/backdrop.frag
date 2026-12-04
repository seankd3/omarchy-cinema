// omarchy-cinema contract 16
// Catppuccin Latte: a sunlit café morning. Layers of pastel daylight, peach,
// flamingo, pink, lavender, sky and teal, lie stacked like poured latte
// foam, each a porcelain sheet with a bright lip and a soft lavender shadow
// on the one below, drifting slowly. A dragged window pulls the layers with
// it like a spoon through foam, a landing ripples them, and dictation
// lifts the cool lower layers while a warm glow pools at the foot of the
// screen. Every window is café-cream glass with a porcelain bevel; focus is
// a soft lavender bloom ringed in Latte blue.

const vec3 CREAM = vec3(0.973, 0.965, 0.957);
const vec3 PORCELAIN = vec3(0.996, 0.996, 1.0);
const vec3 INK = vec3(0.298, 0.310, 0.412);
const vec3 SUBTEXT = vec3(0.424, 0.435, 0.522);
const vec3 SURFACE2 = vec3(0.675, 0.690, 0.745);
const vec3 BLUE = vec3(0.118, 0.400, 0.961);
const vec3 LAVENDER = vec3(0.447, 0.529, 0.992);
const vec3 PEACH = vec3(0.996, 0.392, 0.043);
const vec3 FLAMINGO = vec3(0.867, 0.471, 0.471);
const vec3 PINK = vec3(0.918, 0.463, 0.796);
const vec3 SKY = vec3(0.016, 0.647, 0.898);
const vec3 TEAL = vec3(0.090, 0.573, 0.600);
const vec2 SUN = vec2(-0.35, -0.94);

// The edge between pastel layer k and the one below it, as a y in px: a slow
// wave whose height the voice raises for the cool lower layers.
float layerEdge(int k, float x) {
    float f = float(k);
    float base = (0.17 + 0.165 * f) * resolution.y;
    float lift = k >= 3 ? voice * (28.0 + 14.0 * f) : 0.0;
    float a = (0.0011 + 0.00023 * f) * x + cycle(60.0 + 30.0 * f) * TAU * (k % 2 == 0 ? 1.0 : -1.0) + f * 1.7;
    float b = 0.0019 * x - cycle(120.0) * TAU + f * 0.9;
    return base - lift + sin(a) * (34.0 + 6.0 * f + 10.0 * voice) + sin(b) * 14.0;
}

vec3 layerTint(int k) {
    if (k == 0) return mix(CREAM, PEACH, 0.17);
    if (k == 1) return mix(CREAM, FLAMINGO, 0.24);
    if (k == 2) return mix(CREAM, PINK, 0.20);
    if (k == 3) return mix(CREAM, LAVENDER, 0.28);
    if (k == 4) return mix(CREAM, SKY, 0.24);
    return mix(CREAM, TEAL, 0.22);
}

// The stacked pastel foam at q (px, already bent by drags and ripples): each
// layer a sheet whose lip catches the sun and whose underside shades the
// next, and the morning sun from the top left over all of it.
vec3 foam(vec2 q) {
    float fine = 1.0 - smoothstep(1.0, 4.0, spread);
    float soft = 1.0 + spread;
    vec3 col = layerTint(0);
    float shade = 0.0, lip = 0.0;
    for (int k = 0; k < 5; k++) {
        float dy = q.y - layerEdge(k, q.x);
        col = mix(col, layerTint(k + 1), smoothstep(-soft, soft, dy));
        shade = max(shade, step(0.0, dy) * exp(-dy / 26.0));
        lip = max(lip, exp(-abs(dy + 1.5) / 1.3) * fine);
    }
    // Each layer is a little deeper toward its foot, like foam settling.
    col = mix(col, col * vec3(0.975, 0.97, 0.985), smoothstep(0.0, 1.0, q.y / resolution.y) * 0.6);
    col = mix(col, col * vec3(0.86, 0.86, 0.93), shade * 0.30);
    col = mix(col, PORCELAIN, lip * 0.55);

    vec2 uv = q / resolution;
    float sun = exp(-dot(uv - vec2(0.12, -0.05), uv - vec2(0.12, -0.05)) * 2.2);
    col = mix(col, mix(PORCELAIN, PEACH, 0.04), sun * 0.45);
    return col;
}

// Brief answers: x cream light, y lavender ink, z the layers' ripple (px),
// w peach ink.
vec4 answers(vec2 px) {
    vec4 a = vec4(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        float age = e.z;
        if (age > 1.6) break;
        int kind = impulseKinds[k];
        if (kind == CLOSE) {
            if (age > 1.1) continue;
            float front = closingFront(px, e);
            if (front > 140.0) continue;
            float g = swell(age, 0.1, 1.1);
            a.w += exp(-front / 30.0) * 0.32 * g;
            a.x += exp(-front / 70.0) * 0.30 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 520.0) continue;
        if (kind == OPEN) {
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.12, 0.7);
            a.y += exp(-on / 10.0) * 0.55 * g;
            a.x += exp(-on / 26.0) * 0.40 * g;
        } else if (kind == LAND) {
            float front = d - age * 330.0;
            float g = exp(-age * 2.2) * e.w;
            a.z += sin(front * 0.055) * exp(-abs(front) / 70.0) * 16.0 * g;
            a.x += exp(-abs(front) / 40.0) * 0.40 * g;
            a.y += exp(-abs(front - 10.0) / 16.0) * 0.30 * g;
        } else if (kind == FOCUS) {
            a.y += 0.55 * focusWarmth(d, e);
            a.x += 0.30 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float lifted = 0.0, shadow = 0.0, focusRounding = 0.0;
    vec2 pull = vec2(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        lifted = max(lifted, w.lift * exp(-d / 110.0) * w.alpha);
        shadow = max(shadow, windowShadow(px, w, vec2(0.3, 1.0), 10.0 + 16.0 * w.lift, 18.0 + 26.0 * w.lift));
        // A dragged window pulls the foam along behind it.
        pull += w.velocity * 0.07 * wakeStrength(w, 900.0) * exp(-d / 150.0);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float len = length(pull);
    pull *= len > 70.0 ? 70.0 / len : 1.0;

    vec4 a = answers(px);
    vec3 world = foam(px - pull - vec2(0.0, a.z));
    vec3 col = world;

    // Voice: a warm glow pooling at the foot of the screen.
    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        float span = exp(-pow((px.x / resolution.x - 0.5) * 2.0, 2.0));
        col = mix(col, mix(PORCELAIN, PEACH, 0.12), exp(-fromFoot / (60.0 + 120.0 * voice)) * span * voice * 0.8);
    }

    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    if (nearest > -1.0) {
        col = mix(col, PORCELAIN, lifted * 0.22);
        col *= mix(vec3(1.0), vec3(0.83, 0.83, 0.90), shadow * 0.55);

        // One soft lavender bloom round the focused window.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 60.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            float bloom = exp(-max(fd, 0.0) / 18.0) * (0.26 + 0.20 * flare) * focusAlpha;
            col = mix(col, mix(LAVENDER, PORCELAIN, 0.45), clamp(bloom, 0.0, 0.6));
        }

        float clear = smoothstep(4.0, 14.0, nearest);
        col = mix(col, mix(LAVENDER, PORCELAIN, 0.25), min(a.y, 1.0) * 0.7 * clear);
        col = mix(col, mix(PEACH, PORCELAIN, 0.45), min(a.w, 1.0) * 0.7 * clear);
        col = mix(col, PORCELAIN, min(a.x, 1.0) * 0.75);
    }

    // Café-cream glass: the pastel layers glow through, milky and calm, with
    // a porcelain sheen along the top and the morning streak across it.
    if (inside > 0.0) {
        col = mix(col, mix(world, CREAM, 0.38), inside);
        int over = seen.over;
        if (over >= 0) {
            Window o = window(px, over);
            float sheen = exp(-max(px.y - o.rect.y, 0.0) / 70.0);
            col = mix(col, PORCELAIN, (0.32 * glassStreak(px, o.rect) + 0.22 * sheen) * o.alpha * inside);
        }
    }

    // The bar: a cream porcelain shelf with a bright lip over a lavender rule.
    float below;
    if (atBar(px, below)) {
        col = mix(col, mix(CREAM, PORCELAIN, 0.5), 0.7 * step(below, 0.0));
        col = mix(col, PORCELAIN, exp(-abs(below + 1.5) / 0.8) * 0.8);
        col = mix(col, mix(LAVENDER, SUBTEXT, 0.35), exp(-abs(below) / 0.7) * 0.55);
        col *= 1.0 - 0.05 * step(0.0, below) * exp(-below / 6.0);
    }
    return vec4(col, 1.0);
}

// Each window's edge: a porcelain bevel at rest, its top lit by the morning
// sun and its foot a shade of Latte's surface grey; with focus, one 2 px
// Latte blue ring that turns lavender where the sun catches it, in a soft
// lavender bloom.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 22.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float lit = max(dot(n, SUN), 0.0);
    float shaded = max(-dot(n, SUN), 0.0);
    float flare = windowFlare(w.i, 0.6);

    float edge = glassSide(d, 3.5);
    vec3 bent = mix(worldAt(px + n * 7.0).rgb, PORCELAIN, 0.45);

    float line = focus
        ? (1.0 - smoothstep(1.0, 2.0, abs(d - 1.0))) * 0.95
        : (1.0 - smoothstep(0.3, 1.1, abs(d - 0.5))) * 0.80;
    vec3 rest = mix(mix(SURFACE2, PORCELAIN, lit * 0.55), SUBTEXT, shaded * 0.35);
    vec3 ring = mix(BLUE, LAVENDER, lit * 0.6);
    vec3 tint = focus ? ring : rest;
    float halo = focus ? exp(-max(d, 0.0) / 9.0) * step(0.0, d) * (0.24 + 0.18 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.7, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.7 * (1.0 - line) + tint * line + mix(LAVENDER, PORCELAIN, 0.4) * halo * (1.0 - line);
    return vec4(min(col, vec3(a)), a);
}
