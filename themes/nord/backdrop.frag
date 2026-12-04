// omarchy-cinema contract 16
// Nord: polar twilight over the high north. Aurora ribbons hang in a deep
// sky, green at their hems fading to violet above, swaying slowly; stars
// show between them, and two ridges of snow-capped mountains stand pale and
// dark against the cold glow low on the horizon. Every window is a pane of
// clear ice glass, frost crystallising faintly along its edges; a calm frost
// blue line traces each, and the focused one glows a clean ice cyan
// (specs/depth.md).

const vec3 NIGHT = vec3(0.075, 0.090, 0.118);
const vec3 POLAR = vec3(0.180, 0.204, 0.251);  // nord0
const vec3 STORM = vec3(0.298, 0.337, 0.416);  // nord3
const vec3 SNOW = vec3(0.925, 0.937, 0.957);   // nord6
const vec3 FROST = vec3(0.533, 0.753, 0.816);  // nord8
const vec3 GLACIER = vec3(0.506, 0.631, 0.757); // nord9
const vec3 DEEP = vec3(0.369, 0.506, 0.675);   // nord10
const vec3 MOSS = vec3(0.639, 0.745, 0.549);   // nord14
const vec3 TEAL = vec3(0.561, 0.737, 0.733);   // nord7
const vec3 HEATHER = vec3(0.706, 0.557, 0.678); // nord15
const vec2 HALO = vec2(0.22, 5.0);

float horizonY() {
    return resolution.y * 0.74;
}

// An aurora ribbon: its hem's height along x, swaying on slow cycles, and how
// it glows at px: green along the hem, rays climbing from it into violet.
// `lean` bends it after a dragged window; `wake` is your voice.
vec3 ribbon(vec2 px, float base, float seed, float period, float lean, float wake) {
    float x = px.x / resolution.x;
    float sway = sin(TAU * (x * 1.3 + cycle(period) + seed)) * 0.5 + sin(TAU * (x * 2.9 - cycle(period * 0.5) + seed * 3.0)) * 0.25;
    float hem = base + resolution.y * (0.07 + 0.015 * wake) * sway + lean * (x - 0.5) * 80.0;
    hem += (noise(vec2(px.x * 0.004, seed * 10.0) + orbit(period, 1.5)) - 0.5) * 60.0;
    float above = hem - px.y;
    // A bright hem, softening below it, the curtain fading up from it.
    float curtain = smoothstep(-30.0, 0.0, above) * exp(-max(above, 0.0) / (120.0 + 40.0 * wake));
    if (curtain < 0.002) return vec3(0.0);
    float hemLine = exp(-abs(above + 4.0) / 10.0);
    // Rays: fine vertical folds that shimmer slowly; their mean where the
    // world is drawn coarse, so the frost never moires.
    float rays = noise(vec2(px.x * 0.045 + seed * 7.0, 0.0) + orbit(period * 0.25, 1.2)) * 0.6 + noise(vec2(px.x * 0.011, seed) + orbit(period * 0.5, 0.8)) * 0.6;
    rays = mix(rays, 0.6, smoothstep(1.0, 4.0, spread));
    float fold = 0.55 + 0.45 * smoothstep(0.3, 1.0, rays);
    // How bright the ribbon runs along its length.
    float along = smoothstep(0.32, 0.72, noise(vec2(px.x * 0.0011 + seed * 5.0, 0.0) + orbit(period * 2.0, 0.6)));
    float up = clamp(above / 260.0, 0.0, 1.0);
    vec3 tint = mix(mix(MOSS, TEAL, 0.3) * vec3(0.9, 1.15, 1.0), HEATHER * 1.1, smoothstep(0.2, 0.9, up));
    return tint * (curtain * 0.9 + hemLine * 0.7) * fold * (0.04 + 0.96 * along) * (1.0 + 0.8 * wake);
}

// A mountain ridge: its crest's height along x, peaks sharp and valleys
// round.
float ridge(float x, float base, float height, float seed) {
    float h = 0.0, a = 1.0, f = 1.0 / 420.0;
    for (int k = 0; k < 4; k++) {
        float n = noise(vec2(x * f, seed + float(k) * 3.1));
        h += a * (1.0 - abs(2.0 * n - 1.0));
        a *= 0.45;
        f *= 2.2;
    }
    return base - height * h;
}

// Frost crystals: hexagonal facets, each refracting the light a little
// differently: how bright the facet at px is and how near its edge (y).
vec2 crystals(vec2 px, float size) {
    vec2 p = px / size;
    vec2 o = hexOffset(p);
    vec2 cell = floor((p - o) * 4.0 + 0.5);
    float facet = hash(cell);
    float edge = 1.0 - smoothstep(0.34, 0.5, length(o) * 1.0);
    return vec2(facet, 1.0 - edge);
}

