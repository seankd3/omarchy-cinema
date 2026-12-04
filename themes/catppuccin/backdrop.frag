// omarchy-cinema contract 16
// Catppuccin: a velvet twilight. Soft folds of plush base catch a lavender
// sheen, the last of the dusk glows peach and pink low on the screen, and
// clouds of pastel light, lavender, mauve and pink, drift and breathe above
// it, a few sparkles twinkling in them. Every window is a pane of soft
// frosted glass that the clouds glow behind; the focused one sits in a warm,
// cosy halo (specs/depth.md).

const vec3 LAVENDER = vec3(0.706, 0.745, 0.996); // #b4befe
const vec3 MAUVE = vec3(0.796, 0.651, 0.969);    // #cba6f7
const vec3 PINK = vec3(0.961, 0.761, 0.906);     // #f5c2e7
const vec3 PEACH = vec3(0.980, 0.702, 0.529);    // #fab387
const vec3 ROSEWATER = vec3(0.961, 0.878, 0.863); // #f5e0dc
const vec3 CRUST = vec3(0.067, 0.067, 0.106);    // #11111b
const vec3 DUSK = vec3(0.150, 0.118, 0.200);
const vec2 HALO = vec2(0.3, 5.0);

// Soft value noise, four octaves, each turned a little against the last so
// no lattice lines up.
float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int k = 0; k < 4; k++) {
        s += a * noise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(1.7, 9.2);
        a *= 0.5;
    }
    return s;
}

// The pastels the clouds glow in, lavender through mauve to pink: deeper
// than the palette's own, since dim light on the dark base greys them, and
// they come back to the palette's pastels where they are bright.
vec3 pastel(float t) {
    float s = 0.5 + 0.5 * sin(TAU * t);
    vec3 lav = vec3(0.45, 0.52, 1.0), mauve = vec3(0.66, 0.40, 1.0), pink = vec3(1.0, 0.45, 0.78);
    return mix(mix(lav, mauve, smoothstep(0.0, 0.55, s)), pink, smoothstep(0.55, 1.0, s));
}

// The warm halo's tint, pink at the top of a window running to peach at its
// foot.
vec3 warmth(float down) {
    return mix(mix(PINK, MAUVE, 0.35), PEACH, smoothstep(0.1, 1.0, down));
}

// The velvet's folds: a slow height field, and how steeply it folds at px,
// where the pile catches the light.
vec2 velvet(vec2 px) {
    vec2 p = px / 340.0 + orbit(900.0, 0.4);
    float h = noise(p) * 0.65 + noise(p * 2.1 + 3.3) * 0.35;
    const float E = 0.02;
    float hx = noise(p + vec2(E, 0.0)) * 0.65 + noise((p + vec2(E, 0.0)) * 2.1 + 3.3) * 0.35;
    float hy = noise(p + vec2(0.0, E)) * 0.65 + noise((p + vec2(0.0, E)) * 2.1 + 3.3) * 0.35;
    return vec2(h, length(vec2(hx - h, hy - h)) / E);
}

// The pastel clouds at px: their glow (rgb) and how dense they are (a).
vec4 clouds(vec2 px, float breath) {
    vec2 q = px / resolution.y;
    float warp = fbm(q * 1.7 + orbit(240.0, 0.35));
    float c = fbm(q * 1.3 + vec2(warp * 1.3, warp * 0.7) + orbit(600.0, 0.6));
    float dense = smoothstep(0.36, 0.78, c);
    float high = 1.0 - smoothstep(0.35, 0.95, q.y);
    vec3 tint = pastel(q.x * 0.45 + warp * 1.1 + cycle(120.0));
    return vec4(tint * (dense * dense * 0.34 + dense * 0.07) * (0.8 + 0.2 * breath) * (0.5 + 0.5 * high), dense);
}

// Sparkles: a few soft four-pointed glints, a 140 px cell each at most,
// twinkling slowly; their rays shrink to a soft point where the world is
// drawn coarse.
float sparkles(vec2 px, float boost) {
    const float CELL = 140.0;
    vec2 c = floor(px / CELL);
    float h = hash(c + 41.0);
    if (h < 0.72) return 0.0;
    vec2 at = (c + 0.2 + 0.6 * vec2(hash(c + 3.0), hash(c + 4.0))) * CELL;
    vec2 d = abs(px - at);
    float twinkle = pow(0.5 + 0.5 * sin(TAU * (cycle(6.0) + h * 7.0)), 4.0);
    float s = max(1.0, spread);
    float star = exp(-length(d) / (1.4 * s)) + (exp(-d.x / (0.7 * s)) * exp(-d.y / 9.0) + exp(-d.y / (0.7 * s)) * exp(-d.x / 9.0)) * 0.5 / s;
    return star * (0.12 + 0.5 * twinkle + boost) * (0.5 + 0.5 * hash(c + 9.0));
}

