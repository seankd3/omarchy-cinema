// omarchy-cinema contract 17
// Tokyo Night: midnight over a rain-slicked city. A skyline in three hazy
// depths stands on a wet street that mirrors its neon, the night's indigo and
// violet glowing low over the roofs. Out-of-focus city lights drift on the
// wet glass in front of it all. Every window is a pane of dark glass; the
// focused one wears an electric blue-violet aura, and the neon pools in the
// seams between them (specs/depth.md).

const vec3 BLUE = vec3(0.478, 0.635, 0.969);   // #7aa2f7
const vec3 VIOLET = vec3(0.733, 0.604, 0.969); // #bb9af7
const vec3 CYAN = vec3(0.490, 0.812, 1.0);     // #7dcfff
const vec3 PINK = vec3(0.969, 0.463, 0.557);   // #f7768e
const vec3 AMBER = vec3(0.878, 0.686, 0.408);  // #e0af68
const vec3 ZENITH = vec3(0.030, 0.032, 0.058);
const vec3 HAZE = vec3(0.150, 0.115, 0.250);   // the city's glow on low cloud
const vec3 STREET = vec3(0.022, 0.024, 0.040);
const vec2 HALO = vec2(0.22, 5.0);
const float NEAR_CELL = 96.0; // the near towers' columns, px

float horizonY() {
    return resolution.y * 0.70;
}

// The aura's tint at a point `along` (0 to 1) round the focused window: blue
// running into violet, turning once every 30 s.
vec3 aura(float along) {
    return mix(BLUE, VIOLET, 0.5 + 0.5 * cos(TAU * (along + cycle(30.0))));
}

vec3 neonTint(float h) {
    return h < 0.34 ? VIOLET : h < 0.62 ? CYAN : h < 0.84 ? BLUE : h < 0.95 ? PINK : AMBER;
}

// A row of towers: columns `cw` wide, up to `tall` above the horizon. How much
// of px it covers (x), and px in the tower's own frame, from its top left (zw
// of the returned rect: its top and left), and its column.
struct Tower {
    float cover;
    vec2 local;
    float top, column, inset;
};

// How tall tower `c` of a row stands, 0 for a gap.
float towerHeight(float c, float seed, float tall) {
    float h = hash(vec2(c, seed));
    return h < 0.1 ? 0.0 : tall * (0.22 + 0.78 * h * h);
}

Tower tower(vec2 px, float horizon, float cw, float seed, float tall, float soft) {
    float c = floor(px.x / cw);
    float height = towerHeight(c, seed, tall);
    float inset = cw * (0.03 + 0.14 * hash(vec2(c, seed + 3.0)));
    float x = px.x - c * cw;
    // Some step in near their crowns, as the city's towers do.
    float setback = hash(vec2(c, seed + 5.0)) > 0.55 ? height * 0.14 : 0.0;
    float top = horizon - height;
    float crownInset = inset + cw * 0.16 * step(px.y, top + setback);
    float across = min(x - crownInset, cw - crownInset - x);
    float cover = smoothstep(-soft, soft, across) * smoothstep(-soft, soft, px.y - top) * step(0.5, height);
    return Tower(cover, vec2(x - inset, px.y - top), top, c, inset);
}

// The lit windows of a tower face: a grid of panes, lit floor by floor, warm
// or cool by the floor. Where the world is drawn coarse, their mean.
vec3 litPanes(Tower t, float seed, vec2 cell, float bright) {
    vec2 g = floor(t.local / cell);
    vec2 f = fract(t.local / cell);
    float floorH = hash(vec2(g.y, t.column * 7.0 + seed));
    float on = step(0.62, floorH) * step(0.42, hash(g + vec2(t.column * 13.0, seed)));
    vec3 tint = fract(floorH * 7.0) > 0.55 ? AMBER : mix(CYAN, BLUE, 0.5);
    float pane = smoothstep(0.18, 0.28, f.x) * (1.0 - smoothstep(0.62, 0.72, f.x)) * smoothstep(0.2, 0.3, f.y) * (1.0 - smoothstep(0.62, 0.72, f.y));
    float coarse = smoothstep(0.5, 1.5, spread * 2.0 / min(cell.x, cell.y));
    return tint * mix(on * pane, 0.22 * 0.18, coarse) * bright;
}