// What happened lately, answered in ice and aurora: the light it adds (rgb)
// and how much the frost along the panes wakes (a).
vec4 answers(vec2 px) {
    vec3 light = vec3(0.0);
    float rime = 0.0;
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.2) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // A thin ring of ice spreads where the pane was and thaws.
            float front = closingFront(px, e);
            if (front > 120.0) continue;
            light += GLACIER * (glowLine(front, 1.0, HALO) * 0.4 + 0.08 * exp(-front / 30.0)) * swell(age, 0.1, 0.9);
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 340.0) continue;
        if (kind == OPEN) {
            // Frost crystallises onto the pane's edge from 60 px out.
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            float glow = swell(age, 0.15, 0.7);
            light += FROST * (glowLine(on, 1.1, HALO) * 0.55 + 0.08 * exp(-on / 20.0)) * glow;
            rime += exp(-on / 30.0) * glow * 2.0;
        } else if (kind == LAND) {
            // A pressure ring runs out through the ice, its crest lighting
            // the crystals it passes, and the pane's edge flashes cold.
            float f = abs(d - age * 400.0);
            float glow = (1.0 - smoothstep(0.0, 1.2, age)) * exp(-age * 1.6) * e.w;
            light += mix(FROST, SNOW, 0.4) * (glowLine(f, 1.4, HALO) * 0.9 + 0.2 * exp(-f / 50.0)) * glow;
            light += FROST * exp(-d / 50.0) * exp(-age * 4.5) * 1.1 * e.w;
            rime += 3.0 * exp(-f / 40.0) * glow;
        } else if (kind == FOCUS) {
            light += FROST * 0.35 * focusWarmth(d, e);
        }
    }
    return vec4(light, rime);
}

vec4 backdrop(vec2 px) {
    float horizon = horizonY();
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0, mist = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 90.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.15, 1.0), 14.0 + 30.0 * w.lift, 24.0 + 34.0 * w.lift));
        // A moving pane leaves a wake of fine snow mist behind it.
        if (length(w.velocity) >= 40.0 && w.d > 0.0) {
            float k = wakeStrength(w, 1300.0);
            for (int g = 1; g <= 3; g++) {
                float d = rectDistance(px, ago(w, 0.06 * float(g)), w.rounding);
                mist = max(mist, (1.0 - smoothstep(-24.0, 24.0, d)) * (1.0 - 0.28 * float(g)) * k);
            }
        }
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    vec4 answered = answers(px);

    // The sky: deep polar night overhead, a cold pale glow low down where the
    // sun is just below the horizon.
    float up = clamp((horizon - px.y) / horizon, 0.0, 1.0);
    vec3 col = mix(mix(DEEP * 0.55, POLAR, 0.5), NIGHT, smoothstep(0.0, 0.8, up));
    vec3 light = mix(GLACIER, SNOW, 0.3) * 0.07 * exp(-max(horizon - px.y, 0.0) / 140.0);

    // Stars between the ribbons, few and still, twinkling slowly.
    if (inside < 1.0 && px.y < horizon) {
        vec2 c = floor(px / 90.0);
        if (hash(c + 13.0) > 0.7) {
            vec2 at = (c + 0.2 + 0.6 * vec2(hash(c + 1.0), hash(c + 2.0))) * 90.0;
            float tw = 0.6 + 0.4 * sin(TAU * (cycle(10.0) + hash(c + 5.0)));
            light += SNOW * exp(-length(px - at) / max(1.0, spread * 0.6)) * 0.8 * tw * up * hash(c + 7.0) / max(1.0, spread);
        }
    }

    // The aurora: two ribbons, the far one higher and fainter, swaying after
    // a dragged window and brightening with your voice. Behind the glass it
    // shows as its own soft glow, without its rays.
    float lean = clamp(focusVelocity().x / 1500.0, -1.0, 1.0);
    vec3 aurora = ribbon(px, resolution.y * 0.34, 0.0, 60.0, lean, voice) + 0.6 * ribbon(px, resolution.y * 0.18, 0.37, 90.0, lean * 0.6, voice);
    light += aurora * (0.85 - 0.3 * inside) * smoothstep(horizon + 10.0, horizon - 60.0, px.y);

    // The mountains: a far ridge pale with haze, a near one dark, both
    // snow-capped and lit along their crests by the aurora.
    float far = ridge(px.x, horizon, resolution.y * 0.11, 2.0);
    float nearRidge = ridge(px.x + 900.0, horizon + 34.0, resolution.y * 0.06, 7.0);
    float soft = 0.8 + spread * 0.5;
    float onFar = smoothstep(-soft, soft, px.y - far);
    float onNear = smoothstep(-soft, soft, px.y - nearRidge);
    // Snow lies on the high slopes and runs down the gullies in streaks.
    float gully = mix(noise(vec2(px.x * 0.07, px.y * 0.012)), 0.5, smoothstep(1.0, 3.0, spread));
    vec3 snow = mix(GLACIER, SNOW, 0.45);
    vec3 farRock = mix(STORM * 0.7, POLAR, 0.5);
    float capFar = smoothstep(horizon - resolution.y * 0.09, horizon - resolution.y * 0.17, far) * smoothstep(60.0 * gully, 0.0, px.y - far);
    col = mix(col, mix(farRock, snow * 0.42, capFar * 0.85), onFar);
    float capNear = smoothstep(horizon - resolution.y * 0.03, horizon - resolution.y * 0.09, nearRidge) * smoothstep(40.0 * gully, 0.0, px.y - nearRidge);
    vec3 nearRock = mix(NIGHT * 0.9, POLAR * 0.75, smoothstep(nearRidge, resolution.y, px.y));
    col = mix(col, mix(nearRock, snow * 0.3, capNear * 0.8), onNear);
    // The aurora's green on the snow it faces.
    light += mix(MOSS, TEAL, 0.5) * 0.05 * (capFar * onFar * (1.0 - onNear) + capNear * onNear);

    col *= 1.0 - 0.55 * shadow;
    light *= 1.0 - 0.5 * shadow;

    // Frost crystallising round each pane: hexagonal facets, each catching
    // the light its own way, densest at the glass and gone by 60 px out.
    if (seen.nearest > 0.0 && seen.nearest < 70.0) {
        float rimeReach = exp(-seen.nearest / (12.0 + 10.0 * answered.a));
        vec2 cr = crystals(px, 11.0);
        float fine = 1.0 - smoothstep(0.8, 2.5, spread);
        float facet = mix(0.5, cr.x, fine) * 0.6 + cr.y * 0.4 * fine;
        light += mix(FROST, SNOW, 0.5) * rimeReach * facet * (0.065 + 0.25 * answered.a);
    }
    // Cold light gathers in the seams.
    light += mix(FROST, GLACIER, 0.5) * near * (1.0 - inside) * 0.06;
    // Snow mist behind a moving pane.
    light += mix(SNOW, FROST, 0.4) * mist * 0.16 * (1.0 - inside);

    // The focused pane's clean ice-cyan glow.
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, 4.0);
        if (fd > -1.0 && fd < 240.0)
            light += FROST * (0.2 * exp(-max(fd, 0.0) / 18.0) + 0.06 * exp(-max(fd, 0.0) / 90.0)) * (1.0 - inside) * focusAlpha;
    }

    light += answered.rgb;

    // The glass catches the sky: a faint streak sliding with each pane, and
    // the aurora's glow along its upper glass.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        vec4 r = o.rect;
        float top = exp(-(px.y - r.y) / 90.0);
        light += mix(FROST, MOSS, 0.3) * (0.04 * glassStreak(px, r) + 0.05 * top) * o.alpha;
    }

    // The bar's lower edge: a thin frost-blue line, a faint ice glint
    // crossing it slowly.
    float below;
    if (atBar(px, below)) {
        light += GLACIER * glowLine(abs(below), 1.0, HALO) * 0.45;
        float gx = cycle(30.0) * (resolution.x + 800.0) - 400.0;
        light += SNOW * exp(-abs(px.x - gx) / 140.0) * glowLine(abs(below), 1.0, HALO) * 0.5;
        light += GLACIER * 0.03 * step(below, 0.0);
    }

    vec2 lens = px / resolution - 0.5;
    float fall = 1.0 - 0.45 * dot(lens, lens);
    return vec4(col * fall + (1.0 - exp(-light * fall * 1.3)), 1.0);
}

