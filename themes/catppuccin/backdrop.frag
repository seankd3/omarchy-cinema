// omarchy-cinema contract 17
// Catppuccin: the wallpaper Omarchy shows, its cozy artwork kept clear and
// brought to life behind the glass. It breathes slowly and leans away from
// the focused window, recessed behind the windows, while a soft lavender and
// mauve sheen drifts and breathes across it, warmer as you speak. Every
// window is a pane of soft frosted glass resting on a plush shadow; the
// focused one sits in a warm pink and mauve halo. Behind the glass the
// wallpaper settles darker and still, so text reads easily (specs/depth.md).

const vec3 LAVENDER = vec3(0.706, 0.745, 0.996); // #b4befe
const vec3 MAUVE = vec3(0.796, 0.651, 0.969);    // #cba6f7
const vec3 PINK = vec3(0.961, 0.761, 0.906);     // #f5c2e7
const vec3 PEACH = vec3(0.980, 0.702, 0.529);    // #fab387
const vec3 ROSEWATER = vec3(0.961, 0.878, 0.863); // #f5e0dc

// Where the wallpaper is read for px: zoomed 3% so it can move, breathing
// 1% every 20 s, leaning away from the focused window by 1.2% of its
// distance from the middle.
vec2 recessed(vec2 px) {
    vec2 c = resolution * 0.5;
    float zoom = 1.03 + 0.01 * sin(cycle(20.0) * TAU);
    vec2 lean = (c - focused.xy - focused.zw * 0.5) * 0.012 * focusAlpha;
    return c + (px - c) / zoom + lean;
}

// The halo's colour `down` the way down a window: mauve, pink, a touch of
// peach at its foot.
vec3 warmth(float down) {
    return mix(mix(MAUVE, PINK, smoothstep(0.0, 0.7, down)), PEACH, smoothstep(0.75, 1.0, down) * 0.4);
}

// The sheen: two broad soft clouds of light, lavender and mauve, circling
// the screen once a minute and once every two, each breathing.
vec3 sheen(vec2 px) {
    float r = resolution.x * 0.38;
    vec2 a = resolution * vec2(0.35, 0.4) + orbit(60.0, resolution.x * 0.12);
    vec2 b = resolution * vec2(0.68, 0.62) + orbit(120.0, resolution.x * 0.14).yx;
    float da = length(px - a) / r, db = length(px - b) / r;
    return LAVENDER * exp(-da * da) * (0.6 + 0.4 * sin(cycle(12.0) * TAU))
         + MAUVE * exp(-db * db) * (0.6 + 0.4 * sin(cycle(15.0) * TAU + 2.0));
}

// What happened lately, answered at px.
vec3 answers(vec2 px) {
    vec3 light = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.4) break;
        if (kind == CLOSE) {
            // A soft lavender ring drifts out where the window was.
            light += LAVENDER * glowLine(closingFront(px, e), 2.0, vec2(0.3, 6.0)) * 0.4 * swell(age, 0.1, 1.2);
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0) continue;
        if (kind == LAND) {
            // A pink bloom swells round where it came to rest.
            light += PINK * exp(-d / 40.0) * 0.35 * swell(age, 0.12, 1.2) * e.w;
        } else if (kind == OPEN) {
            light += MAUVE * glowLine(openingFront(d, min(age, 0.7)), 2.0) * 0.55 * swell(age, 0.1, 0.7);
        } else if (kind == FOCUS) {
            light += PINK * 0.45 * focusWarmth(d, e);
        }
    }
    return light;
}

vec4 backdrop(vec2 px) {
    // One pass over the windows: the glass px is behind, the plush shadows
    // they rest on, and a moving window's soft pastel trail.
    Seen seen = UNSEEN;
    float shadow = 0.0, focusRounding = 0.0;
    vec3 light = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 16.0 + 22.0 * w.lift, 36.0 + 30.0 * w.lift));
        if (w.i == focusedIndex) focusRounding = w.rounding;
        float speed = length(w.velocity);
        if (speed > 40.0 && w.d > 0.0) {
            float s = wakeStrength(w, 1400.0);
            vec2 c = w.rect.xy + w.rect.zw * 0.5;
            vec2 ab = -w.velocity * 0.25;
            float t = clamp(dot(px - c, ab) / max(dot(ab, ab), 1e-3), 0.0, 1.0);
            float dd = max(rectDistance(px - ab * t, w.rect, w.rounding), 0.0);
            light += mix(PINK, LAVENDER, t) * exp(-dd / 16.0) * (1.0 - t) * 0.3 * s;
        }
    }
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);

    vec3 col = wallpaperAt(recessed(px));
    vec2 v = px / resolution - 0.5;
    col *= (1.0 - 0.5 * shadow) * mix(1.0, 0.82, inside) * (1.0 - 0.3 * dot(v, v));

    light += sheen(px) * (0.1 + 0.1 * voice) * (1.0 - 0.6 * inside);
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, focusRounding);
        float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.6) : 0.0;
        float down = clamp((px.y - focused.y) / max(focused.w, 1.0), 0.0, 1.0);
        light += warmth(down) * exp(-max(fd, 0.0) / 30.0) * step(0.0, fd) * (0.2 + 0.4 * flare + 0.12 * voice) * focusAlpha;
    }
    light += answers(px) * mix(1.0, 0.6, inside);

    // The glass catches a soft rosewater streak.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        light += ROSEWATER * 0.04 * glassStreak(px, o.rect) * o.alpha;
    }

    return vec4(col + (1.0 - col) * (1.0 - exp(-light)), 1.0);
}

// Each window's edge (specs/depth.md, part 2): a soft, thick frosted bevel
// that bends the wallpaper through it, lit along the top, and on the focused
// one a mauve-to-pink rim with its halo.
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
