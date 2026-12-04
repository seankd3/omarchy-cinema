// omarchy-cinema contract 16
// Gruvbox: a warm analog studio at night. Dark wood panelling, its grain
// faint, lit by a lamp off the top left whose beam carries drifting dust and
// whose light flickers ever so slightly, as a flame's does; below the
// screen, valves glow amber in an amplifier, warming the room's foot and
// brightening as you speak. Every window is a pane of smoked glass in a
// tactile bevel: lamplight pools round it terracotta and gold, a muted cream
// line traces it, and the focused one glows amber-orange (specs/depth.md).

const vec3 WOOD = vec3(0.095, 0.078, 0.064);
const vec3 WOOD_LIGHT = vec3(0.150, 0.118, 0.090);
const vec3 CREAM = vec3(0.922, 0.859, 0.698);      // #ebdbb2
const vec3 GOLD = vec3(0.847, 0.651, 0.341);       // #d8a657
const vec3 ORANGE = vec3(0.906, 0.541, 0.306);     // #e78a4e
const vec3 TERRACOTTA = vec3(0.78, 0.38, 0.22);
const vec3 EMBER = vec3(0.918, 0.412, 0.384);      // #ea6962
const vec3 FILAMENT = vec3(1.0, 0.62, 0.28);
const vec2 HALO = vec2(0.25, 5.0);
const float BOARD = 170.0; // the panelling's boards, px wide

vec2 lampAt() {
    return vec2(resolution.x * 0.16, -resolution.y * 0.12);
}

// The lamp's flicker: a slow, slight unsteadiness, as a flame has.
float flicker() {
    return 1.0 + 0.035 * (noise(orbit(6.0, 3.0) + 2.0) - 0.5) + 0.02 * (noise(orbit(2.0, 2.0) + 9.0) - 0.5);
}

// The wood at px: its shade (0 to 1) from the grain, each board its own
// cut, and the seams between boards (y). Fine grain gives way to its mean
// where the world is drawn coarse.
vec2 wood(vec2 px) {
    float b = floor(px.x / BOARD);
    float x = px.x - b * BOARD;
    vec2 p = vec2(x, px.y + hash(vec2(b, 3.0)) * 900.0);
    // Grain: long lines bent round slow knots.
    float warp = noise(p * vec2(0.01, 0.0035) + b * 7.0) * 70.0 + noise(p * vec2(0.03, 0.009) + b) * 12.0;
    // Flat-sawn boards: the grain's lines arch round the heart, wider apart
    // where it rises.
    float heart = x - BOARD * (0.3 + 0.4 * hash(vec2(b, 2.0)));
    float arch = sqrt(heart * heart + pow(max(0.0, 220.0 - mod(p.y, 700.0) * 0.5), 2.0) * 0.12);
    float lines = 0.5 + 0.5 * sin((arch + warp) * 0.33 + hash(vec2(b, 1.0)) * 40.0);
    float fine = 1.0 - smoothstep(1.0, 3.0, spread);
    float grain = 0.5 + (lines - 0.5) * 0.32 * fine + (noise(p * vec2(0.02, 0.0025)) - 0.5) * 0.55;
    float tone = 0.75 + 0.5 * hash(vec2(b, 5.0));
    // Seams between the boards, and the end joints where one board meets
    // the next, staggered board to board.
    float joint = mod(p.y, 700.0);
    float seam = (1.0 - smoothstep(0.0, 1.2 + spread, min(min(x, BOARD - x), min(joint, 700.0 - joint)))) * mix(1.0, 0.3, 1.0 - fine);
    return vec2(grain * tone, seam);
}

// Dust in the lamp's beam: motes drifting on slow circles, each in its own
// 60 px cell; `stir` brightens them.
float dust(vec2 px, float stir) {
    const float CELL = 60.0;
    vec2 c = floor(px / CELL);
    float h = hash(c + 21.0);
    if (h < 0.8) return 0.0;
    float period = h < 0.88 ? 20.0 : h < 0.95 ? 30.0 : 60.0;
    vec2 at = (c + 0.5) * CELL + orbit(period, 14.0) * vec2(hash(c + 2.0) > 0.5 ? 1.0 : -1.0, 1.0) + (vec2(hash(c + 4.0), hash(c + 5.0)) - 0.5) * 20.0;
    float r = max(1.1, spread * 0.7);
    return exp(-length(px - at) / r) * (0.4 + 0.6 * hash(c + 7.0)) * (1.0 + stir) / max(1.0, spread * 0.6);
}

