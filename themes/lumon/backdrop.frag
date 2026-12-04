// omarchy-cinema contract 17
// Lumon: Macrodata Refinement on the severed floor. The screen is the deep
// blue-green glass of a corporate CRT, its phosphor rows faint, its corners
// falling off as a tube's do, under the steady hum of the ceiling's
// fluorescent panels. Over it lies the refinement field: a quiet lattice of
// ice-blue points, each bobbing on its own, and here and there a cluster that
// shivers (the scary ones). Near the focused window the points swell as under
// the refiner's lens; a moving window stirs them; speech ripples them out from
// the focus. Windows stand in the panels' light and cast their shadow straight
// down (specs/depth.md).

const vec3 ICE = vec3(0.80, 0.94, 1.0);
const float PITCH = 30.0; // the refinement field's spacing, in px
const float ROW = 3.0;    // the phosphor rows' spacing, in px

// The phosphor rows at y: a soft cosine, its swing taken as the mean over the
// width each pixel stands for (contract.glsl's spread), so the frost's coarse
// world draws them as their even glow and never beats against its pixels.
float rows(float y) {
    float a = 3.14159265 * spread / ROW + 1e-4;
    return 0.5 + 0.5 * cos(y / ROW * TAU) * max(sin(a) / a, 0.0);
}

// How much the field's point nearest px covers it. Each point bobs on its own
// phase every six seconds; `shiver` (0 to 1) makes it tremble faster, as the
// scary numbers do; `swell` scales it. Drawn coarse, it gives way to the mean
// light its cell holds.
float refinement(vec2 px, float shiver, float swell) {
    vec2 cell = floor(px / PITCH);
    float seed = hash(cell + 7.0);
    float phase = seed * TAU;
    vec2 bob = vec2(0.0, sin(cycle(6.0) * TAU + phase)) * (0.8 + 2.2 * shiver);
    bob += vec2(sin(cycle(1.0) * TAU * 3.0 + phase * 3.0), cos(cycle(1.0) * TAU * 2.0 + phase)) * 1.6 * shiver;
    vec2 at = (cell + 0.5) * PITCH + bob;
    float r = (1.1 + 0.6 * seed) * swell;
    float soft = 0.6 + 0.5 * spread;
    float point = 1.0 - smoothstep(r - soft, r + soft, length(px - at));
    float mean = 3.14159265 * r * r / (PITCH * PITCH);
    return mix(point, mean, smoothstep(1.0, 4.0, spread));
}

// The terminal answering what happened lately, at px: the light it draws, and
// how much it stirs the field (`stir`). Brief and soft; voice gets its own
// answer below.
vec3 answers(vec2 px, out float stir) {
    vec3 light = vec3(0.0);
    stir = 0.0;
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.4) break;
        if (kind == CLOSE) {
            // Binned: one ring carries the points out where the window was.
            float front = closingFront(px, e);
            if (front > 90.0) continue;
            float fade = swell(age, 0.08, 1.1);
            light += ICE * glowLine(front, 1.0) * 0.35 * fade;
            stir += exp(-front / 24.0) * fade;
            continue;
        }
        vec4 rect = impulseRect(k);
        float d = rectDistance(px, rect, 0.0);
        if (kind == LAND) {
            // The tube refreshes where the window settles: one bright row
            // sweeps down over it and a little past, and the points round it
            // tremble once.
            if (age > 0.9) continue;
            float y = rect.y - 30.0 + age / 0.9 * (rect.w + 60.0);
            float across = max(rect.x - px.x, px.x - rect.x - rect.z);
            float band = exp(-abs(px.y - y) / 5.0) * (1.0 - smoothstep(0.0, 140.0, across));
            light += ICE * band * 0.7 * e.w * (1.0 - age / 0.9);
            stir += exp(-max(d, 0.0) / 60.0) * exp(-age * 4.0) * e.w;
        } else if (kind == OPEN) {
            // Assigned: a fine line settles onto the window's edge.
            if (age > 0.7 || d < -2.0) continue;
            light += ICE * glowLine(openingFront(d, age), 1.0) * 0.4 * swell(age, 0.1, 0.7);
        } else if (kind == FOCUS) {
            // The window's edge cools to ice.
            if (d < 0.0) continue;
            light += ICE * 0.35 * focusWarmth(d, e);
        }
    }
    return light;
}