// What happened lately, answered softly: the light it adds (rgb) and how
// much the sparkles near it brighten (a).
vec4 answers(vec2 px) {
    vec3 light = vec3(0.0);
    float glint = 0.0;
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.3) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // A soft puff of lavender spreads where the pane was and fades.
            float front = closingFront(px, e);
            if (front > 160.0) continue;
            light += LAVENDER * (0.22 * exp(-front / 26.0) + 0.12 * glowLine(front, 1.6, HALO)) * swell(age, 0.12, 1.0);
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 360.0) continue;
        if (kind == OPEN) {
            // A soft pink bloom settles onto the pane, waking the sparkles
            // round it.
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            float glow = swell(age, 0.15, 0.7);
            light += mix(PINK, MAUVE, 0.3) * (0.3 * exp(-on / 16.0) + 0.3 * glowLine(on, 1.4, HALO)) * glow;
            glint += exp(-d / 90.0) * glow;
        } else if (kind == LAND) {
            // A soft bounce: a plush wave runs out and a gentler one follows,
            // twinkling the sparkles as they pass.
            float glow = (1.0 - smoothstep(0.0, 1.3, age)) * exp(-age * 1.6) * e.w;
            float f1 = abs(d - age * 360.0), f2 = abs(d - max(age - 0.22, 0.0) * 300.0);
            light += mix(MAUVE, PINK, 0.5) * (0.55 * exp(-f1 / 30.0) + 0.25 * exp(-f2 / 24.0) * step(0.22, age)) * glow;
            light += warmth(0.5) * exp(-d / 60.0) * exp(-age * 4.0) * 0.6 * e.w;
            glint += 3.0 * exp(-f1 / 50.0) * glow;
        } else if (kind == FOCUS) {
            light += warmth(0.5) * 0.45 * focusWarmth(d, e);
        }
    }
    return vec4(light, glint);
}