// How much of the lamp's beam reaches px: a wide cone down and to the right.
float beam(vec2 px) {
    vec2 l = lampAt();
    vec2 to = px - l;
    vec2 axis = normalize(vec2(0.55, 1.0));
    float along = dot(to, axis);
    float across = abs(dot(to, vec2(-axis.y, axis.x)));
    return smoothstep(0.0, 1.0, 1.0 - across / (along * 0.42 + 60.0)) * exp(-along / (resolution.y * 1.4));
}

// What happened lately, answered in warm light: the light it adds (rgb) and
// how much dust it stirs (a).
vec4 answers(vec2 px) {
    vec3 light = vec3(0.0);
    float stir = 0.0;
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.3) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // An ember ring spreads where the pane was, cooling to red as it
            // goes.
            float front = closingFront(px, e);
            if (front > 130.0) continue;
            vec3 tint = mix(ORANGE, EMBER, smoothstep(0.0, 0.8, age));
            light += tint * (glowLine(front, 1.2, HALO) * 0.4 + 0.12 * exp(-front / 30.0)) * swell(age, 0.1, 0.95);
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 340.0) continue;
        if (kind == OPEN) {
            // A filament warming: an amber ring settles onto the pane and
            // glows up slowly behind it.
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            light += FILAMENT * (glowLine(on, 1.2, HALO) * 0.45 + 0.14 * exp(-d / 40.0) * smoothstep(0.0, 0.5, age)) * swell(age, 0.25, 0.7);
        } else if (kind == LAND) {
            // A thump: a warm wave runs out through the room, kicking up the
            // dust as it passes, and the pane's edge flares gold.
            float f = abs(d - age * 360.0);
            float glow = (1.0 - smoothstep(0.0, 1.3, age)) * exp(-age * 1.5) * e.w;
            light += mix(GOLD, ORANGE, 0.4) * (glowLine(f, 1.6, HALO) * 0.8 + 0.18 * exp(-f / 60.0)) * glow;
            light += GOLD * exp(-d / 50.0) * exp(-age * 4.0) * 1.0 * e.w;
            stir += 6.0 * exp(-f / 50.0) * glow;
        } else if (kind == FOCUS) {
            light += mix(GOLD, ORANGE, 0.5) * 0.4 * focusWarmth(d, e);
        }
    }
    return vec4(light, stir);
}

