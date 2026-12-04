// omarchy-cinema contract 17
// Last Horizon: a plain of volcanic basalt at the last light. Far off, the
// horizon holds a band of rose-ash and dusty bronze under a sky going to
// violet-black, and the basalt's columns catch it faintly as it grazes them.
// Embers drift slowly up out of the plain and cool as they climb. The windows
// are panes of dark smoked glass standing on it: the horizon rims their
// edges, they cast their shadow forward over the stone, and moving one stirs
// the embers round it. Speaking breathes on the horizon and the embers.

const vec3 ROSE = vec3(0.71, 0.59, 0.565);   // #b59790, the stock accent
const vec3 BRONZE = vec3(0.86, 0.62, 0.44);  // the horizon at its warmest
const vec3 EMBER = vec3(1.0, 0.60, 0.38);
const vec3 DUSK = vec3(0.42, 0.37, 0.45);    // the stock violet, #6b5e73, lifted
const vec3 ASH = vec3(0.62, 0.58, 0.58);

float horizonY() {
    return resolution.y * 0.62;
}

// A spot `r` px across at distance `d`, its mean kept where the world is
// drawn coarse for the frost, so an ember never sparkles against it.
float spot(float d, float r) {
    float wide = max(r, spread);
    return exp(-d * d / (wide * wide)) * (r * r) / (wide * wide);
}

// One layer of embers: cells `cell` px across sliding up `rise` cells every
// `period` s (whole cells, so the hourly wrap never shows); in one cell of
// eight an ember sways as it climbs and flickers on its own six-second
// breath. `stir` pushes the field round a moving window.
float embers(vec2 px, float cell, float period, float rise, vec2 stir, float seed) {
    vec2 p = px + stir + vec2(0.0, cycle(period) * rise * cell);
    vec2 c = floor(p / cell);
    float h = hash(c + seed);
    if (h < 0.875) return 0.0;
    vec2 at = (c + 0.2 + 0.6 * vec2(hash(c + seed + 3.1), hash(c + seed + 7.7))) * cell;
    at.x += sin(p.y / (cell * 1.7) + h * 40.0) * cell * 0.15;
    float flicker = 0.55 + 0.45 * sin((cycle(6.0) + h * 13.0) * TAU);
    float r = 0.8 + 1.0 * hash(c + seed + 5.3);
    return (spot(length(p - at), r) + 0.12 * exp(-length(p - at) / (4.0 * r))) * flicker;
}

// The sky and the horizon's band of light, `above` px over the horizon; the
// band swells as you speak.
vec3 twilight(float above) {
    float up = clamp(above / horizonY(), 0.0, 1.0);
    vec3 sky = mix(DUSK * 0.16, background, smoothstep(0.0, 0.8, up));
    float band = exp(-max(above, 0.0) / (70.0 + 30.0 * voice)) * (0.55 + 0.35 * voice);
    float glow = exp(-max(above, 0.0) / 340.0) * 0.18;
    return sky + mix(BRONZE, ROSE, smoothstep(0.0, 120.0, above)) * (band + glow);
}

