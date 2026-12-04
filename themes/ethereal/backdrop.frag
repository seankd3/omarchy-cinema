// omarchy-cinema contract 17
// Ethereal: cosmic twilight. A veil of nebula drifts slowly through deep
// indigo, periwinkle where it is thick and peach starlight in its brightest
// wisps, with a few soft stars breathing behind it. The windows are luminous
// frosted glass: the veil gathers round them as light, the focused one wears
// a soft aura from periwinkle to peach, and a moving window stirs the veil
// behind it into a wake of stardust (specs/depth.md).

const vec3 PERI = vec3(0.49, 0.51, 0.85);
const vec3 PEACH = vec3(1.0, 0.81, 0.68);
const vec3 ORCHID = vec3(0.78, 0.62, 0.76);
const vec3 VIOLET = vec3(0.30, 0.26, 0.78);

// Noise in octaves, each turned a little against the last, so the veil has
// no grain along the screen's axes.
float fbm(vec2 p, int octaves) {
    float sum = 0.0, amp = 0.5;
    mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < octaves; i++) {
        sum += amp * noise(p);
        p = turn * p * 2.03 + 11.7;
        amp *= 0.5;
    }
    return sum;
}

// The veil at px, displaced by `stir` px: how thick it is (x) and how bright
// its wisps are (y). It drifts on two slow circles, two and five minutes
// round, so it never seams at the hour.
vec2 veil(vec2 px, vec2 stir) {
    vec2 p = (px + stir) / 520.0;
    vec2 warp = vec2(fbm(p + orbit(300.0, 0.6), 3), fbm(p + vec2(5.2, 1.3) + orbit(120.0, 0.35), 3));
    float thick = fbm(p * 1.3 + warp * 1.6 + orbit(300.0, 0.25), 4);
    float wisps = fbm(p * 2.4 - warp * 1.1 + orbit(120.0, 0.2), 3);
    return vec2(smoothstep(0.35, 0.8, thick), smoothstep(0.55, 0.85, wisps) * smoothstep(0.45, 0.7, thick));
}

// A soft star in the cell of px (one cell in nine holds one), breathing on
// its own phase; drawn coarse, it spreads into its own soft glow.
float star(vec2 px, float size) {
    vec2 cell = floor(px / size);
    float seed = hash(cell + 19.1);
    if (seed < 0.89) return 0.0;
    vec2 at = (cell + 0.2 + 0.6 * vec2(hash(cell + 2.7), hash(cell + 8.3))) * size;
    float breathe = 0.6 + 0.4 * sin(cycle(10.0) * TAU + seed * 60.0);
    float r = 1.1 + spread;
    return exp(-length(px - at) / r) * breathe * (0.4 + 0.6 * fract(seed * 31.0)) / (1.0 + 0.5 * spread);
}

// What happened lately, answered at px: the light it gives, and how it stirs
// the veil (`stir`, px).
vec3 answers(vec2 px, out vec2 stir) {
    vec3 light = vec3(0.0);
    stir = vec2(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.8) break;
        if (kind == CLOSE) {
            // Stardust: the window's light scatters outward as a ring of
            // sparks, peach, and fades.
            float front = closingFront(px, e);
            if (front > 140.0) continue;
            float fade = swell(age, 0.1, 1.4);
            float sparks = step(0.82, hash(floor(px / 5.0) + floor(age * 12.0)));
            light += PEACH * exp(-front / 14.0) * (0.12 + 0.8 * sparks) * fade;
            light += ORCHID * exp(-front / 50.0) * 0.06 * fade;
            continue;
        }
        vec4 rect = impulseRect(k);
        float d = rectDistance(px, rect, 14.0);
        if (kind == LAND) {
            // The veil ripples softly out from where the window settles.
            if (d < 0.0) continue;
            float front = d - age * 360.0;
            if (abs(front) > 200.0) continue;
            float fade = exp(-age * 2.0) * e.w;
            vec2 out_ = normalize(px - (rect.xy + rect.zw * 0.5));
            stir += out_ * 30.0 * sin(front / 30.0) * exp(-abs(front) / 80.0) * fade;
            light += mix(PERI, PEACH, 0.4) * exp(-abs(front) / 50.0) * 0.12 * fade;
        } else if (kind == OPEN) {
            // A bubble of light settles onto the window as it opens.
            if (age > 1.0 || d < -2.0) continue;
            float f = swell(age, 0.15, 1.0);
            light += mix(PERI, PEACH, 0.5) * (glowLine(openingFront(d, min(age, 0.7)), 2.0, vec2(0.4, 6.0)) * 0.3 + 0.2 * exp(-d / 60.0)) * f;
        } else if (kind == FOCUS) {
            if (d < 0.0) continue;
            light += PEACH * 0.3 * focusWarmth(d, e);
        }
    }
    return light;
}