// A tall neon sign hung on near tower `c`, if it has one: its foot and head
// (x, top, bottom) and tint.
bool signAt(float c, float horizon, out vec3 seg, out vec3 tint) {
    float h = hash(vec2(c, 9.0));
    if (h < 0.5) return false;
    float x = c * NEAR_CELL + NEAR_CELL * (0.3 + 0.4 * hash(vec2(c, 4.0)));
    float height = towerHeight(c, 3.0, resolution.y * 0.30);
    float top = horizon - height + 26.0;
    float len = min(60.0 + 120.0 * hash(vec2(c, 6.0)), height - 60.0);
    seg = vec3(x, top, top + len);
    tint = neonTint(hash(vec2(c, 8.0)));
    return len > 20.0;
}

// The light of the signs near px, and of the warning lamps on the masts.
vec3 neon(vec2 px, float horizon, float bright) {
    vec3 light = vec3(0.0);
    float c0 = floor(px.x / NEAR_CELL);
    for (float k = -1.0; k <= 1.0; k += 1.0) {
        vec3 seg, tint;
        if (!signAt(c0 + k, horizon, seg, tint)) continue;
        float d = segment(px, seg.xy, seg.xz);
        float breathe = 0.85 + 0.15 * sin(TAU * (cycle(6.0) + hash(vec2(c0 + k, 2.0))));
        light += tint * (glowLine(d, 1.6, HALO) * 0.8 + 0.12 * exp(-d / 26.0)) * breathe * bright;
    }
    return light;
}

// Reflections in the wet street below the horizon: each sign a streak broken
// by the ripples, longer the nearer, and the city's haze mirrored.
vec3 street(vec2 px, float horizon, float bright) {
    float below = px.y - horizon;
    vec3 col = mix(HAZE * 0.55, STREET, smoothstep(0.0, 160.0, below));
    // Ripples: slow bands of wobble that drift toward the viewer.
    float ripple = noise(vec2(px.x * 0.012, below * 0.09 - cycle(20.0) * 18.0));
    float wobble = (ripple - 0.5) * (4.0 + below * 0.06);
    float broken = smoothstep(0.25, 0.7, noise(vec2(px.x * 0.05, below * 0.22 - cycle(12.0) * 24.0)));
    vec3 light = vec3(0.0);
    float c0 = floor((px.x + wobble) / NEAR_CELL);
    for (float k = -1.0; k <= 1.0; k += 1.0) {
        vec3 seg, tint;
        if (!signAt(c0 + k, horizon, seg, tint)) continue;
        float across = abs(px.x + wobble - seg.x);
        float reach = (horizon - seg.y) * 0.9;
        light += tint * exp(-across / (2.0 + below * 0.03)) * exp(-below / reach) * (0.25 + 0.75 * broken) * 0.7 * bright;
    }
    // The skyline's glow on the wet road, a broad sheen.
    light += mix(VIOLET, BLUE, 0.4) * 0.06 * exp(-below / 120.0) * (0.6 + 0.4 * ripple);
    return col + light;
}

