// omarchy-cinema contract 16
// Kanagawa: a sumi-ink woodblock print of the night sea off Kanagawa. Under
// an indigo lacquer sky with a faint washi glow at the horizon, the sea is
// cut in flowing ink contours that bunch and curl into one great wave's claw,
// flecked with foam; Fuji stands small beyond it. The currents flow round
// every window, and the contours nearest a window catch warm paper gold, as
// a crest catches the last light. The focused window wears one gold hairline.

const vec3 LACQUER = vec3(0.082, 0.082, 0.110);
const vec3 SUMI = vec3(0.122, 0.122, 0.157);
const vec3 INDIGO = vec3(0.118, 0.165, 0.243);
const vec3 DEEP_SEA = vec3(0.090, 0.130, 0.190);
const vec3 WAVE = vec3(0.176, 0.310, 0.404);
const vec3 FOAM_BLUE = vec3(0.400, 0.560, 0.640);
const vec3 GOLD = vec3(0.863, 0.843, 0.729);
const vec3 CARP = vec3(0.902, 0.765, 0.518);
const vec3 WASHI = vec3(0.300, 0.262, 0.215);
const vec3 HAIRLINE = vec3(0.330, 0.330, 0.427);

// Where the great wave's claw curls, and the horizon.
vec2 crestAt() {
    return resolution * vec2(0.27, 0.66);
}

float horizonY() {
    return resolution.y * 0.40;
}

// The sea's ink field at p: its contour lines are where it crosses whole
// numbers. Swells run across the screen and flow slowly on closed loops;
// around the crest the field turns on itself, so the lines curl into the
// wave's claw. `ripple` adds the answers' rings to it.
float seaField(vec2 p, float ripple) {
    vec2 c = crestAt();
    vec2 q = p - c;
    float r = length(q);
    float curl = 5.2 * exp(-r / (resolution.y * 0.13)) * (0.9 + 0.1 * sin(cycle(60.0) * TAU));
    float cs = cos(curl), sn = sin(curl);
    q = mat2(cs, sn, -sn, cs) * q;
    vec2 w = q + c;
    float swell = sin(w.x / 210.0 + cycle(120.0) * TAU + 0.8 * sin(w.y / 160.0)) * 0.9
                + sin(w.x / 97.0 - cycle(60.0) * TAU + w.y / 300.0) * 0.35;
    float drift = noise(w * 0.0035 + orbit(240.0, 1.5)) * 2.2;
    float depth = (w.y - horizonY()) / 46.0;
    // The swell grows toward the near sea.
    float grow = smoothstep(0.0, resolution.y * 0.6, w.y - horizonY());
    return depth + (swell * (0.5 + 1.4 * grow) + drift) * (1.0 + voice * 0.35) + ripple;
}

// How far px is from the nearest contour line, in px (measured along the
// field's slope, taken by differences, never derivatives), and whether it is
// a key line (every fourth, cut bolder).
vec2 contour(vec2 px, float ripple) {
    float f = seaField(px, ripple);
    float fx = seaField(px + vec2(1.5, 0.0), ripple) - f;
    float fy = seaField(px + vec2(0.0, 1.5), ripple) - f;
    float slope = max(length(vec2(fx, fy)) / 1.5, 1e-3);
    float line = floor(f + 0.5);
    return vec2(abs(f - line) / slope, step(mod(line, 4.0), 0.5));
}

// Hokusai's foam: sparse flecks of paper thrown up round the crest.
float foam(vec2 px) {
    vec2 c = crestAt();
    vec2 q = px - c;
    float zone = exp(-pow(length(q * vec2(0.9, 1.5)) / (resolution.y * 0.20), 2.0)) * step(q.y, resolution.y * 0.02);
    if (zone < 0.02) return 0.0;
    vec2 cell = floor(px / 22.0);
    float on = step(1.0 - 0.45 * zone, hash(cell + 3.7));
    vec2 at = (cell + 0.2 + 0.6 * vec2(hash(cell + 1.3), hash(cell + 8.1))) * 22.0;
    at.y -= sin(cycle(20.0) * TAU + hash(cell) * 6.0) * 2.0;
    float s = 1.2 + 1.6 * hash(cell + 4.4) + spread * 0.6;
    return on * (1.0 - smoothstep(s - 0.8, s + 0.8, length(px - at))) * (1.0 - smoothstep(2.0, 6.0, spread));
}

