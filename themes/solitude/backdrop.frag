// omarchy-cinema contract 17
// Solitude: a quiet wall of board-formed concrete under an overcast sky. The
// light is soft and comes from everywhere above, so the windows cast only a
// low diffuse shadow beneath them. Mist drifts along the wall, thicker near
// the ground, and rain trickles slowly down the slate in thin silver threads.
// Every window has the soft 6 px corners of stock Solitude and its border's
// mist-silver gradient at 45 degrees. A landing sends ripples out across the
// wet stone; speaking brings the rain on a little harder.

const vec3 MIST = vec3(0.79, 0.80, 0.80);   // #cacccc, overcast light
const vec3 SLATE = vec3(0.475, 0.506, 0.525); // #798186, the stock accent
const vec3 WET = vec3(0.62, 0.66, 0.69);

// A thin line `d` px off, `w` wide on screen, its mean taken over the
// world's coarser pixels for the frost, so the mean stays and nothing beats.
float thread(float d, float w) {
    float wide = max(w, spread);
    return (1.0 - smoothstep(0.0, wide, d)) * w / wide;
}

// The concrete: broad mottling, a slight tone to each poured board, and the
// faint seam where boards met, 180 px apart. -1 to 1, mostly near 0.
float concrete(vec2 px) {
    float mottle = noise(px / 260.0) * 0.6 + noise(px / 70.0 + 9.0) * 0.3 + noise(px / 17.0 + 3.0) * 0.1 - 0.5;
    float board = floor(px.y / 180.0);
    float tone = hash(vec2(board, 4.0)) - 0.5;
    float seam = thread(abs(px.y - (board + 1.0) * 180.0 + 0.5), 1.0) + thread(abs(px.y - board * 180.0 - 0.5), 1.0);
    return mottle * 1.2 + tone * 0.5 - seam * 0.9;
}

// Mist drifting along the wall: two layers sliding on slow circles, gathering
// toward the ground. 0 to 1.
float mist(vec2 px) {
    vec2 p = px / vec2(900.0, 380.0);
    float a = noise(p + orbit(600.0, 1.6));
    float b = noise(p * 2.1 + vec2(5.2, 1.3) - orbit(360.0, 1.1));
    float low = smoothstep(0.35, 1.0, px.y / resolution.y);
    return smoothstep(0.35, 0.9, a * 0.65 + b * 0.35) * (0.35 + 0.65 * low);
}

// Rain trickling down the slate: in one column of eleven in seven, a drop
// runs down once every 12 to 30 s, wobbling a little, its thread of water
// fading behind it; `wet` is the still trace older drops left. Speaking
// brings it on harder.
float rain(vec2 px, out float wet) {
    float col = floor(px.x / 11.0);
    float seed = hash(vec2(col, 7.0));
    wet = 0.0;
    if (seed < 0.86) return 0.0;
    float periods[6] = float[6](12.0, 15.0, 18.0, 20.0, 24.0, 30.0);
    float period = periods[int(hash(vec2(col, 3.0)) * 5.99)];
    float span = resolution.y + 400.0;
    float head = fract(cycle(period) + hash(vec2(col, 1.0))) * span - 200.0;
    float x = (col + 0.5) * 11.0 + sin(px.y * 0.013 + seed * 40.0) * 1.6;
    float across = abs(px.x - x);
    float behind = head - px.y;
    float trail = behind >= 0.0 ? exp(-behind / (90.0 + 160.0 * hash(vec2(col, 2.0)))) : 0.0;
    float drop = exp(-behind * behind / 18.0) * 1.6;
    wet = thread(across, 1.2) * 0.25;
    return thread(across, 1.0) * (trail + drop) * (1.0 + 1.5 * voice);
}