// Bokeh: city lights out of focus on the wet glass, soft discs with brighter
// rims drifting on slow circles, a few to a 220 px cell.
vec3 bokeh(vec2 px) {
    const float CELL = 220.0;
    vec2 c = floor(px / CELL);
    float h = hash(c + 31.0);
    if (h < 0.55) return vec3(0.0);
    float r = 16.0 + 38.0 * hash(c + 7.0);
    float period = h < 0.7 ? 60.0 : h < 0.85 ? 90.0 : 120.0;
    vec2 at = (c + 0.36 + 0.28 * vec2(hash(c + 1.0), hash(c + 2.0))) * CELL + orbit(period, 12.0) * (hash(c + 3.0) > 0.5 ? 1.0 : -1.0);
    float d = length(px - at);
    float soft = max(r * 0.18, spread);
    float disc = 1.0 - smoothstep(r - soft, r + soft, d);
    float rim = exp(-abs(d - r + soft) / (soft * 0.8)) * disc;
    vec3 tint = neonTint(hash(c + 5.0));
    return tint * (disc * 0.035 + rim * 0.025) * (0.4 + 0.6 * hash(c + 9.0));
}

// What happened lately, answered in neon: the light it adds.
vec3 answers(vec2 px, out float stir) {
    vec3 light = vec3(0.0);
    stir = 0.0;
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.3) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // Two rings spread where the pane was, as a drop on a puddle.
            float front = closingFront(px, e);
            if (front > 140.0) continue;
            float glow = swell(age, 0.1, 0.95);
            light += CYAN * (glowLine(front, 1.1, HALO) + 0.5 * glowLine(abs(front - 26.0), 1.0, HALO)) * 0.45 * glow;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 360.0) continue;
        if (kind == OPEN) {
            // A neon tube settles onto the pane from 60 px out, stuttering
            // once as it strikes.
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            float strike = 0.8 + 0.2 * cos(age * 70.0) * exp(-age * 6.0);
            light += mix(BLUE, VIOLET, 0.4) * (glowLine(on, 1.3, HALO) * 0.7 + 0.1 * exp(-on / 18.0)) * swell(age, 0.12, 0.7) * strike;
        } else if (kind == LAND) {
            // A splash: a bright crest runs out with ripples behind it, and
            // the neon round the pane flares.
            float f = d - age * 420.0;
            float glow = (1.0 - smoothstep(0.0, 1.3, age)) * exp(-age * 1.4) * e.w;
            float behind = f < 0.0 ? 0.5 + 0.5 * cos(f * 0.16) : 0.0;
            light += mix(BLUE, CYAN, 0.35) * (glowLine(abs(f), 1.8, HALO) * 1.1 + 0.25 * behind * exp(f / 90.0)) * glow;
            light += VIOLET * exp(-d / 50.0) * exp(-age * 4.0) * 1.2 * e.w;
            stir += exp(-abs(f) / 80.0) * glow;
        } else if (kind == FOCUS) {
            light += mix(BLUE, VIOLET, 0.5) * 0.4 * focusWarmth(d, e);
        }
    }
    return light;
}

