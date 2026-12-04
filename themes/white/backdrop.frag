// omarchy-cinema contract 16
// White: a gallery in daylight. Sheets of white paper lie in wide
// concentric arcs, each lifting off the next with a soft paper shadow, and
// skylight caustics drift slowly over them. Windows are matte glass plates
// hung in front: a contact shadow and a long soft one, deeper for the
// focused plate, lagging behind a dragged plate as a held object's would.
// Opening sets a plate down onto its shadow, closing leaves a soft fold of
// shade, a landing presses a ripple through the paper arcs, and dictation
// opens the skylight. No colour anywhere: focus is a graphite hairline and
// a deeper lift.

const vec3 WHITE = vec3(1.0);
const vec3 WALL = vec3(0.955);
const vec3 PAPER = vec3(0.985);
const vec3 HAIRLINE = vec3(0.80);
const vec3 GRAPHITE = vec3(0.18);
const vec3 SHADE = vec3(0.80, 0.80, 0.815);
const vec2 LIGHT = vec2(-0.30, -0.95);

float fineness() {
    return 1.0 - smoothstep(0.8, 3.0, spread);
}

// The paper arcs at px, pressed outward by `press` (in arcs): each sheet a
// little greyer toward its outer edge, shading the start of the next.
vec3 arcs(vec2 px, float press) {
    vec2 centre = vec2(-0.18, 1.28) * resolution;
    float spacing = 0.11 * resolution.x;
    float u = length(px - centre) / spacing + 0.25 * sin(cycle(180.0) * TAU) + press;
    float f = fract(u);
    float onto = f * spacing;
    vec3 col = mix(PAPER, WALL, f * 0.8);
    col *= 1.0 - 0.075 * exp(-onto / 26.0);
    col = mix(col, WHITE, exp(-(spacing - onto) / (1.4 + spread)) * 0.7);
    return col;
}

// Daylight through a skylight: soft caustic lines drifting over the arcs,
// brightest in a pool toward the top right, wider while dictating.
float skylight(vec2 px) {
    vec2 uv = px / resolution;
    vec2 p = px * 0.0075 + orbit(120.0, 0.6);
    for (int i = 0; i < 3; i++) {
        p += 0.55 * vec2(sin(p.y * 1.3 + cycle(60.0) * TAU), cos(p.x * 1.1 - cycle(90.0) * TAU));
    }
    float lines = pow(1.0 - abs(sin(p.x) * sin(p.y)), 10.0);
    float pool = exp(-dot(uv - vec2(0.72, 0.18), uv - vec2(0.72, 0.18)) * (5.0 - 3.0 * voice));
    return lines * pool * (0.55 + 0.6 * voice);
}

// Brief answers: x shade, y light, z the arcs' press.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        float age = e.z;
        if (age > 1.6) break;
        int kind = impulseKinds[k];
        if (kind == CLOSE) {
            if (age > 1.0) continue;
            float front = closingFront(px, e);
            if (front > 120.0) continue;
            float g = swell(age, 0.1, 1.0);
            a.x += exp(-front / 22.0) * 0.30 * g;
            a.y += exp(-front / 60.0) * 0.25 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 560.0) continue;
        if (kind == OPEN) {
            if (age > 0.7) continue;
            float on = openingFront(d, age);
            a.x += exp(-on / 14.0) * 0.32 * swell(age, 0.12, 0.7);
        } else if (kind == LAND) {
            float front = d - age * 340.0;
            float g = exp(-age * 2.0) * e.w;
            a.z += sin(front * 0.045) * exp(-abs(front) / 80.0) * 0.12 * g;
            a.x += exp(-d / 10.0) * 0.35 * g * (1.0 - smoothstep(0.0, 0.5, age));
        } else if (kind == FOCUS) {
            a.x += 0.30 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float contact = 0.0, cast_ = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        contact = max(contact, windowShadow(px, w, -LIGHT, 1.5, 3.5));
        // The long shadow, from where the plate was a moment ago while it
        // moves, so it trails the plate like a held object's.
        Window held = w;
        held.rect = ago(w, 0.09);
        cast_ = max(cast_, windowShadow(px, held, -LIGHT, 12.0 + 22.0 * w.lift, 22.0 + 34.0 * w.lift) * (0.55 + 0.45 * w.lift));
    }

    vec3 a = answers(px);
    vec3 world = arcs(px, a.z);
    world = mix(world, WHITE, skylight(px));
    vec3 col = world;

    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    if (nearest > -1.0) {
        float shade = min(contact * 0.55 + cast_ * 0.42 + a.x, 0.9);
        col *= mix(vec3(1.0), SHADE, shade);
        col = mix(col, WHITE, min(a.y, 1.0) * 0.6);
    }

    // Matte glass: the paper and the daylight read through as soft tone.
    if (inside > 0.0) {
        col = mix(col, mix(world, WHITE, 0.6), inside);
    }

    // The bar: white, a grey hairline under it and a breath of shadow.
    float below;
    if (atBar(px, below)) {
        col = mix(col, WHITE, 0.9 * step(below, 0.0));
        col = mix(col, HAIRLINE, (1.0 - smoothstep(0.3, 1.0, abs(below - 0.5))) * 0.9);
        col *= 1.0 - 0.05 * step(1.0, below) * exp(-(below - 1.0) / 5.0);
    }
    return vec4(col, 1.0);
}

// Each window's edge: a pale hairline at rest whose top catches the
// daylight; with focus, one crisp graphite hairline. The plate's matte edge
// shows the paper behind it, a little brighter.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 8.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float lit = max(dot(n, LIGHT), 0.0);

    float edge = glassSide(d, 2.5);
    vec3 matte = mix(worldAt(px + n * 5.0).rgb, WHITE, 0.5);

    float line = focus
        ? (1.0 - smoothstep(0.7, 1.4, abs(d - 0.7))) * 1.0
        : (1.0 - smoothstep(0.3, 1.0, abs(d - 0.5))) * 0.9;
    vec3 tint = focus ? GRAPHITE : mix(HAIRLINE, vec3(0.93), lit * 0.6);

    float a = clamp(max(edge * 0.6, line), 0.0, 1.0);
    vec3 col = matte * edge * 0.6 * (1.0 - line) + tint * line;
    return vec4(min(col, vec3(a)), a);
}
