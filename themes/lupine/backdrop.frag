// omarchy-cinema contract 17
// Lupine: a bright Swiss editorial plane. Clean #fafafa architecture on a
// faint modular grid, crossed by three cobalt silk ribbons, Lupine's blue
// wave, turning slowly in one cool light. Windows are clear glass slabs
// standing on the plane: they bend the ribbons round their edges and cast a
// crisp caustic line of light beside them, which lags behind a dragged
// slab. Opening draws a crisp cobalt outline in, closing sends a square
// front out, a landing throws alignment guides out along the window's
// edges, and dictation sets the silk vibrating. Focus is one cobalt rule
// and a caustic tinted cobalt.

const vec3 PLANE = vec3(0.980, 0.980, 0.980);
const vec3 WHITE = vec3(1.0);
const vec3 GREY = vec3(0.925, 0.925, 0.925);
const vec3 RULE = vec3(0.741, 0.741, 0.741);
const vec3 INK = vec3(0.129, 0.129, 0.129);
const vec3 COBALT = vec3(0.196, 0.392, 0.922);
const vec3 SKY = vec3(0.329, 0.510, 1.0);
const vec3 VIOLET = vec3(0.541, 0.290, 0.843);
const vec2 LIGHT = vec2(0.45, 0.89);

float fineness() {
    return 1.0 - smoothstep(0.8, 3.0, spread);
}

// One silk ribbon k at q: its centre runs low left to high right, twisting
// as it goes. x its cover, y the twist's light on it, z its crisp edges.
vec3 ribbon(vec2 q, int k) {
    float f = float(k);
    float x = q.x / resolution.x;
    float sway = sin(x * (2.3 + 0.4 * f) + cycle(60.0 + 30.0 * f) * TAU + f * 2.1);
    float hum = voice * sin(q.x * 0.018 - cycle(2.0) * TAU + f) * 18.0;
    float centre = resolution.y * (0.80 - 0.55 * x + 0.05 * f) + sway * (60.0 + 20.0 * f) + hum;
    float twist = sin(x * (3.1 + f) - cycle(90.0 + 30.0 * f) * TAU + f * 1.3);
    float half_ = (12.0 + 10.0 * f) + length(vec2(twist, 0.18)) * (34.0 + 12.0 * f);
    float d = abs(q.y - centre) - half_;
    float soft = 0.8 + spread;
    float cover = 1.0 - smoothstep(-soft, soft, d);
    float edges = (1.0 - smoothstep(0.3, 1.1, abs(d))) * fineness();
    float light = 0.5 + 0.5 * twist * (q.y - centre) / max(half_, 1.0);
    return vec3(cover, light, edges);
}

// The plane at q: white architecture, its modular grid, the cobalt silk.
vec3 plane(vec2 q) {
    vec2 uv = q / resolution;
    vec3 col = mix(WHITE, PLANE, smoothstep(0.0, 1.0, length(uv - vec2(0.3, 0.1))));
    vec2 g = abs(mod(q + 48.0, 96.0) - 48.0);
    float grid = (1.0 - smoothstep(0.3, 1.0, min(g.x, g.y))) * fineness();
    col = mix(col, GREY, grid * 0.35 + (1.0 - fineness()) * 0.008);
    for (int k = 0; k < 3; k++) {
        vec3 r = ribbon(q, k);
        vec3 silk = mix(mix(SKY, WHITE, 0.80), mix(COBALT, WHITE, 0.45), r.y);
        col = mix(col, col * silk, r.x * 0.9);
        col = mix(col, COBALT, r.z * 0.35);
    }
    return col;
}