// A moving pane's wake: light trails off its corners as a long exposure
// draws them, cyan ahead fading to violet behind.
vec3 trails(vec2 px, Window w) {
    float speed = length(w.velocity);
    if (speed < 40.0 || w.d <= 0.0) return vec3(0.0);
    float k = wakeStrength(w, 1400.0);
    vec2 tail = -w.velocity * 0.32;
    vec3 light = vec3(0.0);
    for (int c = 0; c < 4; c++) {
        vec2 a = w.rect.xy + w.rect.zw * vec2(float(c & 1), float(c >> 1));
        float t = clamp(dot(px - a, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
        float dist = segment(px, a, a + tail);
        light += mix(CYAN, VIOLET, t) * glowLine(dist, 1.2 + 3.0 * t, HALO) * (1.0 - t) * 0.9 * k;
    }
    return light;
}

vec4 backdrop(vec2 px) {
    float horizon = horizonY();
    vec2 city = vec2(resolution.x * 0.5, horizon + 240.0);
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0;
    vec3 wake = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 100.0) * w.alpha;
        vec2 away = w.rect.xy + w.rect.zw * 0.5 - city + vec2(0.0, -1e-3);
        shadow = max(shadow, windowShadow(px, w, away, 20.0 + 44.0 * w.lift, 26.0 + 36.0 * w.lift));
        wake += trails(px, w);
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    float stir;
    vec3 answered = answers(px, stir);
    float bright = 1.0 + 0.9 * voice + 0.8 * stir;

    // The sky: indigo overhead, the city's violet haze low over the roofs, and
    // a slow deck of cloud lit from below.
    float up = clamp((horizon - px.y) / horizon, 0.0, 1.0);
    vec3 col = mix(HAZE, ZENITH, smoothstep(0.0, 0.75, up));
    float cloud = noise(px * vec2(0.0016, 0.006) + orbit(1200.0, 2.0)) * 0.7 + noise(px * vec2(0.004, 0.013) + orbit(600.0, 3.0)) * 0.3;
    col += HAZE * 0.6 * smoothstep(0.45, 0.9, cloud) * smoothstep(0.15, 0.45, up) * (1.0 - smoothstep(0.55, 0.9, up)) * (1.0 + 0.6 * voice);
    vec3 light = vec3(0.0);
    // A hazy moon behind the cloud.
    vec2 moonAt = vec2(resolution.x * 0.78, resolution.y * 0.17);
    float dm = length(px - moonAt);
    float veil = 1.0 - 0.6 * smoothstep(0.4, 0.8, cloud);
    light += vec3(0.75, 0.78, 1.0) * ((1.0 - smoothstep(26.0, 29.0 + spread, dm)) * 0.25 + 0.1 * exp(-dm / 80.0) + 0.05 * exp(-dm / 300.0)) * veil;

    // Under the glass only the sky and the street's broad light, so the
    // panes stay calm behind their text.
    if (inside < 1.0) {
        if (px.y < horizon) {
            float soft = 0.6 + spread * 0.5;
            // Far, mid and near towers, each hazier the further.
            Tower far = tower(px, horizon, 46.0, 1.0, resolution.y * 0.38, soft);
            col = mix(col, mix(HAZE, ZENITH, 0.35) * 1.05, far.cover * 0.85);
            light += litPanes(far, 1.0, vec2(5.0, 7.0), 0.18) * far.cover;
            Tower mid = tower(px + vec2(23.0, 0.0), horizon, 68.0, 2.0, resolution.y * 0.34, soft);
            col = mix(col, mix(HAZE, STREET, 0.55), mid.cover);
            light += litPanes(mid, 2.0, vec2(6.0, 9.0), 0.32) * mid.cover;
            Tower nearT = tower(px, horizon, NEAR_CELL, 3.0, resolution.y * 0.30, soft);
            // The near facades: lit faintly from the street below, their
            // roofline catching the haze.
            vec3 facade = mix(STREET * 0.9, HAZE * 0.4, smoothstep(horizon - 220.0, horizon, px.y));
            facade += HAZE * 0.5 * exp(-max(px.y - nearT.top, 0.0) / 3.0);
            col = mix(col, facade, nearT.cover);
            light += litPanes(nearT, 3.0, vec2(8.0, 11.0), 0.45) * nearT.cover;
            // Warning lamps on the tallest near roofs, blinking slowly.
            float mast = hash(vec2(nearT.column, 3.0));
            if (mast > 0.8 && nearT.top < horizon - 1.0) {
                vec2 tip = vec2(nearT.column * NEAR_CELL + NEAR_CELL * 0.5, nearT.top - 6.0);
                float blink = smoothstep(0.0, 0.08, cycle(4.0)) * (1.0 - smoothstep(0.25, 0.5, cycle(4.0)));
                light += PINK * exp(-length(px - tip) / 3.0) * (0.5 + 1.2 * blink);
            }
            light += neon(px, horizon, bright);
            // A little rain, far off, falling slow in the city's light.
            vec2 r = vec2(px.x + px.y * 0.12, px.y) / vec2(9.0, 120.0) + vec2(0.0, -cycle(2.0) * 4.0);
            vec2 rc = floor(r);
            float drop = step(0.9, hash(rc + 17.0)) * (1.0 - smoothstep(0.3, 1.0 + spread, abs(fract(r.x) - 0.5) * 9.0));
            light += mix(BLUE, VIOLET, 0.5) * drop * smoothstep(0.0, 0.6, fract(r.y)) * (1.0 - fract(r.y)) * 0.12 / max(1.0, spread);
        } else {
            col = street(px, horizon, bright);
        }
        light += bokeh(px) * (1.0 - inside);
    }
    col *= 1.0 - 0.6 * shadow;
    light *= 1.0 - 0.6 * shadow;

    // Neon pools in the seams between the panes.
    light += mix(BLUE, VIOLET, 0.45) * near * (1.0 - inside) * 0.11;

    // The aura round the focused window, riding the eased focus rect.
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, 6.0);
        if (fd > -1.0 && fd < 260.0) {
            vec3 tint = aura(around(px, focused));
            light += tint * (0.3 * exp(-max(fd, 0.0) / 22.0) + 0.1 * exp(-max(fd, 0.0) / 110.0)) * (1.0 - inside) * focusAlpha;
        }
    }

    light += answered + wake;

    // The glass catches the city: a soft streak sliding with each pane, and
    // the skyline's violet glow along its lower glass.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        vec4 r = o.rect;
        float low = exp(-(r.y + r.w - px.y) / 100.0);
        light += mix(BLUE, VIOLET, 0.5) * (0.05 * glassStreak(px, r) + 0.06 * low) * o.alpha;
    }

    // The bar's lower edge: a neon tube, blue running into violet across the
    // screen, with a faint glow in the glass above.
    float below;
    if (atBar(px, below)) {
        vec3 tube = mix(BLUE, VIOLET, px.x / resolution.x);
        light += tube * glowLine(abs(below), 1.1, HALO) * (0.55 + 0.2 * voice);
        light += tube * 0.05 * step(below, 0.0);
    }

    // A lens's falloff, so the eye rests on the windows.
    vec2 lens = px / resolution - 0.5;
    light *= 1.0 - 0.5 * dot(lens, lens);
    col *= 1.0 - 0.5 * dot(lens, lens);
    return vec4(col + (1.0 - exp(-light * 1.3)), 1.0);
}