vec4 backdrop(vec2 px) {
    vec2 lamp = lampAt();
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0, haze = 0.0, stir = 0.0;
    vec3 embers = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 110.0) * w.alpha;
        vec2 away = w.rect.xy + w.rect.zw * 0.5 - lamp;
        shadow = max(shadow, windowShadow(px, w, away, 22.0 + 46.0 * w.lift, 26.0 + 40.0 * w.lift));
        // A moving pane trails embers off its corners through a warm haze,
        // stirring the dust.
        float speed = length(w.velocity);
        if (speed >= 40.0 && w.d > 0.0) {
            float k = wakeStrength(w, 1300.0);
            vec2 tail = -w.velocity * 0.26;
            for (int c = 0; c < 4; c++) {
                vec2 a = w.rect.xy + w.rect.zw * vec2(float(c & 1), float(c >> 1));
                float t = clamp(dot(px - a, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
                embers += mix(FILAMENT, EMBER, t) * glowLine(segment(px, a, a + tail), 1.0 + 4.0 * t, HALO) * (1.0 - t) * 0.7 * k;
            }
            for (int g = 1; g <= 3; g++) {
                float d = rectDistance(px, ago(w, 0.06 * float(g)), w.rounding);
                haze = max(haze, (1.0 - smoothstep(-30.0, 30.0, d)) * (1.0 - 0.28 * float(g)) * k);
            }
            stir += 3.0 * haze;
        }
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    vec4 answered = answers(px);
    stir += answered.a;
    float flame = flicker();

    // The panelling, its grain calmer under the glass.
    vec2 wd = wood(px);
    float grain = mix(wd.x, 0.55, 0.7 * inside);
    vec3 col = mix(WOOD, WOOD_LIGHT, grain);
    col *= 1.0 - 0.45 * wd.y * (1.0 - inside);

    // The lamp's light: a broad warm pool from the top left, and its beam.
    float dl = length(px - lamp);
    float pool = exp(-dl / (resolution.y * 0.75));
    float cone = beam(px);
    vec3 light = mix(GOLD, CREAM, 0.3) * (0.14 * pool + 0.11 * cone) * flame;
    // The wood takes the lamp's colour where it is lit.
    col *= 0.7 + 0.9 * pool;

    // The valves' glow at the foot of the room, brightening as you speak.
    float foot = exp(-(resolution.y - px.y) / 160.0);
    float valves = 0.5 + 0.5 * noise(vec2(px.x * 0.0035, 0.0) + orbit(30.0, 0.8));
    light += FILAMENT * foot * (0.08 + 0.1 * valves * valves) * (1.0 + 2.2 * voice);

    col *= 1.0 - 0.6 * shadow;
    light *= 1.0 - 0.55 * shadow;

    // Dust in the beam, outside the glass.
    if (inside < 1.0) light += mix(CREAM, GOLD, 0.5) * dust(px, stir) * (cone * 1.4 + 0.08) * 0.5 * (1.0 - inside) * flame;

    // Lamplight pooled round the panes: gold at the glass, terracotta as it
    // falls away.
    if (seen.nearest > 0.0) {
        float gather = near * (1.0 - inside);
        light += mix(TERRACOTTA, GOLD, exp(-seen.nearest / 30.0)) * gather * 0.12 * flame;
    }

    // The focused pane's warm glow, gold above running to orange below.
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, 3.0);
        if (fd > -1.0 && fd < 260.0) {
            float down = clamp((px.y - focused.y) / max(focused.w, 1.0), 0.0, 1.0);
            light += mix(GOLD, ORANGE, down) * (0.24 * exp(-max(fd, 0.0) / 20.0) + 0.08 * exp(-max(fd, 0.0) / 100.0)) * (1.0 - inside) * focusAlpha * flame;
        }
    }

    light += answered.rgb + embers + TERRACOTTA * haze * 0.18 * (1.0 - inside);

    // The smoked glass catches the lamp: a soft streak sliding with each pane
    // and a warm glow along the edge that faces the lamp.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        vec4 r = o.rect;
        vec2 toLamp = normalize(lamp - r.xy - r.zw * 0.5);
        float facing = exp(-(dot(r.zw * 0.5, abs(toLamp)) - dot(px - r.xy - r.zw * 0.5, toLamp)) / 110.0);
        light += mix(GOLD, CREAM, 0.4) * (0.04 * glassStreak(px, r) + 0.06 * facing) * o.alpha * flame;
    }

    // The bar's lower edge: a muted cream line, warmed amber near the lamp.
    float below;
    if (atBar(px, below)) {
        float warm = exp(-abs(px.x - lamp.x) / (resolution.x * 0.3));
        light += mix(CREAM * 0.6, GOLD, warm) * glowLine(abs(below), 1.0, HALO) * (0.3 + 0.25 * warm);
        light += GOLD * 0.03 * step(below, 0.0);
    }

    vec2 lens = px / resolution - 0.5;
    float fall = 1.0 - 0.5 * dot(lens, lens);
    return vec4(col * fall + (1.0 - exp(-light * fall * 1.3)), 1.0);
}

// Each pane's edge (specs/depth.md, part 2): smoked glass in a tactile
// bevel. Its outer three pixels bend the room behind it; the bevel is lit
// cream on the side facing the lamp and shaded on the other; a muted cream
// hairline traces it, and the focused pane's is amber running to orange,
// with a warm glow just outside.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 26.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float down = clamp((px.y - w.rect.y) / max(w.rect.w, 1.0), 0.0, 1.0);
    vec3 tint = focus ? mix(GOLD, ORANGE, down) : CREAM * 0.42;
    float facing = dot(n, normalize(lampAt() - w.rect.xy - w.rect.zw * 0.5));
    vec3 behind = d < 6.0 ? worldAt(px - n * 8.0).rgb : vec3(0.0);
    float side = glassSide(d, 3.0);
    float rim = (1.0 - smoothstep(0.35, 1.2, abs(d - 0.5))) * (focus ? 0.95 : 0.6) * (0.9 + 0.2 * w.lift);
    // The bevel a pixel or two in: light on the lamp's side, shade opposite.
    float bevel = 1.0 - smoothstep(0.0, 1.0, abs(d + 1.2));
    float lit = bevel * max(facing, 0.0) * 0.32;
    float shade = bevel * max(-facing, 0.0) * 0.4;
    float glow = focus ? (0.18 * exp(-max(d, 0.0) / 5.0) + 0.08 * exp(-max(d, 0.0) / 14.0)) * step(0.0, d) : 0.0;
    vec3 col = behind * 1.15 * side * 0.85 + tint * rim + CREAM * lit + mix(GOLD, ORANGE, down) * glow;
    float a = clamp(max(max(side * 0.85, rim), max(lit, shade)), 0.0, 1.0);
    return vec4(col, a);
}