// The wall answering what happened lately, softly: silver light at px (x),
// and mist gathering or thinning (y).
vec2 answers(vec2 px) {
    vec2 a = vec2(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.6) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            // The mist it held thins away as a soft ring.
            float front = closingFront(px, e);
            if (front > 160.0) continue;
            a.y += exp(-front / 50.0) * 0.45 * swell(age, 0.15, 1.0);
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 560.0) continue;
        if (kind == OPEN) {
            // Mist condenses onto the new window's edge.
            if (age > 0.7) continue;
            a.y += exp(-openingFront(d, age) / 12.0) * 0.55 * swell(age, 0.15, 0.7);
        } else if (kind == LAND) {
            // Ripples out across the wet stone: three thin rings, each
            // a little behind and fainter than the last.
            float glow = (1.0 - smoothstep(0.0, 1.6, age)) * e.w;
            for (int j = 0; j < 3; j++) {
                float r = age * 300.0 - float(j) * 34.0;
                if (r <= 0.0) continue;
                a.x += glowLine(abs(d - r), 1.0, vec2(0.3, 6.0)) * 0.42 * exp(-r / 220.0) * (1.0 - 0.28 * float(j)) * glow;
            }
        } else if (kind == FOCUS) {
            a.x += 0.35 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    vec2 uv = px / resolution;

    // One pass over the windows: the one this point is under, the soft shadow
    // the overcast casts beneath each, the stone darkening a little in the
    // seams between them, and the mist a moving window draws after itself.
    Seen seen = UNSEEN;
    float shadow = 0.0, seam = 0.0, drawn = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        seam += exp(-max(w.d, 0.0) / 50.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 16.0 + 30.0 * w.lift, 34.0 + 30.0 * w.lift));
        float speed = length(w.velocity);
        if (speed >= 40.0 && w.d > 0.0 && edgeDistance(w) < 60.0 + speed * 0.2) {
            vec2 n = w.velocity / speed;
            vec4 r = w.rect;
            float ext = 0.5 * (abs(n.x) * r.z + abs(n.y) * r.w);
            float back = speed * 0.2;
            float along = clamp(dot(px - r.xy - r.zw * 0.5, -n) - ext, 0.0, back);
            float t = rectDistance(px + n * along, r, w.rounding);
            drawn = max(drawn, exp(-max(t, 0.0) / 26.0) * (1.0 - along / back) * wakeStrength(w, 1200.0));
        }
    }
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    seam = min(seam, 1.0) * (1.0 - inside);

    // The wall under an overcast sky: lighter toward the top, the concrete's
    // texture showing a little, darker in the shadows and the seams.
    float c = concrete(px);
    float overcast = 1.0 + 0.22 * (1.0 - uv.y);
    vec3 col = background * overcast * (1.0 + 0.16 * c) * (1.0 - 0.45 * shadow) * (1.0 - 0.18 * seam);

    vec2 a = answers(px);
    float wet;
    float r = rain(px, wet);
    float m = mist(px) * (1.0 + 0.6 * voice * smoothstep(0.6, 1.0, uv.y)) + a.y + 1.6 * drawn;

    // Mist, rain and answers are light over the stone; behind the glass they
    // soften to a little of themselves.
    float through = mix(1.0, 0.35, inside);
    vec3 light = MIST * m * 0.075 * through;
    light += WET * (r * 0.34 + wet * 0.1) * (1.0 - 0.5 * shadow) * through;
    light += MIST * a.x * mix(1.0, 0.55, inside);

    // The focused window's edge holds a little more of the overcast light.
    if (focusAlpha > 0.0 && inside < 1.0 && focusedIndex >= 0) {
        float fd = rectDistance(px, focused, window(px, focusedIndex).rounding);
        if (fd > -1.0 && fd < 100.0) light += MIST * exp(-max(fd, 0.0) / 18.0) * 0.05 * focusAlpha * (1.0 - inside);
    }

    // Under the glass only the sky's even light: a soft streak that slides
    // with the window, and a little more along its upper glass.
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 rr = o.rect;
        light += MIST * (0.018 * glassStreak(px, rr) + 0.018 * exp(-(px.y - rr.y) / 80.0)) * o.alpha * inside;
    }

    // The bar's lower edge: the border's gradient, slate to mist, as a fine
    // line, a little brighter while you speak.
    float below;
    if (atBar(px, below)) {
        float line = 1.0 - smoothstep(0.3, 1.1, abs(below));
        light += mix(SLATE, MIST, uv.x) * line * (0.32 + 0.3 * voice);
    }
    return vec4(col + (1.0 - exp(-light * 1.2)), 1.0);
}

// Each window's edge (specs/depth.md, part 2): a pane set into the concrete
// with soft 6 px corners. Its outer four pixels show the wall bent through
// the glass; one hairline traces it in stock Solitude's border gradient,
// slate to mist at 45 degrees, quiet on the others and clear on the window
// in hand, which holds a faint halo of mist. Light passing behind the edge,
// a ripple or a drop, catches the hairline.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 24.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec4 r = w.rect;
    vec2 n = edgeNormal(px, r, w.rounding);
    vec3 behind = worldAt(px + n * 10.0).rgb;
    float passing = smoothstep(0.12, 0.35, dot(behind, vec3(0.33)));
    float diag = clamp(dot(px - r.xy, vec2(0.7071)) / max(0.7071 * (r.z + r.w), 1.0), 0.0, 1.0);
    vec3 gradient = mix(SLATE, MIST, diag);
    vec3 tint = focus ? gradient : mix(vec3(0.15, 0.16, 0.17), gradient, 0.25 + 0.25 * w.lift);
    float hair = 1.0 - smoothstep(0.35, 1.25, abs(d - 0.5));
    float rim = min(hair * (focus ? 0.95 : 0.8) * (1.0 + 0.9 * passing), 1.0);
    float side = glassSide(d, 4.0);
    float halo = focus ? exp(-max(d, 0.0) / 9.0) * step(0.0, d) * 0.12 : 0.0;
    vec3 col = behind * 1.1 * side * 0.85 * (1.0 - hair) + tint * rim + MIST * halo;
    float a = clamp(max(max(side * 0.85, rim), halo), 0.0, 1.0);
    return vec4(min(col, vec3(a)), a);
}