// A moving pane's wake: a soft pastel comet of its past outlines, pink
// fading to lavender, with sparkles in it (a).
vec4 comet(vec2 px, Window w) {
    if (length(w.velocity) < 40.0 || w.d <= 0.0) return vec4(0.0);
    float k = wakeStrength(w, 1300.0);
    vec3 light = vec3(0.0);
    float glint = 0.0;
    for (int g = 1; g <= 4; g++) {
        float t = float(g) / 4.0;
        float d = rectDistance(px, ago(w, 0.05 * float(g)), w.rounding);
        float body = (1.0 - smoothstep(-40.0, 30.0, d)) * (1.0 - 0.2 * float(g));
        light = max(light, mix(PINK, LAVENDER, t) * body * 0.22 * k);
        glint += body * k;
    }
    return vec4(light, glint);
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0, glint = 0.0;
    vec3 wake = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 120.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 16.0 + 30.0 * w.lift, 36.0 + 40.0 * w.lift));
        vec4 c = comet(px, w);
        wake = max(wake, c.rgb);
        glint += c.a;
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    vec4 answered = answers(px);
    glint += answered.a;
    // The clouds breathe slowly, and with your voice.
    float breath = 0.5 + 0.5 * sin(TAU * cycle(20.0)) + 1.4 * voice;

    // Twilight: deep crust overhead, the dusk's peach and pink glowing low.
    vec2 uv = px / resolution;
    vec3 col = mix(CRUST, background, smoothstep(0.0, 0.55, uv.y));
    col = mix(col, DUSK, smoothstep(0.55, 1.0, uv.y));
    vec3 light = mix(PINK, PEACH, smoothstep(0.75, 1.0, uv.y)) * 0.16 * smoothstep(0.55, 1.0, uv.y) * (1.0 - 0.6 * abs(uv.x - 0.5));

    // The velvet: its folds shade the base and their crests catch a sheen.
    vec2 v = velvet(px);
    // Under the glass the folds flatten, so text sits on calm plush.
    col *= mix(0.74 + 0.5 * v.x, 0.98, 0.8 * inside);
    light += mix(LAVENDER, MAUVE, v.x) * 0.08 * smoothstep(0.5, 2.0, v.y) * (1.0 - inside);

    // The clouds glow behind the glass too, softly: the frost makes them
    // luminescence, but never more than a calm glow behind text.
    vec4 cl = clouds(px, breath);
    light += cl.rgb * (1.0 - 0.45 * inside);
    // and gather a little round each pane, as light in frosted glass does.
    light += mix(LAVENDER, MAUVE, 0.4) * near * (1.0 - inside) * (0.07 + 0.08 * cl.a);

    col *= 1.0 - 0.55 * shadow;
    light *= 1.0 - 0.5 * shadow;

    if (inside < 1.0) light += mix(ROSEWATER, pastel(px.x / resolution.x), 0.5) * sparkles(px, glint) * (1.0 - inside);

    // The warm halo round the focused window, breathing gently.
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, 16.0);
        if (fd > -1.0 && fd < 300.0) {
            float down = clamp((px.y - focused.y) / max(focused.w, 1.0), 0.0, 1.0);
            float purr = 1.0 + 0.08 * sin(TAU * cycle(8.0)) + 0.4 * voice;
            light += warmth(down) * (0.18 * exp(-max(fd, 0.0) / 30.0) + 0.08 * exp(-max(fd, 0.0) / 130.0)) * purr * (1.0 - inside) * focusAlpha;
        }
    }

    light += answered.rgb + wake;

    // The frosted glass catches the light: a soft streak sliding with each
    // pane and a rosy glow along its upper glass.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        vec4 r = o.rect;
        float top = exp(-(px.y - r.y) / 120.0);
        light += mix(ROSEWATER, LAVENDER, 0.5) * (0.04 * glassStreak(px, r) + 0.05 * top) * o.alpha;
    }

    // The bar's lower edge: a soft lavender line, a pink glint drifting
    // along it.
    float below;
    if (atBar(px, below)) {
        light += LAVENDER * glowLine(abs(below), 1.2, HALO) * 0.35;
        float gx = cycle(20.0) * (resolution.x + 600.0) - 300.0;
        light += PINK * exp(-abs(px.x - gx) / 160.0) * glowLine(abs(below), 1.6, HALO) * 0.5;
        light += LAVENDER * 0.04 * step(below, 0.0);
    }

    vec2 lens = uv - 0.5;
    float fall = 1.0 - 0.45 * dot(lens, lens);
    return vec4(col * fall + (1.0 - exp(-light * fall * 1.25)), 1.0);
}

// Each pane's edge (specs/depth.md, part 2): soft frosted glass with rounded
// corners. Its outer seven pixels show the world behind bent through it and
// frosted pale, a soft rosewater light lines its top, a quiet surface-grey
// hairline traces it, and the focused pane's is mauve running to pink, in
// the warm halo.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 40.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float down = clamp((px.y - w.rect.y) / max(w.rect.w, 1.0), 0.0, 1.0);
    vec3 tint = focus ? mix(MAUVE, PINK, down) : vec3(0.31, 0.32, 0.42);
    float top = clamp(-n.y, 0.0, 1.0);
    vec3 behind = d < 10.0 ? worldAt(px - n * 12.0).rgb : vec3(0.0);
    vec3 frosted = mix(behind * 1.2, LAVENDER * 0.5, 0.18);
    float side = glassSide(d, 7.0) * (0.55 + 0.45 * top);
    float rim = (1.0 - smoothstep(0.4, 1.5, abs(d - 0.5))) * (focus ? 0.85 : 0.5) * (0.9 + 0.2 * w.lift);
    float catchLight = (1.0 - smoothstep(0.0, 2.0, abs(d + 1.0))) * top * 0.22;
    float glow = focus ? (0.14 * exp(-max(d, 0.0) / 6.0) + 0.1 * exp(-max(d, 0.0) / 18.0)) * step(0.0, d) : 0.0;
    vec3 col = frosted * side * 0.8 + tint * rim + ROSEWATER * catchLight + warmth(down) * glow;
    float a = clamp(max(max(side * 0.8, rim), catchLight), 0.0, 1.0);
    return vec4(col, a);
}
