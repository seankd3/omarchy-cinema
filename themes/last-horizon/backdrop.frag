// omarchy-cinema contract 17
// Last Horizon: Omarchy's own Last Horizon wallpapers (the wide eyes, the
// blink, the bokeh, the new horizon) kept as they are, moody and rose-ash,
// brought alive. The picture breathes a percent nearer and back every 60 s
// and leans toward the window in hand, and dust and embers drift slowly up
// through it, cooling as they climb. The windows are panes of dark smoked
// glass standing in it: the last light of a twilight horizon rims their
// tops, a sheen sliding along each top every 30 s, they cast their shadow
// down over the picture, and moving one stirs the motes round it. Speaking
// breathes on the rims and the embers.

const vec3 ROSE = vec3(0.71, 0.59, 0.565);   // #b59790, the stock accent
const vec3 BRONZE = vec3(0.86, 0.62, 0.44);  // twilight at its warmest
const vec3 EMBER = vec3(1.0, 0.60, 0.38);
const vec3 DUSK = vec3(0.42, 0.37, 0.45);    // the stock violet, #6b5e73, lifted
const vec3 ASH = vec3(0.62, 0.58, 0.58);

// The wallpaper, alive: drawn 0.5% to 1.5% nearer, breathing every 60 s, and
// leaning toward the focused window within the margin that leaves, so its
// edge never shows.
vec3 wall(vec2 px) {
    float zoom = 1.01 + 0.005 * sin(cycle(60.0) * TAU);
    vec2 mid = resolution * 0.5;
    vec2 toward = (focused.xy + focused.zw * 0.5 - mid) / mid * focusAlpha;
    return wallpaperAt(mid + (px - mid) / zoom + toward * mid * (1.0 - 1.0 / zoom) * 0.8);
}

// A spot `r` px across at distance `d`, its mean kept where the world is
// drawn coarse for the frost, so a mote never sparkles against it.
float spot(float d, float r) {
    float wide = max(r, spread);
    return exp(-d * d / (wide * wide)) * (r * r) / (wide * wide);
}

// One layer of motes: cells `cell` px across sliding up `rise` cells every
// `period` s (whole cells, so the hourly wrap never shows); in one cell of
// eight a mote sways as it climbs and flickers on its own six-second
// breath. `stir` pushes the field round a moving window.
float motes(vec2 px, float cell, float period, float rise, vec2 stir, float seed) {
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

// The twilight rim on window w's top at px: a thin warm line of light
// standing just above its top edge, brightest where a sheen slides along it
// once every 30 s, fading round its upper corners.
float rim(vec2 px, Window w) {
    vec4 r = w.rect;
    float above = r.y - px.y;
    if (above < -1.0 || above > 40.0) return 0.0;
    float beyond = max(max(r.x - px.x, px.x - r.x - r.z), 0.0);
    float along = (px.x - r.x) / max(r.z, 1.0);
    float sheen = exp(-pow(fract(along * 0.6 - cycle(30.0) + float(w.i) * 0.37) - 0.5, 2.0) * 30.0);
    return exp(-max(above, 0.0) / 7.0) * exp(-beyond / 10.0) * (0.45 + 0.55 * sheen) * w.alpha;
}

// The picture answering what happened lately, briefly: warm light at px.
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
            // Twilight rises behind the new pane and settles on its edge.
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
    // One pass over the panes: the one this point is under, the shadow each
    // casts down over the picture (longer as focus lifts it), the twilight
    // on its top, and how a moving one stirs the motes round it.
    Seen seen = UNSEEN;
    float shadow = 0.0, rims = 0.0, stirred = 0.0;
    vec2 stir = vec2(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 20.0 + 50.0 * w.lift, 24.0 + 36.0 * w.lift));
        rims += rim(px, w) * (w.i == focusedIndex ? 1.0 + 0.6 * voice : 0.55 + 0.25 * w.lift);
        float speed = length(w.velocity);
        if (speed >= 40.0) {
            float k = wakeStrength(w, 1200.0) * exp(-max(w.d, 0.0) / 110.0);
            stir += w.velocity * 0.05 * k;
            stirred = max(stirred, k);
        }
    }
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);

    vec3 col = wall(px) * (1.0 - 0.6 * shadow);

    // The motes in two layers, the far small and slow, the near larger; they
    // rise from the bottom of the screen as embers and cool to rose-ash dust
    // as they climb.
    float cool = smoothstep(0.15, 1.0, px.y / resolution.y);
    float e = motes(px, 46.0, 120.0, 6.0, stir * 0.6, 1.0) * 0.7 + motes(px, 92.0, 60.0, 4.0, stir, 17.0);
    float breath = 1.0 + 0.6 * voice + 1.2 * stirred;
    vec3 light = mix(ROSE * 0.6, EMBER, cool) * e * (0.2 + 0.5 * cool) * breath * mix(1.0, 0.35, inside);

    // Twilight on the panes' tops, rose-ash warming to bronze.
    light += mix(ROSE, BRONZE, 0.4) * rims * 0.5 * (1.0 - inside);

    light += answers(px) * mix(1.0, 0.55, inside);

    // Under the smoked glass: the twilight's warmth along its top, and a dim
    // streak that slides with it.
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        light += (BRONZE * 0.035 * exp(-(px.y - o.rect.y) / 90.0) + ROSE * 0.018 * glassStreak(px, o.rect)) * o.alpha * inside;
    }

    // The bar's lower edge: a rose-ash hairline, like a horizon far off.
    float underBar;
    if (atBar(px, underBar)) {
        float line = 1.0 - smoothstep(0.3, 1.1, abs(underBar));
        light += ROSE * line * (0.38 + 0.3 * voice);
    }

    // A lens's falloff toward the corners.
    vec2 lens = px / resolution - 0.5;
    float fall = 1.0 - 0.4 * dot(lens, lens);
    return vec4(1.0 - (1.0 - col * fall) * exp(-light * fall * 1.25), 1.0);
}

// Each pane's edge (specs/depth.md, part 2): dark smoked glass rimmed by the
// last light. Its outer five pixels show the picture bent through it; one
// hairline traces it, rose-ash to bronze along its top where the twilight
// catches it, dusk-dim down its sides and below, and on the pane in hand
// rose-ash all round with a little warmth outside it. Embers or sparks
// passing behind the edge kindle it.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 22.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    vec3 behind = worldAt(px - n * 10.0).rgb;
    float passing = smoothstep(0.08, 0.35, behind.r - 0.5 * behind.b);
    float top = clamp(-n.y, 0.0, 1.0);
    float lit = max(0.9 * top, focus ? 0.75 : 0.0);
    vec3 tint = mix(DUSK * 0.55, mix(ROSE, BRONZE, 0.5 * top), lit);
    float hair = 1.0 - smoothstep(0.35, 1.25, abs(d - 0.5));
    float rim = min(hair * (0.6 + 0.4 * lit + 0.2 * w.lift) * (1.0 + 0.8 * passing), 1.0);
    float side = glassSide(d, 5.0);
    float halo = focus ? exp(-max(d, 0.0) / 8.0) * step(0.0, d) * 0.14 * (1.0 + 0.5 * voice) : 0.0;
    vec3 col = behind * 1.1 * side * 0.85 * (1.0 - hair) + tint * rim + ROSE * halo;
    float a = clamp(max(max(side * 0.85, rim), halo), 0.0, 1.0);
    return vec4(min(col, vec3(a)), a);
}