// Fuji, small and far: a dark cone on the horizon with its snow in paper.
vec3 fuji(vec2 px, vec3 col) {
    vec2 base = vec2(resolution.x * 0.64, horizonY());
    float h = resolution.y * 0.085;
    float up = (base.y - px.y) / h;
    if (up < -0.02 || up > 1.0) return col;
    float half_ = h * 1.9 * (1.0 - up) + h * 0.10;
    float edge = abs(px.x - base.x) - half_;
    float body = 1.0 - smoothstep(-1.0, 1.0 + spread, edge);
    float snow = smoothstep(0.62, 0.66, up + 0.03 * sin(px.x * 0.12));
    col = mix(col, LACQUER * 1.2, body);
    return mix(col, GOLD * 0.62, body * snow);
}

// One-shot answers: x = ripple in the ink field, y = paper-gold light,
// z = foam-blue ink.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.5) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // A drop of ink lifted from the sea: its ring spreads and thins.
            float front = closingFront(px, e);
            if (front > 140.0) continue;
            float g = swell(age, 0.1, 1.0);
            a.x += exp(-front / 30.0) * 0.6 * g;
            a.z += (1.0 - smoothstep(0.6, 2.0, front)) * 0.55 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 420.0) continue;
        if (kind == OPEN) {
            // Ink bleeds out round the new window and settles onto its edge.
            if (age > 0.8) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.15, 0.8);
            a.y += (1.0 - smoothstep(0.5, 1.8, on)) * 0.6 * g;
            a.x += exp(-on / 24.0) * 0.5 * g;
        } else if (kind == LAND) {
            // The window settles into the sea: the contours ripple out from
            // it, the crest of the ripple caught in gold.
            float f = d - age * 260.0;
            float g = (1.0 - smoothstep(0.0, 1.5, age)) * exp(-age * 1.3) * e.w;
            a.x += sin(clamp(f / 40.0, -3.14159, 3.14159)) * exp(-abs(f) / 70.0) * 1.4 * g;
            a.y += exp(-abs(f - 10.0) / 18.0) * 0.55 * g;
        } else if (kind == FOCUS) {
            a.y += 0.6 * focusWarmth(d, e);
        }
    }
    return a;
}

