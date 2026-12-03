// omarchy-cinema contract 16
// Wii: the Nintendo Wii System Menu's living material. Neutral brushed Wii
// silver-gray and porcelain white with anti-aliased horizontal micro-scanlines,
// calm curved glass light ribbons and soft bokeh motes drifting across the
// studio surface. No fake chrome or empty tiles: every open window is itself
// a live Wii Channel floating in a glossy acrylic bezel, brushed silver at
// rest and ringed in glowing Wii cyan when focused.
//
// The theme is light and neutral gray, so the backdrop paints in ceramic
// tones and reserves Wii cyan for the focused window's hover aura, the
// disc-slot ambient glow while dictating, and brief answers to window motion.
// Under the windows the world lifts cleanly to the background shade so dark
// text always reads sharply.

const vec3 PORCELAIN = vec3(0.955, 0.960, 0.968);
const vec3 CANVAS = vec3(0.872, 0.880, 0.894);
const vec3 MID_GRAY = vec3(0.818, 0.828, 0.844);
const vec3 STRIPE = vec3(0.824, 0.834, 0.850);
const vec3 SILVER = vec3(0.695, 0.715, 0.742);
const vec3 BEVEL_RIM = vec3(0.615, 0.636, 0.666);
const vec3 SHADOW = vec3(0.465, 0.490, 0.530);
const vec3 WII_CYAN = vec3(0.145, 0.715, 0.925);
const vec3 WII_GLOW = vec3(0.420, 0.865, 0.985);
const vec3 BAR_GRAY = vec3(0.842, 0.851, 0.866);

// A thin painted stroke `d` px away, `w` wide: 1 on the line.
float stroke(float d, float w) {
    return 1.0 - smoothstep(w * 0.4, w * 1.4, d);
}

// The Wii Menu studio surface: luminous porcelain dome overhead fading into
// authentic neutral Wii silver-gray, with anti-aliased horizontal scanlines
// that catch passing light ripples like brushed ceramic.
vec3 studioSurface(vec2 px, float leanX, float ripple) {
    vec2 uv = px / resolution;
    vec2 domeAt = vec2(0.5 - leanX * 0.04, 0.14);
    vec2 dp = (uv - domeAt) * vec2(1.05, 1.35);
    float dome = exp(-dot(dp, dp) * 1.55);
    vec3 col = mix(MID_GRAY, CANVAS, smoothstep(1.0, 0.25, uv.y));
    col = mix(col, PORCELAIN, 0.62 * dome + 0.18 * (1.0 - uv.y));

    // Gentle edge vignette in cool Wii gray so bright windows float forward.
    float vig = dot(uv - 0.5, uv - 0.5);
    col = mix(col, MID_GRAY, clamp(vig * 0.55, 0.0, 0.36));

    // Soft living Wii / Frutiger Aero curved glass light ribbons sweeping
    // slowly across the silver studio plane (pure light, zero fake chrome).
    float wave1 = sin(uv.x * 3.8 + cycle(30.0) * TAU + leanX * 0.6) * 0.08 + 0.34;
    float wave2 = cos(uv.x * 2.9 - cycle(60.0) * TAU + leanX * 0.4) * 0.09 + 0.68;
    float ribbon1 = exp(-pow((uv.y - wave1) * 6.5, 2.0));
    float ribbon2 = exp(-pow((uv.y - wave2) * 5.2, 2.0));
    col = mix(col, vec3(1.0), ribbon1 * 0.24 + ribbon2 * 0.16);

    // Calm drifting porcelain bokeh motes rising softly on seamless cycles.
    float motes = 0.0;
    for (int k = 0; k < 6; k++) {
        float fk = float(k);
        float rx = fract(0.11 + fk * 0.173) * resolution.x + sin(cycle(30.0) * TAU + fk * 1.7) * 56.0 - leanX * 24.0;
        float ry = fract(0.96 - cycle(60.0) * (1.0 + mod(fk, 2.0)) + fk * 0.19) * resolution.y;
        float r = 28.0 + 22.0 * fract(fk * 0.37);
        float d = length(px - vec2(rx, ry));
        motes += exp(-(d * d) / (r * r)) * 0.16;
    }
    col = mix(col, vec3(1.0), clamp(motes, 0.0, 0.30));

    // Signature Wii horizontal scanlines, 4 px pitch, attenuated smoothly as
    // frost coarsens (`spread`) so they never moire behind glass.
    float fade = 1.0 - smoothstep(0.8, 3.0, spread);
    if (fade > 0.0) {
        float band = 0.5 - 0.5 * cos(px.y * TAU / 4.0);
        float line = smoothstep(0.32, 0.72, band);
        col = mix(col, STRIPE, 0.48 * line * fade);
        if (ripple > 0.01) {
            col = mix(col, vec3(1.0), (1.0 - line) * min(ripple, 1.0) * 0.32 * fade);
        }
    }

    // Subtle ambient Wii disc-slot cyan light spill along the foot of the
    // screen while dictating (`voice`), pure hardware light with no fake bar.
    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        float span = exp(-pow((uv.x - 0.5) * 2.4, 2.0));
        float spill = exp(-fromFoot / (36.0 + 64.0 * voice)) * span * voice;
        col = mix(col, WII_GLOW, clamp(spill * 0.65, 0.0, 0.65));
        col = mix(col, WII_CYAN, exp(-fromFoot / 6.0) * span * voice * 0.75);
    }

    return col;
}