// Each pane's edge (specs/depth.md, part 2): clear ice glass. Its outer four
// pixels bend the sky behind it, cooled; a calm frost-blue hairline traces
// it, with a crisp glint along the top that fades from the upper left; the
// focused pane's line is ice cyan with a clean glow just outside.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 28.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    vec3 tint = focus ? FROST : GLACIER * 0.7;
    float top = clamp(-n.y, 0.0, 1.0);
    vec3 behind = d < 6.0 ? worldAt(px - n * 10.0).rgb : vec3(0.0);
    vec3 cooled = mix(behind, vec3(dot(behind, vec3(0.3, 0.5, 0.2))) * vec3(0.85, 0.97, 1.1), 0.5) * 1.3;
    float side = glassSide(d, 4.0);
    float rim = (1.0 - smoothstep(0.35, 1.2, abs(d - 0.5))) * (focus ? 0.95 : 0.55) * (0.9 + 0.2 * w.lift);
    float glint = (1.0 - smoothstep(0.2, 1.0, abs(d + 1.0))) * top * exp(-(px.x - w.rect.x) / max(w.rect.z * 0.4, 1.0)) * 0.5;
    float glow = focus ? (0.16 * exp(-max(d, 0.0) / 5.0) + 0.07 * exp(-max(d, 0.0) / 14.0)) * step(0.0, d) : 0.0;
    vec3 col = cooled * side * 0.8 + tint * rim + SNOW * glint + FROST * glow;
    float a = clamp(max(max(side * 0.8, rim), glint), 0.0, 1.0);
    return vec4(col, a);
}