// A moving window drags the ink after it: the contours bend round its wake
// and a brush stroke trails from its corners.
void wake(vec2 px, Window w, inout float stroke_, inout float drag) {
    float speed = length(w.velocity);
    if (speed < 40.0) return;
    float k = wakeStrength(w, 1100.0);
    vec4 r = w.rect;
    vec2 tail = -w.velocity * 0.3;
    for (int c = 0; c < 4; c++) {
        vec2 a = r.xy + r.zw * vec2(float(c & 1), float(c >> 1));
        float t = clamp(dot(px - a, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
        float dist = segment(px, a, a + tail);
        stroke_ += exp(-dist / (2.0 + 10.0 * t)) * (1.0 - t) * (1.0 - t) * 0.8 * k;
    }
    float behind = rectDistance(px, ago(w, 0.15), w.rounding);
    drag += exp(-max(behind, 0.0) / 60.0) * k * 1.4;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float near = 0.0, lifted = 0.0, focusRounding = 0.0;
    vec2 flow = vec2(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        near += exp(-d / 60.0) * w.alpha;
        // The current parts round each window and runs along its sides.
        if (d < 240.0 && w.d > -1.0) {
            vec2 n = edgeNormal(px, w.rect, w.rounding);
            flow += (n * 22.0 * exp(-d / 60.0) + vec2(n.y, -n.x) * 14.0 * exp(-d / 40.0)) * w.alpha;
        }
        if (w.lift > 0.0) lifted = max(lifted, w.lift * exp(-d / 90.0) * w.alpha);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    near = clamp(near, 0.0, 1.0);

    float shadow = 0.0, brush = 0.0, drag = 0.0;
    if (nearest > -1.0) {
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.25, 1.0), 12.0 + 22.0 * w.lift, 18.0 + 26.0 * w.lift));
            wake(px, w, brush, drag);
        }
    }

    vec3 a = answers(px);
    float horizon = horizonY();

    // The sky: indigo lacquer, the washi's warmth low at the horizon; the
    // sea below it, deepening toward the foot. Under the lacquer glass only
    // this broad light shows, dimmed toward sumi; the ink is drawn only
    // where it is seen.
    float up = clamp((horizon - px.y) / horizon, 0.0, 1.0);
    float sea = smoothstep(horizon - 1.0, horizon + 1.0, px.y);
    float deep = smoothstep(horizon, resolution.y, px.y);
    vec3 sky = mix(mix(WASHI, INDIGO, smoothstep(0.0, 0.35, up)), LACQUER, smoothstep(0.3, 1.0, up));
    vec3 water = mix(INDIGO, DEEP_SEA, deep);
    vec3 col = mix(mix(sky, water, sea), SUMI, 0.5);

    if (nearest > -1.0) {
        // Faint paper fibres combed across the sky.
        float fibre = noise(px * vec2(0.004, 0.09)) * (1.0 - smoothstep(1.0, 3.0, spread));
        sky = mix(sky, WASHI, fibre * 0.08);

        // The sea, cut in contours; key lines bolder, the lines nearest a
        // window lit in paper gold.
        if (sea > 0.0) {
            vec2 ln = contour(px + flow, a.x - drag);
            float width = mix(0.7, 1.3, ln.y) + spread * 0.5;
            float line = 1.0 - smoothstep(width * 0.5, width * 0.5 + 1.0, ln.x);
            float crestGlow = exp(-max(nearest, 0.0) / 46.0);
            vec3 ink = mix(mix(WAVE, FOAM_BLUE, 0.35 + 0.35 * ln.y), GOLD, crestGlow * 0.85);
            water = mix(water, ink, line * mix(0.55, 0.9, ln.y) * (0.45 + 0.55 * deep + crestGlow));
            water = mix(water, GOLD, foam(px) * 0.7);
        }
        vec3 world = fuji(px, mix(sky, water, sea));

        // Soft lacquer shadows under the windows.
        world = mix(world, LACQUER * 0.6, shadow * 0.55);
        world = mix(world, GOLD, lifted * 0.04);

        // Paper-gold breath round the focused window.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 50.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.4) : 0.0;
            world = mix(world, GOLD, exp(-max(fd, 0.0) / 14.0) * (0.13 + 0.14 * flare) * focusAlpha);
        }

        float clear = smoothstep(4.0, 14.0, nearest);
        world = mix(world, CARP, min(a.y, 1.0) * 0.55 * clear);
        world = mix(world, FOAM_BLUE, min(a.z + brush, 1.0) * 0.6 * clear);

        // Voice: the swell rises and a line of paper light runs along the foot.
        if (voice > 0.005) {
            float foot = resolution.y - px.y;
            world = mix(world, GOLD, exp(-foot / (20.0 + 50.0 * voice)) * voice * 0.35 * clear);
        }
        col = mix(world, col, inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float top = exp(-max(px.y - r.y, 0.0) / 80.0);
        col = mix(col, GOLD, (0.04 * glassStreak(px, r) + 0.03 * top) * o.alpha * inside);
    }

    float below;
    if (atBar(px, below)) {
        col = mix(col, LACQUER, 0.4 * step(below, 0.0));
        col = mix(col, WAVE, (1.0 - smoothstep(0.3, 1.1, abs(below))) * 0.8);
        col = mix(col, GOLD, (1.0 - smoothstep(0.3, 1.0, abs(below + 2.0))) * 0.10);
    }
    return vec4(col, 1.0);
}

// Each window's edge: lacquered wood. The sea just outside bends through
// its outer pixels, a fine lacquer hairline holds it at rest and gleams a
// little where it faces the light above, and the focused window wears one
// paper-gold hairline with a soft gold breath.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 16.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.5);
    vec3 outside = worldAt(px + n * 9.0).rgb;
    float gleam = max(-n.y, 0.0);

    float edge = glassSide(d, 4.0);
    vec3 bent = mix(outside, INDIGO, 0.25);
    vec3 tint = focus ? mix(GOLD, CARP, 0.2 * (1.0 - gleam)) : mix(HAIRLINE, WAVE * 1.6, 0.3 * gleam);
    float line = focus
        ? (1.0 - smoothstep(0.5, 1.5, abs(d - 0.7))) * 0.95
        : (1.0 - smoothstep(0.35, 1.1, abs(d - 0.5))) * 0.80;
    float glint = line * gleam * 0.18;
    float halo = focus ? exp(-max(d, 0.0) / 7.0) * step(0.0, d) * (0.14 + 0.16 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.6, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.6 * (1.0 - line) + tint * line + GOLD * glint + GOLD * halo;
    return vec4(min(col, vec3(a)), a);
}