// Brief answers: x plane light, y cobalt line.
vec2 answers(vec2 px) {
    vec2 a = vec2(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        float age = e.z;
        if (age > 1.4) break;
        int kind = impulseKinds[k];
        if (kind == CLOSE) {
            if (age > 0.9) continue;
            vec2 o = abs(px - e.xy);
            float front = abs(max(o.x, o.y) - 30.0 - age * 280.0);
            if (front > 80.0) continue;
            float g = swell(age, 0.06, 0.9);
            a.y += (1.0 - smoothstep(0.4, 1.3, front)) * 0.7 * g;
            a.x += exp(-front / 24.0) * 0.35 * g;
            continue;
        }
        if (kind == LAND) {
            // Alignment guides run out from the window's four edges.
            vec4 r = impulseRect(k);
            float g = exp(-age * 2.4) * e.w;
            vec2 lo = r.xy, hi = r.xy + r.zw;
            float outX = max(max(lo.x - px.x, px.x - hi.x), 0.0);
            float outY = max(max(lo.y - px.y, px.y - hi.y), 0.0);
            float reach = 40.0 + age * 900.0;
            float vert = min(abs(px.x - lo.x), abs(px.x - hi.x));
            float horz = min(abs(px.y - lo.y), abs(px.y - hi.y));
            float guide = (1.0 - smoothstep(0.3, 1.1, vert)) * step(0.5, outY) * (1.0 - smoothstep(reach * 0.6, reach, outY))
                        + (1.0 - smoothstep(0.3, 1.1, horz)) * step(0.5, outX) * (1.0 - smoothstep(reach * 0.6, reach, outX));
            a.y += guide * 0.55 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 300.0) continue;
        if (kind == OPEN) {
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.1, 0.7);
            a.y += (1.0 - smoothstep(0.4, 1.3, on)) * 0.8 * g;
            a.x += exp(-on / 16.0) * 0.3 * g;
        } else if (kind == FOCUS) {
            a.y += 0.35 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float shadow = 0.0, caustic = 0.0, focusCaustic = 0.0, focusRounding = 0.0;
    vec2 bend = vec2(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float edge = edgeDistance(w);
        // The slab bends the plane round its edges.
        if (edge > 0.0 && edge < 60.0) bend += edgeNormal(px, w.rect, w.rounding) * 12.0 * exp(-edge / 18.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, LIGHT, 6.0 + 10.0 * w.lift, 5.0 + 12.0 * w.lift));
        // Its caustic: a sliver of light thrown beside it along the light,
        // trailing a moving slab.
        vec2 lag = -w.velocity * 0.05;
        float lagLength = length(lag);
        lag *= lagLength > 90.0 ? 90.0 / lagLength : 1.0;
        float c = rectDistance(px - LIGHT * (12.0 + 8.0 * w.lift) - lag, w.rect, w.rounding);
        float line = exp(-abs(c) / 2.6) * smoothstep(2.0, 8.0, edge) * w.alpha;
        caustic = max(caustic, line);
        if (w.i == focusedIndex) {
            focusCaustic = line;
            focusRounding = w.rounding;
        }
    }

    vec3 world = plane(px - bend);
    vec3 col = world;
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    vec2 a = answers(px);

    // Dictation: a cobalt baseline brightening along the foot of the plane.
    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        col = mix(col, mix(SKY, WHITE, 0.55), exp(-fromFoot / (24.0 + 70.0 * voice)) * voice * 0.6);
        col = mix(col, COBALT, (1.0 - smoothstep(0.5, 1.5, abs(fromFoot - 3.0))) * voice * 0.8);
    }

    if (nearest > -1.0) {
        col *= mix(vec3(1.0), vec3(0.86, 0.88, 0.94), shadow * 0.5);
        col = mix(col, WHITE, caustic * (1.0 - focusCaustic) * 0.8);
        col = mix(col, mix(SKY, WHITE, 0.25), focusCaustic * 0.5 * focusAlpha);

        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 40.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            float glow = exp(-max(fd, 0.0) / 12.0) * (0.14 + 0.16 * flare) * focusAlpha;
            col = mix(col, mix(SKY, WHITE, 0.3), glow);
        }

        float clear = smoothstep(2.0, 6.0, nearest);
        col = mix(col, COBALT, min(a.y, 1.0) * 0.85 * clear);
        col = mix(col, WHITE, min(a.x, 1.0) * 0.7);
    }

    // Clear architectural glass: the silk reads through, calm.
    if (inside > 0.0) {
        col = mix(col, mix(world, PLANE, 0.5), inside);
    }

    // The bar: white, ruled off in cobalt.
    float below;
    if (atBar(px, below)) {
        col = mix(col, WHITE, 0.85 * step(below, 0.0));
        col = mix(col, COBALT, (1.0 - smoothstep(0.3, 1.0, abs(below - 0.5))) * 0.6);
    }
    return vec4(col, 1.0);
}

// Each window's edge: a crisp 1 px neutral rule at rest; with focus, one
// 2 px cobalt rule. The slab's thickness splits the plane behind it into a
// faint prism, blue bent further than red.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 10.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.5);

    float edge = glassSide(d, 3.0);
    vec3 prism = vec3(worldAt(px + n * 5.0).r, worldAt(px + n * 7.0).g, worldAt(px + n * 9.0).b);
    prism = mix(prism, WHITE, 0.3);

    float line = focus
        ? (1.0 - smoothstep(1.0, 1.6, abs(d - 1.0))) * 1.0
        : (1.0 - smoothstep(0.3, 0.9, abs(d - 0.5))) * 0.9;
    vec3 tint = focus ? mix(COBALT, SKY, 0.25 * flare) : RULE;

    float a = clamp(max(edge * 0.65, line), 0.0, 1.0);
    vec3 col = prism * edge * 0.65 * (1.0 - line) + tint * line;
    return vec4(min(col, vec3(a)), a);
}
