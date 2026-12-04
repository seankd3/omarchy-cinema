// omarchy-cinema contract 16
// Retro 82: dusk in 1982. Deep midnight navy warms to amber along a low
// horizon, where a great slatted sun is setting, its slats rising slowly
// through it. Below lies a wireframe floor, teal in the distance and warming
// to amber gold as it comes near, with the sun's reflection broken across it
// in bands. The windows stand on the floor in the sunset: each pools warm
// light round its foot and casts its shadow toward you; its edge bends the
// dusk through it as a prism, amber and teal apart (specs/depth.md).

const vec3 GOLD = vec3(1.0, 0.86, 0.62);
const vec3 EMBER = vec3(0.97, 0.33, 0.15);
const vec3 TEAL = vec3(0.01, 0.51, 0.57);
const float CELL = 44.0;   // the floor's spacing, in floor units
const float CAMERA = 120.0; // the eye's height over the floor

float horizonAt() {
    return resolution.y * 0.6;
}

// The floor under px, in floor units: x across, z away. It creeps toward you a
// cell every ten seconds (six cells a minute, so the hourly wrap moves it by
// whole cells).
vec2 floorAt(vec2 px, float horizon) {
    float dy = max(px.y - horizon, 0.5);
    float depth = CAMERA * resolution.y / dy;
    return vec2((px.x - resolution.x * 0.5) * depth / resolution.y, depth - cycle(60.0) * 6.0 * CELL);
}

// Lines w wide at every whole number of x, the mean over x - h to x + h: the
// width each drawn pixel stands for (its own, and the frost's coarser one), so
// no line ever beats against the pixels.
float wireArea(float x, float w) {
    return floor(x + 0.5) * w + clamp(fract(x + 0.5) - 0.5, -0.5 * w, 0.5 * w);
}

float wire(float x, float w, float h) {
    h = max(h, 0.05 * w);
    return (wireArea(x + h, w) - wireArea(x - h, w)) / (2.0 * h);
}

// The sun: a disc sitting on the horizon, amber at its crown and ember at its
// foot, its lower half cut by slats that widen as they fall and rise slowly
// through it; `voice` swells it. Its face (rgb) and how much of it covers px
// (a), drawn over the sky as paint is, so it keeps its colour; and the glow
// round it, as light.
vec4 sun(vec2 px, float horizon, float voice_, out vec3 glow) {
    vec2 c = vec2(resolution.x * 0.5, horizon - resolution.y * 0.02);
    float r = resolution.y * (0.15 + 0.01 * voice_);
    float d = length(px - c);
    float h = clamp((px.y - (c.y - r)) / (2.0 * r), 0.0, 1.0);
    float disc = 1.0 - smoothstep(r - 1.2, r + 1.2, d);
    // Slats: in the sun's lower 60 %, gaps that open as they fall.
    float below = (px.y - (c.y - 0.2 * r)) / (1.2 * r);
    float slat = fract(below * 6.0 - cycle(30.0));
    float gap = clamp(below, 0.0, 1.0) * 0.6;
    float edge = 0.04 + 0.5 * spread / r;
    float cut = below > 0.0 ? smoothstep(gap - edge, gap + edge, slat) : 1.0;
    vec3 face = mix(mix(GOLD, accent, 0.55), mix(accent, EMBER, 0.75), smoothstep(0.15, 0.95, h));
    glow = mix(accent, EMBER, 0.4) * exp(-max(d - r, 0.0) / (resolution.y * 0.1)) * 0.16 * (1.0 + 0.6 * voice_);
    return vec4(face, disc * cut * 0.82);
}

