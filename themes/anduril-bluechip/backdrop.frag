// omarchy-cinema contract 16
// Anduril Bluechip: precision defense hardware. A face of matte carbon
// twill, and in it a disciplined micro-grid of points 24 px apart that holds
// almost dark while nothing happens. It wakes only where something does:
// round the window in hand, in the path a moving window sweeps, and in the
// square wavefronts a window sends out as it opens, lands or closes, each in
// tactical cobalt, then settles back to calm. Windows are edge-lit: warm
// tungsten-titanium light runs along the edges facing the light, and the
// window in hand is cobalt, its corners cut at 45 degrees in light. No text,
// no readouts: the windows are the only instruments.

const vec3 TUNGSTEN = vec3(0.84, 0.83, 0.80); // #d6d4cd, the stock foreground
const vec3 COBALT = vec3(0.24, 0.48, 1.0);    // #3d7bff, the stock accent
const vec2 TO_LIGHT = vec2(-0.3714, -0.9285); // up, a little to the left
const float PITCH = 24.0;

// Chebyshev distance from px to a rect's edge, negative inside: a square
// front, as a precise machine sends one.
float square(vec2 px, vec4 r) {
    vec2 q = abs(px - r.xy - r.zw * 0.5) - r.zw * 0.5;
    return max(q.x, q.y);
}

// Carbon twill, -0.5 to 0.5: tows 8 px wide woven two over two under, each
// catching the light along its length, so the weave reads as a fine
// diagonal sheen. Drawn coarse for the frost, a pixel takes the mean of
// many tows, so the weave fades with the spread.
float twill(vec2 px) {
    vec2 u = px / 8.0;
    vec2 c = floor(u), f = fract(u);
    bool across = mod(c.x + c.y, 4.0) < 2.0;
    float t = across ? f.y : f.x;
    float sheen = sin(t * 3.14159) * (across ? 0.55 : 0.25) - 0.25;
    return sheen / (1.0 + 0.6 * spread);
}

// The micro-grid's point nearest px: 1 on it. A point is 0.9 px across on
// screen; drawn coarse, it widens to the spread and dims to keep its mean.
float gridPoint(vec2 px) {
    vec2 q = px - (floor(px / PITCH) + 0.5) * PITCH;
    float r = 0.9, wide = max(r, 0.6 * spread);
    return exp(-dot(q, q) / (wide * wide)) * (r * r) / (wide * wide);
}