// The studio surface answering desktop impulses briefly and softly at px:
// x = bright porcelain/white lift, y = Wii cyan ink, z = scanline catch.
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
            if (front > 120.0) continue;
            float g = swell(age, 0.08, 0.85);
            a.x += exp(-front / 26.0) * 0.38 * g;
            a.y += stroke(front, 1.8) * 0.55 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 360.0) continue;
        if (kind == OPEN) {
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.12, 0.7);
            a.y += (stroke(on, 2.0) * 0.72 + 0.24 * exp(-on / 14.0)) * g;
            a.x += exp(-on / 18.0) * 0.44 * g;
        } else if (kind == LAND) {
            float front = d - age * 420.0;
            float g = (1.0 - smoothstep(0.0, 1.2, age)) * exp(-age * 1.6) * e.w;
            a.x += (exp(-abs(front) / 22.0) * 0.85 + exp(-abs(front) / 72.0) * 0.28) * g;
            a.y += (stroke(abs(front - 14.0), 2.4) * 0.75 + 0.30 * exp(-abs(front - 14.0) / 20.0)) * g;
            a.z += exp(-abs(front) / 56.0) * 1.5 * g;
        } else if (kind == FOCUS) {
            a.y += 0.55 * focusWarmth(d, e);
            a.x += 0.22 * focusWarmth(d, e);
        }
    }
    return a;
}

// A moving window's wake: crisp porcelain-white motion ribbons from its
// corners with a pale Wii cyan fringe and soft trailing ghost silhouettes.
void wake(vec2 px, Window w, inout float trail, inout float cyanTrail) {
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
        float width = 2.0 + 14.0 * t;
        trail += exp(-dist / width) * (1.0 - t) * 0.95 * k;
        cyanTrail += exp(-dist / (width * 2.2)) * (1.0 - t) * 0.55 * k;
    }
    for (int g = 1; g <= 3; g++) {
        float d = rectDistance(px, ago(w, 0.05 * float(g)), w.rounding);
        float outline = stroke(abs(d - 4.0), 1.4) * (1.0 - 0.28 * float(g)) * k;
        cyanTrail += outline * 0.45;
    }
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float near = 0.0, lifted = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        near += exp(-d / 75.0);
        if (w.lift > 0.0) lifted = max(lifted, w.lift * exp(-d / 120.0) * w.alpha);
    }
    float nearest = seen.nearest;
    int closest = seen.closest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    near = clamp(near, 0.0, 1.0);

    vec3 a = answers(px);
    float leanX = clamp(focusVelocity().x * 0.0005, -1.0, 1.0);
    vec3 col = nearest > -1.0 ? studioSurface(px, leanX, a.z) : background;

    if (nearest > -1.0) {
        // Gentle ambient ceramic lift in the seams around open windows.
        col = mix(col, PORCELAIN, near * 0.16 + lifted * 0.24);

        // Studio shadows cast softly downward beneath each floating channel
        // window, plus wakes of any moving windows.
        float shadow = 0.0, trail = 0.0, cyanTrail = 0.0;
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 14.0 + 28.0 * w.lift, 18.0 + 34.0 * w.lift));
            wake(px, w, trail, cyanTrail);
        }
        col = mix(col, SHADOW, 0.30 * shadow);

        // Subtle Wii brushed-silver channel groove just off each window, and
        // a clean porcelain top-edge specular gleam.
        if (closest >= 0 && nearest < 54.0) {
            Window c = window(px, closest);
            float fade = c.alpha;
            float groove = stroke(abs(nearest - 9.0), 1.15);
            col = mix(col, SILVER, groove * 0.46 * fade);
            float topRim = exp(-max(nearest, 0.0) / 3.0) * step(px.y, c.rect.y + c.rect.w * 0.45);
            float glint = exp(-abs(px.x - c.rect.x - cycle(20.0) * c.rect.z) / 140.0);
            col = mix(col, vec3(1.0), topRim * fade * (0.35 + 0.45 * glint));
        }

        // Signature Wii Channel Hover Aura around the focused window: soft
        // breathing cyan halo and gliding white-cyan edge shimmer, letting
        // frame() own the crisp primary bezel so there is no double border.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, 0.0) : FAR;
        if (fd > -1.0 && fd < 44.0) {
            float breath = 0.82 + 0.18 * sin(cycle(4.0) * TAU);
            float halo = exp(-max(fd, 0.0) / 13.0) * 0.34 * breath * focusAlpha;
            float sweep = exp(-fract(cycle(8.0) - around(px, focused)) * 10.0);
            float gleam = exp(-max(fd, 0.0) / 6.0) * sweep * 0.42 * focusAlpha;
            col = mix(col, WII_GLOW, halo);
            col = mix(col, mix(WII_CYAN, vec3(1.0), 0.5), gleam);
        }

        // Brief impulse answers and moving wakes, kept clear of window edges
        // so frost stays quiet under text.
        float clear = smoothstep(5.0, 15.0, nearest);
        col = mix(col, WII_CYAN, min(a.y + cyanTrail, 1.0) * 0.82 * clear);
        col = mix(col, vec3(1.0), min(a.x + trail, 1.0) * 0.85);
    }

    // Under the glass: clean neutral Wii porcelain never darker than
    // colors.toml's background, with a crisp diagonal acrylic reflection and
    // soft top-edge studio dome sheen.
    if (inside > 0.0) {
        col = mix(col, max(mix(CANVAS, PORCELAIN, 0.92), background), inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float topSheen = exp(-max(px.y - r.y, 0.0) / 85.0);
        float aWin = o.alpha * inside;
        col = mix(col, vec3(1.0), (0.68 * glassStreak(px, r) + 0.22 * topSheen) * aWin);
        col = max(col, background);
    }

    // Top taskbar: neutral frosted Wii gray with a brushed silver-gray lower
    // rim, porcelain bevel highlight, and subtle gliding silver-white glint.
    float below;
    if (atBar(px, below)) {
        col = mix(col, BAR_GRAY, 0.58 * step(below, 0.0));
        col = mix(col, vec3(1.0), stroke(abs(below + 1.4), 0.9) * 0.72);
        col = mix(col, BEVEL_RIM, stroke(abs(below), 1.15) * 0.80);
        float gx = cycle(15.0) * (resolution.x + 800.0) - 400.0;
        float glint = exp(-abs(px.x - gx) / 130.0);
        col = mix(col, vec3(1.0), glint * exp(-abs(below) / 2.2) * 0.72);
    }

    return vec4(col, 1.0);
}