// What happened lately, answered at px: the light it gives, and how far it
// ripples the floor (`warp`, px, added to px before the floor is read).
vec3 answers(vec2 px, float horizon, out vec2 warp) {
    vec3 light = vec3(0.0);
    warp = vec2(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.5) break;
        if (kind == CLOSE) {
            // Dusk: a teal ring spreads where the window was and fades.
            float front = closingFront(px, e);
            if (front > 100.0) continue;
            light += mix(TEAL, GOLD, 0.25) * (glowLine(front, 1.2) * 0.5 + 0.06 * exp(-front / 30.0)) * swell(age, 0.1, 1.0);
            continue;
        }
        vec4 rect = impulseRect(k);
        vec2 foot = vec2(clamp(px.x, rect.x, rect.x + rect.z), rect.y + rect.w);
        if (kind == LAND) {
            // The floor ripples out from the window's foot like water, and a
            // warm band rides the ripple.
            vec2 q = (px - foot) * vec2(1.0, 2.6);
            float r = length(q);
            float front = r - age * 700.0;
            if (abs(front) > 160.0 || px.y < horizon) continue;
            float fade = exp(-age * 2.4) * e.w;
            float wave = sin(front / 16.0) * exp(-abs(front) / 60.0) * fade;
            warp += vec2(0.0, 9.0 * wave);
            light += mix(accent, GOLD, 0.3) * exp(-abs(front) / 40.0) * 0.35 * fade;
        } else if (kind == OPEN) {
            // Sunrise: warm light rises round the window as it opens.
            if (age > 0.9) continue;
            float d = rectDistance(px, rect, 0.0);
            if (d < -2.0) continue;
            light += mix(accent, GOLD, 0.4) * (glowLine(openingFront(d, min(age, 0.7)), 1.2) * 0.45 + 0.25 * exp(-d / 40.0)) * swell(age, 0.12, 0.9);
        } else if (kind == FOCUS) {
            float d = rectDistance(px, rect, 0.0);
            if (d < 0.0) continue;
            light += accent * 0.4 * focusWarmth(d, e);
        }
    }
    return light;
}

vec4 backdrop(vec2 px) {
    float horizon = horizonAt();
    float lit = 0.0, shadow = 0.0;
    vec3 trail = vec3(0.0);
    // One pass over the windows: the nearest, the glass this point is behind,
    // the sunset pooled round each window's foot (gone by 450 px), their
    // shadows thrown toward you across the floor, longer as focus lifts them,
    // and a moving window's prism wake: amber and teal ghosts of its edge,
    // apart, where it was 0.04 and 0.08 s ago.
    Seen seen = UNSEEN;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        vec4 r = w.rect;
        float footDist = length(vec2(max(max(r.x - px.x, px.x - r.x - r.z), 0.0), (px.y - (r.y + r.w)) * 1.8));
        lit += exp(-max(w.d, 0.0) / 55.0) * (0.5 + 0.5 * exp(-footDist / 140.0)) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 20.0 + 36.0 * w.lift, 18.0 + 30.0 * w.lift));
        if (length(w.velocity) > 40.0 && w.d > 0.0) {
            float s = wakeStrength(w, 1500.0);
            float amber = glowLine(abs(rectDistance(px, ago(w, 0.04), w.rounding)), 1.1);
            float teal = glowLine(abs(rectDistance(px, ago(w, 0.08), w.rounding)), 1.1);
            trail += (accent * amber * 0.6 + TEAL * 1.4 * teal * 0.6) * s;
        }
    }
    lit = min(lit, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);

    vec2 warp;
    vec3 answered = answers(px, horizon, warp);

    // The floor under every point (even the sky), so the width a drawn pixel
    // stands for on it is taken where every pixel of a quad takes it.
    vec2 world = floorAt(px + warp, horizon);
    vec2 foot = fwidth(world) * 0.5 + spread * fwidth(world) / max(fwidth(px.x), 1e-3) * 0.5;

    vec3 light = vec3(0.0);
    vec4 disc = vec4(0.0);
    float below = px.y - horizon;
    if (below > 0.0) {
        // Lines 1.1 px wide where they come nearest; teal far off, warming to
        // amber gold as they come toward you; the two ways cross where chance
        // has them meet when drawn coarse.
        float width = 0.03;
        float across = wire(world.x / CELL, width, foot.x / CELL);
        float along = wire(world.y / CELL, width * 1.4, foot.y / CELL);
        float grid = max(across, along) + min(across, along) * (1.0 - max(across, along)) * step(1e-4, spread);
        float near = smoothstep(0.0, resolution.y * 0.4, below);
        vec3 ink = mix(TEAL * 1.3, mix(accent, EMBER, 0.2), near);
        float fade = 0.3 + 0.45 * near;
        float shade = 1.0 - 0.75 * shadow;
        light += ink * grid * fade * (0.55 + 0.9 * lit) * shade;

        // The sun's reflection across the floor: a column below it broken into
        // bands that shimmer slowly.
        float column = exp(-pow((px.x - resolution.x * 0.5) / (resolution.y * (0.06 + 0.1 * near)), 2.0));
        float bands = smoothstep(0.35, 0.75, noise(vec2(px.x * 0.01, world.y / CELL * 1.7) + orbit(20.0, 1.5)));
        light += mix(accent, EMBER, 0.3) * column * bands * exp(-below / (resolution.y * 0.18)) * 0.2 * (1.0 + 0.8 * voice) * shade;
        // Warm haze over the floor near the horizon.
        light += mix(accent, EMBER, 0.4) * 0.12 * exp(-below / 40.0);
    } else {
        // The sky: midnight navy warming to amber at the horizon, a faint
        // teal band above it, and the sun.
        float above = -below;
        light += mix(EMBER, accent, 0.5) * 0.22 * exp(-above / (resolution.y * 0.09));
        light += TEAL * 0.05 * exp(-abs(above - resolution.y * 0.2) / (resolution.y * 0.12));
        vec3 glow;
        disc = sun(px, horizon, voice, glow);
        light += glow;
    }
    // The horizon itself: a fine line of gold.
    light += GOLD * glowLine(abs(below), 0.9) * 0.45;

    // Sunset pooled round the windows, in the seams.
    light += mix(accent, EMBER, 0.2) * lit * (1.0 - inside) * 0.09;

    // The focus: a warm haze round the focused window, as present as it.
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, 0.0);
        float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.6) : 0.0;
        light += accent * exp(-max(fd, 0.0) / 30.0) * step(0.0, fd) * (0.16 + 0.4 * flare) * focusAlpha;
    }

    light += trail * (1.0 - inside);
    light += answered * mix(1.0, 0.6, inside);

    // The glass catches the sunset low on it and the sky high on it.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        vec4 r = o.rect;
        float low = exp(-(r.y + r.w - px.y) / 120.0);
        light += (mix(accent, EMBER, 0.3) * 0.06 * low + GOLD * 0.03 * glassStreak(px, r)) * o.alpha;
    }

    // The bar rests on a fine amber line, with a teal one under it.
    float underBar;
    if (atBar(px, underBar)) {
        light += accent * glowLine(abs(underBar), 1.0) * 0.4;
        light += TEAL * glowLine(abs(underBar - 3.0), 0.8) * 0.3;
        light += accent * 0.04 * step(underBar, 0.0);
    }

    vec2 lens = px / resolution - 0.5;
    light *= 1.0 - 0.5 * dot(lens, lens);
    vec3 col = background * (1.0 - 0.4 * shadow) + (1.0 - exp(-light * 1.3));
    return vec4(mix(col, disc.rgb, disc.a * (1.0 - 0.5 * dot(lens, lens))), 1.0);
}