vec4 backdrop(vec2 px) {
    // One pass over the windows: the nearest, the glass this point is behind,
    // how near any is (the veil gathers within about 70 px), their soft
    // shadows, and how a moving window stirs the veil behind it (along its
    // motion, within about 180 px), with a wake of stardust.
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0, dust = 0.0, focusRounding = 0.0;
    vec2 stir = vec2(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 70.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 18.0 + 26.0 * w.lift, 30.0 + 30.0 * w.lift));
        if (w.i == focusedIndex) focusRounding = w.rounding;
        float speed = length(w.velocity);
        if (speed > 40.0 && w.d > 0.0) {
            float s = wakeStrength(w, 1500.0);
            float behind = rectDistance(px, ago(w, 0.12), w.rounding);
            float wake = exp(-max(behind, 0.0) / 60.0) * exp(-w.d / 120.0) * s;
            stir -= w.velocity * 0.06 * wake;
            dust += wake * step(0.93, hash(floor(px / 4.0) + floor(cycle(1.0) * 20.0)));
        }
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    vec2 answered_stir;
    vec3 answered = answers(px, answered_stir);

    // The veil, gathering round the windows, and breathing with your voice.
    vec2 v = veil(px, stir + answered_stir);
    float glow = 1.0 + 0.6 * near + 0.5 * voice;
    vec2 uv = px / resolution;
    vec3 tint = mix(VIOLET, mix(PERI, ORCHID, smoothstep(0.3, 0.9, uv.x * 0.7 + uv.y * 0.3)), v.x);
    vec3 light = tint * v.x * 0.24 * glow;
    light += PEACH * v.y * v.y * 0.3 * glow;
    light += PERI * 0.04 * exp(-length((uv - vec2(0.3, 0.75)) * vec2(1.0, 1.4)) / 0.4);
    light += vec3(0.86, 0.88, 1.0) * (star(px, 70.0) + 0.6 * star(px + 31.0, 110.0)) * (1.0 - 0.6 * v.x);
    light *= 1.0 - 0.5 * shadow;

    // The aura round the focused window, periwinkle low and peach high,
    // swelling as it takes the focus and shimmering a little as you speak.
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, focusRounding);
        if (fd > -1.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.6) : 0.0;
            float high = clamp((focused.y + focused.w - px.y) / max(focused.w, 1.0), 0.0, 1.0);
            vec3 aura = mix(PERI, PEACH, 0.25 + 0.5 * high);
            float shimmer = 1.0 + 0.25 * voice * sin(fd / 14.0 - cycle(2.0) * TAU);
            light += aura * exp(-max(fd, 0.0) / 60.0) * step(0.0, fd) * (0.2 + 0.35 * flare + 0.12 * voice) * shimmer * focusAlpha;
        }
    }

    light += PEACH * min(dust, 1.0) * 0.5 * (1.0 - inside);
    light += mix(PERI, PEACH, 0.3) * near * (1.0 - inside) * 0.05;
    light += answered * mix(1.0, 0.6, inside);

    // The glass is luminous: soft light gathers in its upper part, and a
    // streak crosses it.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        vec4 r = o.rect;
        float top = exp(-(px.y - r.y) / 160.0);
        light += (mix(PERI, PEACH, 0.6) * 0.05 * top + vec3(0.03) * glassStreak(px, r)) * o.alpha;
    }

    // The bar rests on a soft periwinkle line.
    float below;
    if (atBar(px, below)) {
        light += PERI * (glowLine(abs(below), 1.2, vec2(0.4, 6.0)) * 0.3 + 0.04 * step(below, 0.0));
    }

    vec2 lens = uv - 0.5;
    light *= 1.0 - 0.45 * dot(lens, lens);
    return vec4(background * (1.0 - 0.4 * shadow) + (1.0 - exp(-light * 1.3)), 1.0);
}

// Each window's edge (specs/depth.md, part 2): luminous frosted glass, softly
// rounded. The veil bends bright through its outer pixels; a soft rim of
// light runs round it, brighter at its top where the light falls; on the
// focused window the rim runs from periwinkle at its foot to peach at its
// crown.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 24.0) return vec4(0.0);
    vec4 r = w.rect;
    vec2 n = edgeNormal(px, r, w.rounding);
    bool focus = w.i == focusedIndex;
    float side = glassSide(d, 8.0);
    vec3 behind = d < 10.0 ? worldAt(px - n * 10.0).rgb : background;
    float rim = 1.0 - smoothstep(0.5, 1.8, abs(d - 0.5));
    float high = clamp((r.y + r.w - px.y) / max(r.w, 1.0), 0.0, 1.0);
    float top = 0.75 + 0.25 * clamp(-n.y, 0.0, 1.0);
    vec3 tint = focus ? mix(PERI, PEACH, high) * (0.9 + 0.2 * w.lift) : mix(vec3(0.24, 0.27, 0.46), vec3(0.42, 0.44, 0.66), high);
    float halo = focus ? exp(-max(d, 0.0) / 10.0) * step(0.0, d) * 0.25 * (0.8 + 0.4 * w.lift) : 0.0;
    vec3 col = behind * 1.3 * side * 0.85 + tint * rim * top + mix(PERI, PEACH, high) * halo;
    float a = clamp(max(max(side * 0.85, rim * top), halo), 0.0, 1.0);
    return vec4(col, a);
}