// Each window's edge (specs/depth.md, part 2): a glossy Wii acrylic channel
// bezel. Neutral brushed silver-gray on unfocused windows, signature Wii
// cyan with a soft luminous aura on the focused window, refracting the world
// just outside through its clear acrylic rim with a crisp top light bevel.
vec4 frame(vec2 px, Window w) {
    vec4 r = w.rect;
    float d = edgeDistance(w);
    if (d < -2.0 || d > 16.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, r, w.rounding);
    float down = clamp((px.y - r.y) / max(r.w, 1.0), 0.0, 1.0);
    float breath = 0.85 + 0.15 * sin(cycle(4.0) * TAU);
    vec3 silverRim = mix(vec3(0.68, 0.70, 0.74), vec3(0.78, 0.80, 0.83), down);
    vec3 focusRim = mix(WII_CYAN, WII_GLOW, 0.35 + 0.45 * down);
    vec3 tint = focus ? focusRim : silverRim;

    // One look at the world 10 px out, beside the acrylic bezel: what its
    // edge bends into view, and any cyan wave passing beside it.
    vec3 outside = worldAt(px + n * 10.0).rgb;
    float cyanPass = smoothstep(0.05, 0.24, outside.b - outside.r);
    tint = mix(tint, WII_CYAN, cyanPass * (focus ? 0.45 : 0.75));

    float topLight = max(dot(n, normalize(vec2(-0.15, -1.0))), 0.0);
    float line = (1.0 - smoothstep(focus ? 0.8 : 0.4, focus ? 2.1 : 1.5, abs(d - 0.8))) * (focus ? 0.98 : 0.80);
    float edge = glassSide(d, 4.5);
    vec3 bent = mix(outside, vec3(1.0), 0.32);
    float glint = line * topLight * (0.45 + 0.45 * w.lift);
    float halo = exp(-max(d, 0.0) / 9.0) * step(0.0, d) * (focus ? 0.28 * breath : 0.0) * (1.0 + 1.2 * cyanPass);
    float a = clamp(max(max(edge * 0.82, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.82 * (1.0 - line) + tint * line + vec3(1.0) * glint * 0.55 + WII_GLOW * halo;
    return vec4(min(col, vec3(a)), a);
}
