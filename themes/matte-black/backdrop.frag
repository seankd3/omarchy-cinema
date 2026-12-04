// omarchy-cinema contract 17
// Matte Black: anodized stealth charcoal. One plate of bead-blasted,
// black-anodized aluminium under a long soft light that sways across it and
// back every four minutes. The windows are machined panels resting on it:
// each casts a short shadow away from the light and catches a steel glint on
// the chamfer that faces it, and the one in hand is traced in warm industrial
// safety amber. Lifting or dragging a panel lifts the sheen round it; a
// landing rings the plate once. Nothing else moves.

const vec2 TO_LIGHT = vec2(-0.5812, -0.8137); // the soft-box, up and to the left
const vec3 STEEL = vec3(0.80, 0.81, 0.83);
const vec3 HOT = vec3(1.0, 0.78, 0.42); // amber run hot, where light is brightest

// Bead blasting: a fine even tooth about a pixel and a half across, -0.5 to
// 0.5. Drawn coarse for the frost a pixel takes the mean of many beads, so
// the tooth fades with spread instead of beating against it.
float grain(vec2 px) {
    float n = noise(px * 0.66) + 0.5 * noise(px * 1.31 + 17.0) - 0.75;
    return n / (1.0 + 0.9 * spread);
}

// The soft-box's reflection on matte metal: a broad band of light lying
// across the plate, swaying every four minutes; `lean` slides it after a
// dragged panel.
float sheen(vec2 px, float lean) {
    vec2 uv = px / resolution - 0.5;
    float across = dot(uv, vec2(0.86, 0.51));
    float centre = 0.30 * sin(cycle(240.0) * TAU) + lean;
    float x = across - centre;
    return 0.75 * exp(-x * x / 0.045) + 0.25 * exp(-x * x / 0.004);
}

// The plate answering what happened lately, briefly: steel light (x), amber
// light (y), and how far it dims, as a dent in the sheen (z).
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.4) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // The panel lifts away: a soft dent spreads where it sat, edged
            // by a faint amber ring.
            float front = closingFront(px, e);
            if (front > 140.0) continue;
            float glow = swell(age, 0.1, 0.9);
            a.z += exp(-front / 45.0) * 0.35 * glow;
            a.y += glowLine(front, 1.0) * 0.22 * glow;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 520.0) continue;
        if (kind == OPEN) {
            // A precision line settles onto the new panel's edge.
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            a.y += glowLine(on, 1.0) * 0.55 * swell(age, 0.12, 0.7);
        } else if (kind == LAND) {
            // The plate rings once: a broad steel swell runs out from the
            // panel, and its edge sparks amber where it met the plate.
            float f = d - age * 520.0;
            float glow = (1.0 - smoothstep(0.0, 1.4, age)) * exp(-age * 1.8) * e.w;
            a.x += (exp(-abs(f) / 34.0) * 0.32 + exp(-abs(f) / 120.0) * 0.1) * glow;
            a.y += exp(-d / 9.0) * exp(-age * 5.0) * 1.1 * e.w;
        } else if (kind == FOCUS) {
            a.y += 0.35 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    float lean = focusVelocity().x * 0.00004;
    float g = grain(px);

    // One pass over the panels: which one this point is under, how near any
    // is, how lifted the nearest are (the sheen gathers under a lifted
    // panel), the shadow they cast away from the light, and the warm wake a
    // dragged panel leaves, like heat off a cut, four of its last 0.12 s.
    Seen seen = UNSEEN;
    float shadow = 0.0, lifted = 0.0, near = 0.0;
    vec3 wake = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        near += exp(-d / 60.0) * w.alpha;
        lifted = max(lifted, (0.35 + 0.65 * w.lift) * exp(-d / 110.0) * w.alpha);
        shadow = max(shadow, windowShadow(px, w, -TO_LIGHT, 10.0 + 22.0 * w.lift, 12.0 + 30.0 * w.lift));
        float speed = length(w.velocity);
        if (speed >= 40.0 && w.d > 0.0 && edgeDistance(w) < 40.0 + speed * 0.15) {
            // The panel swept back over its last 0.15 s: px slid forward
            // along the motion by up to that far meets the panel.
            vec2 n = w.velocity / speed;
            vec4 r = w.rect;
            float ext = 0.5 * (abs(n.x) * r.z + abs(n.y) * r.w);
            float reachBack = speed * 0.15;
            float along = clamp(dot(px - r.xy - r.zw * 0.5, -n) - ext, 0.0, reachBack);
            float t = rectDistance(px + n * along, r, w.rounding);
            float fade = 1.0 - along / reachBack;
            vec3 tint = w.i == focusedIndex ? accent : STEEL * 0.6;
            wake += tint * exp(-max(t, 0.0) / 9.0) * fade * fade * 0.4 * wakeStrength(w, 1400.0);
        }
    }
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    near = min(near, 1.0);

    vec3 a = answers(px);
    float dent = min(a.z, 0.8);

    // The plate: charcoal with its tooth, the soft-box's sheen raised by
    // lifted panels and dimmed in their shadow and in a dent, the tooth
    // showing most where the light is, as it does on bead-blasted metal.
    float s = sheen(px, lean) * (1.0 + 0.9 * lifted) * (1.0 - dent);
    float shade = 1.0 - 0.6 * shadow;
    vec3 col = background * (1.0 + 0.10 * g) * shade;
    vec3 light = STEEL * s * (0.045 + 0.03 * g) * shade;
    light += STEEL * 0.025 * near * (1.0 - inside) * shade;

    // The focused panel's precision glow, warm and close to its edge, as
    // present as the focus and a little brighter while you dictate.
    if (focusAlpha > 0.0 && inside < 1.0) {
        float fd = rectDistance(px, focused, focusedIndex >= 0 ? window(px, focusedIndex).rounding : 0.0);
        if (fd > -1.0 && fd < 120.0)
            light += accent * exp(-max(fd, 0.0) / 16.0) * 0.10 * (1.0 + 0.8 * voice) * focusAlpha * (1.0 - inside);
    }

    // The answers and wakes read through the glass at half strength.
    float through = mix(1.0, 0.5, inside);
    light += (STEEL * a.x + accent * a.y + wake) * through;

    // Under the glass only an even satin shows: a soft steel streak that
    // slides with the panel and a cool line of light along its upper glass.
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float top = exp(-(px.y - r.y) / 70.0);
        light += STEEL * (0.022 * glassStreak(px, r) + 0.02 * top) * o.alpha * inside;
    }

    // The bar sits in a milled slot: a dark groove under it, then a fine
    // amber safety line, and the line warms along its length as you speak.
    float below;
    if (atBar(px, below)) {
        col *= 1.0 - 0.45 * exp(-max(below, 0.0) / 3.0) * step(0.0, below);
        float line = 1.0 - smoothstep(0.3, 1.1, abs(below));
        float swayX = 0.5 + 0.5 * sin(cycle(20.0) * TAU);
        float warm = exp(-abs(px.x / resolution.x - swayX) * 3.0);
        light += accent * line * (0.30 + 0.20 * warm + 0.9 * voice);
        light += accent * exp(-abs(below) / 10.0) * 0.06 * voice;
    }

    // A lens's falloff: the corners rest darker.
    vec2 lens = px / resolution - 0.5;
    light *= 1.0 - 0.5 * dot(lens, lens);
    return vec4(col + (1.0 - exp(-light * 1.25)), 1.0);
}

