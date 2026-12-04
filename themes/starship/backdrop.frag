// omarchy-cinema contract 16
// Starship: a flight deck in orbit. Behind the titanium-charcoal glass the
// planet's limb curves across the lower screen, a hairline of atmosphere with
// the sun about to rise at one end of it, under a sky of a few still stars
// and the faint hairlines of orbits, one carrying a slow amber satellite.
// Round every window a telemetry arc cuts across its corners, as an orbit
// drawn round the window, amber round the focused one with a bead riding it.
// The sunrise lights the windows from the right; they cast their shadows down
// and to the left. No gauges, no readouts: the windows are the instruments
// (specs/depth.md).

const vec3 LIMB = vec3(0.65, 0.86, 0.94);
const vec3 TITANIUM = vec3(0.56, 0.56, 0.58);
const vec3 SUNRISE = vec3(1.0, 0.78, 0.48);

// The planet: its centre far below the screen and its radius.
vec3 planet() {
    float R = resolution.x * 1.9;
    return vec3(resolution.x * 0.42, resolution.y * 0.86 + R, R);
}

// A hairline `d` px away, its crisp core spread over the width each drawn
// pixel stands for (the frost's coarse world draws it as its even glow).
float hairline(float d, float w) {
    float s = max(w, spread);
    return (1.0 - smoothstep(0.0, s, abs(d))) * w / s;
}

// The distance from p (relative to an ellipse's centre) to the ellipse with
// semi-axes ab, near it.
float ellipse(vec2 p, vec2 ab) {
    vec2 q = p / ab;
    float f = length(q) - 1.0;
    return f * length(q) / max(length(q / ab), 1e-6);
}

// The telemetry arc round rect r: an ellipse through points `pad` px out from
// its corners, shown only where it passes within 70 px of the window, so it
// reads as an arc cutting across each corner. Its light at px, and with a
// bead riding it once every `period` seconds (bead 0 for none).
float telemetry(vec2 px, vec4 r, float pad, float edge, float period, float bead) {
    vec2 c = r.xy + r.zw * 0.5;
    vec2 ab = (r.zw * 0.5 + pad) * 1.41421356;
    vec2 p = px - c;
    float d = ellipse(p, ab);
    if (abs(d) > 14.0 || edge > 70.0) return 0.0;
    float show = 1.0 - smoothstep(20.0, 70.0, edge);
    float a = atan(p.y / ab.y, p.x / ab.x) / TAU;
    float riding = bead * exp(-abs(fract(a - cycle(period) + 0.5) - 0.5) * 60.0);
    return (hairline(d, 1.0) * (0.55 + 2.5 * riding) + 0.2 * exp(-abs(d) / 3.0) * riding) * show;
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
            // Departure: a hairline orbit spreads where the window was.
            float front = closingFront(px, e);
            if (front > 90.0) continue;
            light += mix(LIMB, TITANIUM, 0.4) * (hairline(front, 1.0) * 0.6 + 0.05 * exp(-front / 30.0)) * swell(age, 0.1, 1.1);
            continue;
        }
        vec4 rect = impulseRect(k);
        float d = rectDistance(px, rect, 0.0);
        float footY = rect.y + rect.w;
        if (kind == LAND) {
            // Touchdown: a hairline flashes out along the window's foot both
            // ways, with a little amber dust under it.
            if (age > 1.2) continue;
            float out_ = max(max(rect.x - px.x, px.x - rect.x - rect.z), 0.0);
            float run = 1.0 - smoothstep(0.0, 40.0 + age * 700.0, out_);
            float fade = (1.0 - smoothstep(0.0, 1.2, age)) * e.w;
            light += SUNRISE * hairline(px.y - footY - 3.0, 1.0) * run * fade * 0.9;
            light += accent * exp(-max(px.y - footY, 0.0) / 24.0) * step(footY, px.y) * run * fade * 0.25;
        } else if (kind == OPEN) {
            // Ignition: warm light under the window's foot, and a hairline
            // settling onto its edge.
            if (age > 0.8 || d < -2.0) continue;
            float glow = exp(-max(px.y - footY, 0.0) / 40.0) * step(footY - 2.0, px.y) * (1.0 - smoothstep(0.0, 60.0, max(rect.x - px.x, px.x - rect.x - rect.z)));
            light += accent * glow * 0.4 * swell(age, 0.1, 0.8);
            light += SUNRISE * hairline(openingFront(d, min(age, 0.7)), 1.0) * 0.6 * swell(age, 0.1, 0.7);
        } else if (kind == FOCUS) {
            if (d < 0.0) continue;
            light += accent * 0.35 * focusWarmth(d, e);
        }
    }
    return light;
}