// Each pane's edge (specs/depth.md, part 2): dark glass with a crisp bevel.
// Its outer five pixels bend the city behind it into view, brightest along
// the top where the sky catches it; a fine indigo hairline traces the rest,
// and the focused pane's is the aura's blue-violet with its glow just outside.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 30.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    vec3 tint = focus ? aura(around(px, w.rect)) : vec3(0.26, 0.29, 0.43);
    float top = clamp(-n.y, 0.0, 1.0);
    vec3 behind = d < 8.0 ? worldAt(px - n * 9.0).rgb : vec3(0.0);
    float bevel = glassSide(d, 5.0) * (0.65 + 0.35 * top);
    float rim = (1.0 - smoothstep(0.35, 1.3, abs(d - 0.5))) * (focus ? 0.8 : 0.6) * (0.85 + 0.3 * w.lift);
    // The bevel's inner catch-light, a pixel in along the top.
    float catchLight = (1.0 - smoothstep(0.2, 1.0, abs(d + 1.2))) * top * 0.3;
    float glow = focus ? (0.16 * exp(-max(d, 0.0) / 4.0) + 0.12 * exp(-max(d, 0.0) / 16.0)) * step(0.0, d) * (1.0 + 0.4 * w.lift) : 0.0;
    vec3 col = behind * 1.25 * bevel * 0.85 + tint * rim + vec3(0.78, 0.82, 1.0) * catchLight + tint * glow;
    float a = clamp(max(max(bevel * 0.85, rim), catchLight), 0.0, 1.0);
    return vec4(col, a);
}