// What happened lately, briefly: how much it wakes the grid at px (x), and
// the cobalt light of its square fronts (y).
vec2 answers(vec2 px) {
    vec2 a = vec2(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.3) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // One square front runs out from where it was and is gone.
            float front = abs(square(px, vec4(e.xy, 0.0, 0.0)) - 30.0 - age * 280.0);
            if (front > 80.0) continue;
            float glow = swell(age, 0.08, 0.9);
            a.x += exp(-front / 26.0) * 0.8 * glow;
            a.y += glowLine(front, 0.9, vec2(0.2, 5.0)) * 0.3 * glow;
            continue;
        }
        vec4 r = impulseRect(k);
        float d = square(px, r);
        if (d < 0.0 || d > 520.0) continue;
        if (kind == OPEN) {
            // The grid draws in on the new window, a square front closing
            // onto its edge.
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            float glow = swell(age, 0.12, 0.7);
            a.x += exp(-on / 18.0) * 0.9 * glow;
            a.y += glowLine(on, 0.9, vec2(0.2, 5.0)) * 0.4 * glow;
        } else if (kind == LAND) {
            // Set down: a square front runs out, waking the grid as it
            // passes, and the grid nearest the window holds lit a moment.
            float f = abs(d - age * 420.0);
            float glow = (1.0 - smoothstep(0.0, 1.3, age)) * exp(-age * 1.4) * e.w;
            a.x += (exp(-f / 30.0) * 1.4 + exp(-d / 40.0) * exp(-age * 3.0)) * glow;
            a.y += glowLine(f, 0.9, vec2(0.2, 5.0)) * 0.35 * glow;
        } else if (kind == FOCUS) {
            a.x += 1.2 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    // One pass over the windows: the one this point is under, the crisp
    // shadow each casts away from the light, and the grid a moving window
    // wakes in the path it sweeps over its last 0.2 s.
    Seen seen = UNSEEN;
    float shadow = 0.0, swept = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        shadow = max(shadow, windowShadow(px, w, -TO_LIGHT, 8.0 + 18.0 * w.lift, 8.0 + 18.0 * w.lift));
        float speed = length(w.velocity);
        if (speed >= 40.0 && w.d > 0.0 && edgeDistance(w) < 60.0 + speed * 0.2) {
            vec2 n = w.velocity / speed;
            vec4 r = w.rect;
            float ext = 0.5 * (abs(n.x) * r.z + abs(n.y) * r.w);
            float back = speed * 0.2;
            float along = clamp(dot(px - r.xy - r.zw * 0.5, -n) - ext, 0.0, back);
            float t = rectDistance(px + n * along, r, w.rounding);
            swept = max(swept, exp(-max(t, 0.0) / 40.0) * (1.0 - along / back) * wakeStrength(w, 1200.0));
        }
    }
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);

    // How awake the grid is here: round the window in hand, in a moving
    // window's path, and wherever an answer passes; near the bar while you
    // speak.
    float awake = swept * 2.0;
    if (focusAlpha > 0.0 && focusedIndex >= 0) {
        float fd = square(px, focused);
        if (fd > 0.0 && fd < 400.0) awake += exp(-fd / 120.0) * 0.6 * focusAlpha;
    }
    vec2 a = answers(px);
    awake += a.x;
    float barDistance = px.y - reserved.x;
    awake += voice * exp(-max(barDistance, 0.0) / 160.0) * 0.8;

    // The carbon face, its twill catching the light, darker in the shadows.
    // A broad band of tungsten light crosses it once every three minutes, as
    // a lamp's reflection slides over a turned plate: the weave shows most
    // inside it, and the face lifts a little.
    float across = dot(px / resolution, vec2(0.8, 0.6)) - cycle(180.0) * 2.6 + 0.8;
    float band = exp(-across * across / 0.03);
    vec3 col = background * (1.0 + (0.22 + 0.5 * band) * twill(px)) * (1.0 - 0.55 * shadow);
    col += TUNGSTEN * 0.012 * band * (1.0 - 0.55 * shadow);

    // The grid: tungsten at rest, barely there, turning cobalt and bright
    // as it wakes. Faint major lines every eight points keep the measure.
    vec3 light = vec3(0.0);
    float p = gridPoint(px);
    float calm = 0.05 + 0.04 * (1.0 - smoothstep(0.0, 1.0, awake));
    light += mix(TUNGSTEN, COBALT, smoothstep(0.0, 0.5, awake)) * p * (calm + 1.6 * min(awake, 1.5)) * (1.0 - 0.6 * shadow);
    vec2 major = abs(px - (floor(px / (PITCH * 8.0)) + 0.5) * PITCH * 8.0);
    float lines = max(1.0 - smoothstep(0.0, max(0.6, spread), major.x), 1.0 - smoothstep(0.0, max(0.6, spread), major.y)) / max(1.0, spread / 0.6);
    light += mix(TUNGSTEN, COBALT, smoothstep(0.0, 0.5, awake)) * lines * (0.012 + 0.08 * min(awake, 1.0));
    light += COBALT * a.y;

    // Behind the glass the grid and fronts show at a third.
    light *= mix(1.0, 0.33, inside);

    // Under the glass: a cool streak that slides with the window, and the
    // tungsten edge light's spill along its upper glass.
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        light += (TUNGSTEN * 0.02 * exp(-(px.y - r.y) / 60.0) + COBALT * 0.012 * glassStreak(px, r)) * o.alpha * inside;
    }

    // The bar's lower edge: a tungsten hairline, cobalt as you speak.
    float below;
    if (atBar(px, below)) {
        float line = 1.0 - smoothstep(0.3, 1.1, abs(below));
        light += mix(TUNGSTEN * 0.5, COBALT, voice) * line * (0.6 + 0.5 * voice);
    }
    return vec4(col + (1.0 - exp(-light * 1.3)), 1.0);
}

// Each window's edge (specs/depth.md, part 2): edge-lit hardware. Its outer
// three pixels show the carbon bent through it; one hairline traces it in
// warm tungsten-titanium, brightest on the edges facing the light. On the
// window in hand the hairline is tactical cobalt, and each corner is cut
// at 45 degrees in light, 6 px off the corner. A front or a lit grid passing
// behind the edge brightens it.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 20.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec4 r = w.rect;
    vec2 n = edgeNormal(px, r, w.rounding);
    vec3 behind = worldAt(px + n * 8.0).rgb;
    float passing = smoothstep(0.06, 0.3, behind.b - 0.4 * behind.r);
    float facing = 0.5 + 0.5 * dot(n, TO_LIGHT);
    vec3 tint = focus ? COBALT : TUNGSTEN * (0.30 + 0.45 * facing);
    float hair = 1.0 - smoothstep(0.35, 1.2, abs(d - 0.5));
    float rim = min(hair * (focus ? 1.0 : 0.75 + 0.2 * w.lift) * (1.0 + 1.0 * passing), 1.0);
    // The cut corners: a 12 px stroke across each corner at 45 degrees.
    float cut = 0.0;
    if (focus) {
        vec2 q = abs(px - r.xy - r.zw * 0.5) - r.zw * 0.5;
        float diag = abs(q.x + q.y - 6.0) * 0.7071;
        float span = abs(q.x - q.y) * 0.7071;
        cut = (1.0 - smoothstep(0.4, 1.2, diag)) * (1.0 - smoothstep(6.0, 7.5, span)) * step(0.0, max(q.x, q.y));
    }
    float side = glassSide(d, 3.0);
    vec3 col = behind * 1.15 * side * 0.85 * (1.0 - hair) + tint * rim + mix(COBALT, vec3(1.0), 0.25) * cut;
    float a = clamp(max(max(side * 0.85, rim), cut), 0.0, 1.0);
    return vec4(min(col, vec3(a)), a);
}