vec4 backdrop(vec2 px) {
    // One pass over the windows: the nearest, the one this point is behind,
    // the light pooled in the seams, each window's shadow straight down from
    // the ceiling panels (deeper and softer as focus lifts it), how near any
    // moving window is (to stir the field) and the focused window's rounding.
    // A moving window leaves its phosphor behind it: three fading ghosts of
    // its pane where it was in the last 0.1 s, outside where it is now.
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0, moving = 0.0, focusRounding = 0.0, ghost = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 60.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 8.0 + 16.0 * w.lift, 12.0 + 22.0 * w.lift));
        if (length(w.velocity) > 40.0 && w.d > 0.0) {
            float strength = wakeStrength(w, 1400.0);
            moving += strength * exp(-w.d / 70.0);
            for (int k = 1; k <= 3; k++) {
                float g = rectDistance(px, ago(w, 0.033 * float(k)), w.rounding);
                ghost += (1.0 - smoothstep(-2.0, 3.0, g)) * exp(-float(k) * 0.7) * strength;
            }
        }
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    float stir;
    vec3 answered = answers(px, stir);

    // The refiner's lens: the field swells near the focused window, more as
    // you speak, and speech runs out from the focus in slow rings.
    float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
    float lens = exp(-max(fd, 0.0) / (70.0 + 50.0 * voice)) * focusAlpha;
    float ripple = voice * (0.5 + 0.5 * sin(max(fd, 0.0) / 36.0 - cycle(2.0) * TAU * 3.0)) * exp(-max(fd, 0.0) / 240.0);

    // The scary clusters drift slowly over the field.
    vec2 cell = floor(px / PITCH);
    float scary = smoothstep(0.72, 0.82, noise(cell * 0.16 + orbit(120.0, 3.0)));
    float shiver = clamp(scary * 0.6 + moving + stir, 0.0, 1.0);
    float points = refinement(px, shiver, 1.0 + 1.1 * lens + 0.6 * ripple + 0.5 * stir);

    // The ceiling's panels light the screen from above, humming a little.
    float hum = 1.0 + 0.04 * sin(cycle(12.0) * TAU);
    vec3 light = ICE * 0.045 * exp(-px.y / (resolution.y * 0.55)) * hum;
    light += accent * points * (0.16 + 0.22 * near + 0.35 * lens + 0.3 * scary + 0.4 * shiver + 0.35 * ripple) * (1.0 - 0.7 * shadow);
    light += accent * 0.035 * rows(px.y);

    // The focus blooms ice-blue round its window, swelling as it takes the
    // focus, and the seams keep a little of the panels' light.
    if (fd > -1.0) {
        float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.6) : 0.0;
        light += mix(accent, ICE, 0.4) * exp(-max(fd, 0.0) / 26.0) * (0.28 + 0.5 * flare + 0.12 * voice) * focusAlpha * step(0.0, fd);
    }
    light += accent * near * (1.0 - inside) * 0.05;
    light += mix(accent, ICE, 0.5) * min(ghost, 1.0) * 0.16 * (1.0 - inside);
    light += answered * mix(1.0, 0.6, inside);

    // The glass catches the panels: a cool band along each window's upper
    // glass and a faint streak across it. Only the glass shows it.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        float top = exp(-(px.y - o.rect.y) / 70.0);
        light += ICE * (0.03 * glassStreak(px, o.rect) + 0.05 * top) * o.alpha;
    }

    // The bar rests on a fine line of the tube's light.
    float below;
    if (atBar(px, below)) {
        light += ICE * (glowLine(abs(below), 1.0) * 0.3 + 0.03 * step(below, 0.0));
    }

    // The tube: its face falls off toward a rounded edge, so the eye rests on
    // the windows.
    float tube = rectDistance(px, vec4(vec2(0.0), resolution), 160.0);
    float face = 1.0 - 0.5 * smoothstep(-resolution.y * 0.45, 0.0, tube);
    vec3 col = background * (1.0 - 0.45 * shadow) * mix(1.0, face, 0.8);
    return vec4(col + (1.0 - exp(-light * 1.25)) * face, 1.0);
}

// Each window's edge (specs/depth.md, part 2): the bevel of a mid-century
// terminal. The panels light it from above, so its upper rim is a pale line
// and its lower one sinks into shade; the world bends through the outer few
// pixels of the glass. The focused window's rim turns ice-blue and blooms.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 24.0) return vec4(0.0);
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    bool focus = w.i == focusedIndex;
    float up = 0.5 - 0.5 * n.y;
    vec3 behind = d < 8.0 ? worldAt(px - n * 7.0).rgb : background;
    float side = glassSide(d, 5.0);
    float rim = 1.0 - smoothstep(0.6, 1.6, abs(d - 0.5));
    vec3 bevel = mix(vec3(0.17, 0.27, 0.33), vec3(0.62, 0.74, 0.82), up);
    vec3 tint = focus ? mix(accent, ICE, 0.35 + 0.3 * up) * (0.85 + 0.3 * w.lift) : bevel;
    float bloom = focus ? exp(-max(d, 0.0) / 9.0) * step(0.0, d) * (0.35 + 0.25 * w.lift) : 0.0;
    vec3 col = behind * 1.1 * side * 0.85 + tint * rim + accent * bloom;
    float a = clamp(max(max(side * 0.85, rim), bloom), 0.0, 1.0);
    return vec4(col, a);
}