vec4 backdrop(vec2 px) {
    vec3 pl = planet();
    vec2 toCentre = px - pl.xy;
    float alt = length(toCentre) - pl.z; // above the limb, px
    vec2 sunAt = pl.xy + normalize(vec2(0.2, -0.98)) * pl.z;

    // One pass over the windows: the nearest, the glass this point is behind,
    // the light pooled round them, their shadows cast down and left from the
    // sunrise, each one's telemetry arc (titanium; the focused one's is
    // amber, below), and a moving window's trajectory: a hairline back along
    // where it came from, from its trailing edge, with a little plume.
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0, arcs = 0.0, focusRounding = 0.0;
    vec3 trajectory = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 80.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(-0.55, 1.0), 16.0 + 30.0 * w.lift, 18.0 + 28.0 * w.lift));
        float edge = edgeDistance(w);
        if (w.i == focusedIndex) focusRounding = w.rounding;
        else if (edge > 0.0) arcs += telemetry(px, w.rect, 10.0, edge, 30.0, 0.0) * w.alpha;
        float speed = length(w.velocity);
        if (speed > 40.0 && w.d > 0.0) {
            float s = wakeStrength(w, 1400.0);
            vec2 dir = w.velocity / speed;
            vec2 c = w.rect.xy + w.rect.zw * 0.5;
            float ext = 0.5 * (abs(dir.x) * w.rect.z + abs(dir.y) * w.rect.w);
            vec2 from = c - dir * ext;
            vec2 to = from - w.velocity * 0.22;
            vec2 ab = to - from;
            float t = clamp(dot(px - from, ab) / max(dot(ab, ab), 1e-3), 0.0, 1.0);
            float dd = length(px - from - ab * t);
            trajectory += mix(SUNRISE, TITANIUM, t) * hairline(dd, 1.2) * (1.0 - t) * s;
            trajectory += accent * exp(-length(px - from) / 30.0) * 0.25 * s;
        }
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);

    vec3 light = vec3(0.0);
    float shade = 1.0 - 0.7 * shadow;
    if (alt > 0.0) {
        // Space: a few still stars, and the hairlines of two orbits round the
        // planet, the inner one carrying a satellite round every four minutes
        // (it crosses the screen in about thirty seconds).
        vec2 cell = floor(px / 90.0);
        float seed = hash(cell);
        vec2 star = (cell + 0.2 + 0.6 * vec2(hash(cell + 3.1), hash(cell + 7.7))) * 90.0;
        float twinkle = 0.75 + 0.25 * sin(cycle(12.0) * TAU + seed * 40.0);
        float r = 0.9 + spread;
        light += vec3(0.9, 0.93, 1.0) * step(0.9, seed) * exp(-length(px - star) / r) * 0.6 * twinkle * smoothstep(0.0, 80.0, alt) / (1.0 + 0.5 * spread);
        for (int k = 0; k < 2; k++) {
            // Each orbit tilted a little off the limb, its crown a third and
            // a fifth of the way down the screen.
            float b = pl.y - resolution.y * (0.36 - 0.16 * float(k));
            vec2 ab = vec2(b * (1.12 + 0.06 * float(k)), b);
            float tilt = 0.035 - 0.06 * float(k);
            vec2 p = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * toCentre;
            float d = ellipse(p, ab);
            light += mix(TITANIUM, LIMB, 0.3) * hairline(d, 1.0) * 0.16;
            if (k == 0) {
                float a = atan(p.y / ab.y, p.x / ab.x) / TAU;
                float sat = exp(-abs(fract(a - cycle(240.0) + 0.25) - 0.5) * 6000.0);
                light += accent * exp(-abs(d) / 1.6) * sat * 0.9;
            }
        }
        // The atmosphere: a hairline at the limb in a thin blue glow, warmed
        // to sunrise near where the sun is about to come up; your voice
        // brightens it.
        float sun = exp(-length(px - sunAt) / (resolution.x * 0.12));
        light += LIMB * (0.2 * exp(-alt / (10.0 + 8.0 * voice)) + 0.05 * exp(-alt / 80.0)) * (1.0 + 0.6 * voice);
        light += SUNRISE * sun * (0.3 * exp(-alt / 26.0) + 0.1 * exp(-alt / 160.0)) * (1.0 + 0.4 * voice);
    } else {
        // The night side, a little darker than the deck, with the sunrise
        // bleeding just over the limb.
        light += SUNRISE * 0.06 * exp(-length(px - sunAt) / 180.0);
    }
    light += mix(LIMB, vec3(1.0), 0.4) * hairline(alt, 1.0) * (0.5 + 0.5 * exp(-length(px - sunAt) / 500.0));
    light *= shade;

    // The telemetry arcs, and the focused window's, amber, with its bead.
    light += TITANIUM * arcs * 0.35;
    if (focusAlpha > 0.0) {
        float fd = rectDistance(px, focused, focusRounding);
        if (fd > 0.0) light += accent * telemetry(px, focused, 12.0, fd, 20.0, 1.0) * 0.8 * focusAlpha;
        float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.6) : 0.0;
        light += accent * exp(-max(fd, 0.0) / 22.0) * step(0.0, fd) * (0.1 + 0.35 * flare + 0.08 * voice) * focusAlpha;
    }

    // Light pooled in the seams, the trajectories and what happened lately.
    light += mix(TITANIUM, SUNRISE, 0.3) * near * (1.0 - inside) * 0.05;
    light += trajectory * (1.0 - inside);
    light += answers(px) * mix(1.0, 0.6, inside);

    // The glass catches the sunrise along its right side and a streak.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        vec4 r = o.rect;
        float right = exp(-(r.x + r.z - px.x) / 90.0);
        light += (SUNRISE * 0.04 * right + vec3(0.04) * glassStreak(px, r)) * o.alpha;
    }

    // The bar rests on a titanium hairline.
    float below;
    if (atBar(px, below)) {
        light += TITANIUM * hairline(below, 1.0) * 0.5 + TITANIUM * 0.03 * step(below, 0.0);
    }

    vec2 lens = px / resolution - 0.5;
    light *= 1.0 - 0.5 * dot(lens, lens);
    vec3 deck = background * (alt > 0.0 ? 1.0 : 0.8) * (1.0 - 0.45 * shadow);
    return vec4(deck + (1.0 - exp(-light * 1.25)), 1.0);
}