// Each panel's edge (specs/depth.md, part 2): a machined chamfer. The world
// bends through its outer four pixels; one crisp hairline traces it, steel
// on the side facing the light and graphite on the far side; on the panel in
// hand that hairline is safety amber, running hot where it turns a corner,
// with a close warm glow outside it. Light passing behind the edge, a ring
// or a spark, catches it.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 26.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec4 r = w.rect;
    vec2 n = edgeNormal(px, r, w.rounding);
    float facing = 0.5 + 0.5 * dot(n, TO_LIGHT);
    vec3 behind = worldAt(px - n * 8.0).rgb;
    float passing = smoothstep(0.10, 0.4, max(behind.r, behind.g));
    // How close to a corner, along the edge: 1 at the corner.
    vec2 q = abs(px - r.xy - r.zw * 0.5) - r.zw * 0.5;
    float corner = exp(-max(-max(q.x, q.y), 0.0) / 6.0) * exp(-max(-min(q.x, q.y), 0.0) / 22.0);
    vec3 tint = focus ? mix(accent, HOT, 0.35 * corner) : mix(vec3(0.17), STEEL * 0.55, facing);
    float hair = 1.0 - smoothstep(0.35, 1.25, abs(d - 0.5));
    float rim = min(hair * (focus ? 0.85 + 0.15 * corner : 0.55 + 0.25 * w.lift) * (1.0 + 1.2 * passing), 1.0);
    float side = glassSide(d, 4.0);
    float halo = focus ? exp(-max(d, 0.0) / 6.0) * step(0.0, d) * 0.22 * (1.0 + 0.6 * voice) : 0.0;
    vec3 col = behind * 1.1 * side * 0.85 * (1.0 - hair) + tint * rim + accent * halo;
    float a = clamp(max(max(side * 0.85, rim), halo), 0.0, 1.0);
    return vec4(min(col, vec3(a)), a);
}