// The plain answering what happened lately, briefly: warm light at px.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.5) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // It leaves a ring of ash drifting out and thinning.
            float front = closingFront(px, e);
            if (front > 120.0) continue;
            a += ASH * exp(-front / 26.0) * 0.18 * swell(age, 0.15, 1.0);
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 540.0) continue;
        if (kind == OPEN) {
            // The horizon's light rises behind the new pane and settles on
            // its edge.
            if (age > 0.7) continue;
            a += BRONZE * exp(-openingFront(d, age) / 14.0) * 0.35 * swell(age, 0.15, 0.7);
        } else if (kind == LAND) {
            // It sets down and kicks up sparks: a warm swell at its foot, and
            // a ring of sparks flying out and dying.
            vec4 r = impulseRect(k);
            float foot = length((px - vec2(clamp(px.x, r.x, r.x + r.z), r.y + r.w)) * vec2(1.0, 1.8));
            float glow = (1.0 - smoothstep(0.0, 1.5, age)) * e.w;
            a += EMBER * exp(-foot / 70.0) * exp(-age * 2.5) * 0.5 * e.w;
            float front = abs(d - age * 300.0);
            float sparks = step(0.7, hash(floor(px / 6.0) + floor(age * 12.0)));
            a += EMBER * exp(-front / 10.0) * (0.25 + 1.2 * sparks) * exp(-age * 1.8) * 0.55 * glow;
        } else if (kind == FOCUS) {
            a += ROSE * 0.4 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    float horizon = horizonY();
    float above = horizon - px.y;

    // One pass over the panes: the one this point is under, how near any is,
    // the shadow each casts forward over the plain (longer as focus lifts
    // it), and how a moving one stirs the embers round it.
    Seen seen = UNSEEN;
    float shadow = 0.0, near = 0.0, stirred = 0.0;
    vec2 stir = vec2(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        near += exp(-d / 80.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 20.0 + 60.0 * w.lift, 24.0 + 40.0 * w.lift) * step(horizon, px.y));
        float speed = length(w.velocity);
        if (speed >= 40.0) {
            float k = wakeStrength(w, 1200.0) * exp(-d / 110.0);
            stir += w.velocity * 0.05 * k;
            stirred = max(stirred, k);
        }
    }
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    near = min(near, 1.0);

    vec3 col;
    vec3 light = vec3(0.0);
    if (above > 0.0) {
        col = twilight(above);
    } else {
        // The basalt: columns seen in perspective, their tops a faint
        // hexagonal paving whose cracks the horizon's grazing light leaves
        // dark, lit less the nearer the viewer. Toward the horizon a row of
        // columns is only a few px deep on screen, so the paving fades into
        // an even plain before its cracks could crowd (or the frost's
        // coarser pixels could beat against them).
        float below = -above;
        float depth = 120.0 * resolution.y / max(below, 0.5);
        vec2 floorAt = vec2((px.x - resolution.x * 0.5) * depth / resolution.y, depth) / 46.0;
        vec2 h = hexOffset(floorAt);
        float edge = 0.5 - length(h) * 1.15;
        float rowPx = 46.0 * below * below / (120.0 * resolution.y);
        float clear = smoothstep(5.0 + 2.0 * spread, 14.0 + 4.0 * spread, rowPx);
        float crack = mix(0.3, 1.0 - smoothstep(0.0, 0.08, edge), clear);
        float graze = exp(-below / 220.0);
        col = background * 0.9 + ROSE * graze * (0.05 * (1.0 - crack) + 0.02);
        col += BRONZE * exp(-below / 18.0) * 0.30 * (1.0 + 0.6 * voice);
        col *= 1.0 - 0.7 * shadow;
    }

    // The embers in two layers, the far small and slow, the near larger;
    // they rise out of the plain and cool as they climb.
    float height = clamp((horizon * 1.25 - px.y) / horizon, 0.0, 1.0);
    float cool = 1.0 - smoothstep(0.05, 0.85, height);
    float e = embers(px, 46.0, 120.0, 6.0, stir * 0.6, 1.0) * 0.7 + embers(px, 92.0, 60.0, 4.0, stir, 17.0);
    float breath = 1.0 + 0.6 * voice + 1.2 * stirred;
    vec3 ember = mix(ROSE * 0.6, EMBER, cool) * e * (0.25 + 0.75 * cool) * breath;
    light += ember * mix(1.0, 0.35, inside);

    // Warm air pools between the panes.
    light += ROSE * 0.03 * near * (1.0 - inside);

    light += answers(px) * mix(1.0, 0.55, inside);

    // Under the smoked glass: the horizon's warmth as a soft band where it
    // crosses the pane, and a dim streak that slides with it.
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        light += (BRONZE * 0.04 * exp(-abs(above) / 120.0) + ROSE * 0.018 * glassStreak(px, o.rect)) * o.alpha * inside;
    }

    // The bar's lower edge: a rose-ash hairline, like the horizon far off.
    float underBar;
    if (atBar(px, underBar)) {
        float line = 1.0 - smoothstep(0.3, 1.1, abs(underBar));
        light += ROSE * line * (0.38 + 0.3 * voice);
    }

    // A lens's falloff toward the corners.
    vec2 lens = px / resolution - 0.5;
    light *= 1.0 - 0.5 * dot(lens, lens);
    return vec4(col + (1.0 - exp(-light * 1.25)), 1.0);
}

// Each pane's edge (specs/depth.md, part 2): dark smoked glass rimmed by the
// last light. Its outer five pixels show the plain bent through it; one
// hairline traces it, rose-ash where it faces the horizon and brightest
// where it crosses it, dusk-dim elsewhere, and on the pane in hand rose-ash
// all round with a little warmth outside it. Embers or sparks passing behind
// the edge kindle it.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 22.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec4 r = w.rect;
    vec2 n = edgeNormal(px, r, w.rounding);
    float horizon = horizonY();
    vec3 behind = worldAt(px - n * 10.0).rgb;
    float passing = smoothstep(0.08, 0.35, behind.r - 0.5 * behind.b);
    float toward = clamp(dot(n, vec2(0.0, sign(horizon - (r.y + r.w * 0.5)))), 0.0, 1.0);
    float crossing = exp(-abs(px.y - horizon) / 90.0);
    float lit = max(0.35 * toward + 0.85 * crossing, focus ? 0.75 : 0.0);
    vec3 tint = mix(DUSK * 0.55, mix(ROSE, BRONZE, crossing * 0.6), lit);
    float hair = 1.0 - smoothstep(0.35, 1.25, abs(d - 0.5));
    float rim = min(hair * (0.6 + 0.4 * lit + 0.2 * w.lift) * (1.0 + 1.2 * passing), 1.0);
    float side = glassSide(d, 5.0);
    float halo = focus ? exp(-max(d, 0.0) / 8.0) * step(0.0, d) * 0.14 : 0.0;
    vec3 col = behind * 1.1 * side * 0.85 * (1.0 - hair) + tint * rim + ROSE * halo;
    float a = clamp(max(max(side * 0.85, rim), halo), 0.0, 1.0);
    return vec4(min(col, vec3(a)), a);
}