// Each window's edge (specs/depth.md, part 2): a machined titanium bevel. The
// light from above and the sunrise to the right catch its upper and right
// rims; its lower and left rims fall into shade; the glass bends the orbit
// through its outer pixels. The focused window's rim is instrument amber.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 16.0) return vec4(0.0);
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    bool focus = w.i == focusedIndex;
    float lit = clamp(0.5 + 0.35 * n.x - 0.45 * n.y, 0.0, 1.0);
    vec3 behind = d < 8.0 ? worldAt(px - n * 7.0).rgb : background;
    float side = glassSide(d, 5.0);
    float rim = 1.0 - smoothstep(0.6, 1.6, abs(d - 0.5));
    vec3 bevel = mix(vec3(0.16, 0.16, 0.17), vec3(0.62, 0.62, 0.65), lit);
    vec3 tint = focus ? mix(accent * 0.75, SUNRISE, lit * 0.6) * (0.9 + 0.25 * w.lift) : bevel;
    float bloom = focus ? exp(-max(d, 0.0) / 7.0) * step(0.0, d) * 0.22 * (0.8 + 0.4 * w.lift) : 0.0;
    vec3 col = behind * 1.1 * side * 0.85 + tint * rim + accent * bloom;
    float a = clamp(max(max(side * 0.85, rim), bloom), 0.0, 1.0);
    return vec4(col, a);
}