// Each window's edge (specs/depth.md, part 2): a slab of 80s smoked acrylic.
// Its outer pixels bend the dusk behind it as a prism, amber pulled further
// than teal; its rim is a crisp hairline, teal at rest and amber gold on the
// focused window, with a small 45 degree cut across each corner, as on the
// hardware of the day.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 20.0) return vec4(0.0);
    vec4 r = w.rect;
    vec2 n = edgeNormal(px, r, w.rounding);
    bool focus = w.i == focusedIndex;
    float side = glassSide(d, 6.0);
    vec3 behind = vec3(0.0);
    if (d < 8.0) {
        behind.r = worldAt(px - n * 11.0).r;
        behind.g = worldAt(px - n * 8.0).g;
        behind.b = worldAt(px - n * 5.0).b;
    }
    float rim = 1.0 - smoothstep(0.6, 1.6, abs(d - 0.5));
    vec3 tint = focus ? mix(accent, GOLD, 0.25) * (0.9 + 0.3 * w.lift) : mix(TEAL, vec3(0.55, 0.75, 0.72), 0.35);
    // The corner cuts: short diagonals 6 px out across each corner.
    vec2 q = abs(px - r.xy - r.zw * 0.5) - r.zw * 0.5;
    float cut = abs(q.x + q.y - 9.0) * 0.7071;
    float corner = (1.0 - smoothstep(0.5, 1.5, cut)) * step(-1.0, q.x) * step(-1.0, q.y) * step(q.x, 10.0) * step(q.y, 10.0);
    float token = corner * (focus ? 1.0 : 0.55);
    vec3 col = behind * 1.2 * side * 0.85 + tint * rim + mix(tint, GOLD, 0.3) * token;
    float a = clamp(max(max(side * 0.85, rim), token), 0.0, 1.0);
    return vec4(col, a);
}
