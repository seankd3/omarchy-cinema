// omarchy-cinema contract 16
// Hackerman: a signal map at 3 am. Behind the windows lies a sparse mesh of
// nodes and links in deep indigo, drifting a little, and now and then a
// packet of mint light runs down a link. The mesh wakes near the windows, as
// if they were what it listens to. A moving window draws light trails from
// its corners, as a long exposure does; when focus moves, a trace routes to
// the window that took it. No rain, no glyphs: every real window is the
// interface (specs/depth.md).

const vec3 CYAN = vec3(0.49, 0.97, 0.97);
const vec3 BLUE = vec3(0.51, 0.62, 0.83);
const float MESH = 150.0; // the mesh's cell, in px

// The node of cell c: somewhere in its middle, drifting on its own once a
// minute.
vec2 node(vec2 c) {
    vec2 h = vec2(hash(c), hash(c + 17.3));
    vec2 drift = vec2(sin(cycle(60.0) * TAU + h.x * TAU), cos(cycle(60.0) * TAU + h.y * TAU)) * 6.0;
    return (c + 0.22 + 0.56 * h) * MESH + drift;
}

// A link from a to b, seen from px: its line (a crisp core spread over the
// width each drawn pixel stands for, so the frost never beats against it) and
// the packet that may be running along it.
void link(vec2 px, vec2 a, vec2 b, float seed, inout float line, inout float packet) {
    if (seed < 0.3) return;
    vec2 ab = b - a, ap = px - a;
    float t = clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0);
    float d = length(ap - ab * t);
    float w = max(1.0, spread);
    float core = (1.0 - smoothstep(0.0, w, d)) / w;
    line += core * (0.4 + 0.6 * fract(seed * 7.0));
    if (seed > 0.86) {
        // Periods that divide 3600, picked by the link; a packet is on its
        // link a third of the time.
        float period = seed > 0.95 ? 6.0 : seed > 0.9 ? 8.0 : 12.0;
        float at = fract(cycle(period) + seed * 13.0) * 3.0 - 1.0;
        float behind = (at - t) * length(ab);
        packet += core * step(0.0, behind) * exp(-behind / 18.0) * 2.0 + exp(-d / 2.5) * exp(-abs(behind) / 5.0) * 0.5;
    }
}

// The mesh at px: how bright its links are (x), the packets on them (y), and
// how near px is to a node (z, its glow). Each pixel meets the links of the
// four blocks of cells that can cross its own cell: each block's right and
// lower link and one of its two diagonals.
vec3 mesh(vec2 px) {
    vec2 p = floor(px / MESH);
    float line = 0.0, packet = 0.0, nodes = 0.0;
    for (int j = -1; j <= 0; j++) {
        for (int i = -1; i <= 0; i++) {
            vec2 c = p + vec2(float(i), float(j));
            vec2 a = node(c), r = node(c + vec2(1.0, 0.0)), d = node(c + vec2(0.0, 1.0)), rd = node(c + vec2(1.0, 1.0));
            float h = hash(c + 3.7);
            link(px, a, r, hash(c + 1.1), line, packet);
            link(px, a, d, hash(c + 2.3), line, packet);
            if (h > 0.5) link(px, a, rd, hash(c + 4.9), line, packet);
            else link(px, r, d, hash(c + 5.3), line, packet);
            nodes += exp(-length(px - a) / 2.2);
        }
    }
    return vec3(line, packet, nodes);
}

// What happened lately, answered at px: the light it draws and how much it
// wakes the mesh there (`wake`).
vec3 answers(vec2 px, out float wake) {
    vec3 light = vec3(0.0);
    wake = 0.0;
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.2) break;
        if (kind == CLOSE) {
            // Disconnect: a ring runs out where the window was, lighting the
            // links it crosses.
            float front = closingFront(px, e);
            if (front > 120.0) continue;
            float fade = swell(age, 0.06, 1.0);
            light += BLUE * glowLine(front, 1.0) * 0.35 * fade;
            wake += 2.5 * exp(-front / 30.0) * fade;
            continue;
        }
        vec4 rect = impulseRect(k);
        float d = rectDistance(px, rect, 0.0);
        if (kind == LAND) {
            // Ping: two quick rings from the window's edge, and the mesh
            // flares as they pass.
            if (age > 1.0 || d < 0.0) continue;
            float fade = (1.0 - age) * e.w;
            for (int r = 0; r < 2; r++) {
                float front = abs(d - (age - 0.12 * float(r)) * 600.0);
                light += accent * glowLine(front, 1.0) * 0.4 * fade * step(0.12 * float(r), age);
                wake += 2.0 * exp(-front / 40.0) * fade;
            }
        } else if (kind == OPEN) {
            // Handshake: a fine line settles onto the window's edge.
            if (age > 0.7 || d < -2.0) continue;
            light += accent * glowLine(openingFront(d, age), 1.0) * 0.5 * swell(age, 0.1, 0.7);
            wake += exp(-max(d, 0.0) / 60.0) * swell(age, 0.1, 0.7);
        } else if (kind == FOCUS) {
            // Routing: a trace runs from where the focus is, as it eases, to
            // the window that took it, with a packet riding it in.
            if (age > 0.9) continue;
            vec2 from = focused.xy + focused.zw * 0.5;
            vec2 to = e.xy;
            float fade = swell(age, 0.05, 0.9) * e.w;
            float s = segment(px, from, to);
            light += mix(accent, CYAN, 0.4) * glowLine(s, 1.0, vec2(0.3, 4.0)) * 0.6 * fade;
            light += accent * exp(-length(px - from) / 10.0) * fade;
            if (d >= 0.0) light += accent * 0.35 * focusWarmth(d, e);
        }
    }
    return light;
}

vec4 backdrop(vec2 px) {
    // One pass over the windows: the nearest, the glass this point is behind,
    // how near they are (the mesh wakes within 70 px or so), their shadows
    // cast down and right, and each moving window's light trails, one from
    // each corner back along where it came from in the last 0.16 s.
    Seen seen = UNSEEN;
    float near = 0.0, shadow = 0.0;
    vec3 trails = vec3(0.0);
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        near += exp(-max(w.d, 0.0) / 70.0) * w.alpha;
        shadow = max(shadow, windowShadow(px, w, vec2(0.6, 1.0), 14.0 + 24.0 * w.lift, 16.0 + 26.0 * w.lift));
        float speed = length(w.velocity);
        if (speed > 40.0 && w.d > 0.0) {
            float s = wakeStrength(w, 1400.0);
            vec2 back = w.velocity * 0.16;
            for (int k = 0; k < 4; k++) {
                vec2 corner = w.rect.xy + w.rect.zw * vec2(float(k & 1), float(k >> 1));
                vec2 tail = corner - back;
                vec2 ab = tail - corner;
                float t = clamp(dot(px - corner, ab) / max(dot(ab, ab), 1e-3), 0.0, 1.0);
                float d = length(px - corner - ab * t);
                trails += mix(accent, CYAN, t) * glowLine(d, 1.2, vec2(0.35, 4.0)) * (1.0 - t) * 1.4 * s;
            }
        }
    }
    near = min(near, 1.0);
    float inside = 1.0 - smoothstep(-1.0, 1.0, seen.nearest);
    float wake;
    vec3 answered = answers(px, wake);

    // The night: deep indigo, a cold blue haze high on the right, a faint
    // mint breath along the floor.
    vec2 uv = px / resolution;
    vec3 light = BLUE * 0.05 * exp(-length((uv - vec2(0.85, 0.1)) * vec2(1.6, 1.0)) / 0.35);
    light += accent * 0.03 * exp(-(1.0 - uv.y) / 0.12);

    // The mesh, waking near the windows, near the focus as you speak, and
    // where something just happened.
    float fd = focusAlpha > 0.0 ? rectDistance(px, focused, 0.0) : FAR;
    float listening = voice * exp(-max(fd, 0.0) / 200.0) * focusAlpha;
    vec3 m = mesh(px);
    float shade = 1.0 - 0.7 * shadow;
    float awake = 0.5 + 1.4 * near + 2.0 * listening + wake;
    light += mix(BLUE, accent, 0.2 + 0.4 * near) * m.x * 0.15 * awake * shade;
    light += mix(BLUE, accent, 0.5) * min(m.z, 1.0) * 0.35 * awake * shade;
    light += accent * m.y * (0.35 + 0.4 * near + 1.2 * listening) * shade;

    // The focus: a thin phosphor haze round its window.
    if (fd > -1.0) {
        float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.6) : 0.0;
        light += accent * exp(-max(fd, 0.0) / 18.0) * step(0.0, fd) * (0.16 + 0.4 * flare + 0.1 * voice) * focusAlpha;
    }

    light += trails * (1.0 - inside);
    light += answered * mix(1.0, 0.6, inside);

    // The glass catches the room's light: a cold streak across it.
    if (seen.over >= 0) {
        Window o = window(px, seen.over);
        light += mix(BLUE, CYAN, 0.4) * 0.035 * glassStreak(px, o.rect) * o.alpha;
    }

    // The bar rests on a mint hairline.
    float below;
    if (atBar(px, below)) {
        light += accent * (glowLine(abs(below), 1.0) * 0.3 + 0.03 * step(below, 0.0));
    }

    vec2 lens = uv - 0.5;
    light *= 1.0 - 0.55 * dot(lens, lens);
    return vec4(background * (1.0 - 0.5 * shadow) + (1.0 - exp(-light * 1.3)), 1.0);
}

// Each window's edge (specs/depth.md, part 2): a sharp technical plate. The
// world bends through its outer pixels; its rim is one crisp hairline, cold
// indigo at rest and phosphor mint, blooming, on the focused window; and from
// each corner the edges run on a few pixels past it, as crop marks do on a
// drawing.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 20.0) return vec4(0.0);
    vec4 r = w.rect;
    vec2 n = edgeNormal(px, r, w.rounding);
    bool focus = w.i == focusedIndex;
    float side = glassSide(d, 5.0);
    vec3 behind = d < 8.0 ? worldAt(px - n * 8.0).rgb : background;
    float rim = 1.0 - smoothstep(0.6, 1.6, abs(d - 0.5));
    vec3 tint = focus ? accent * (0.9 + 0.25 * w.lift) : vec3(0.27, 0.30, 0.45);
    // Crop marks: each edge's line carried on 4 to 12 px past its corner.
    vec2 q = abs(px - r.xy - r.zw * 0.5) - r.zw * 0.5;
    float marks = max((1.0 - smoothstep(0.0, 1.0, abs(q.x - 0.5))) * step(4.0, q.y) * step(q.y, 12.0),
                      (1.0 - smoothstep(0.0, 1.0, abs(q.y - 0.5))) * step(4.0, q.x) * step(q.x, 12.0));
    marks *= focus ? 1.0 : 0.6;
    float bloom = focus ? exp(-max(d, 0.0) / 6.0) * step(0.0, d) * 0.3 : 0.0;
    vec3 col = behind * 1.15 * side * 0.85 + tint * max(rim, marks) + accent * bloom;
    float a = clamp(max(max(side * 0.85, max(rim, marks)), bloom), 0.0, 1.0);
    return vec4(col, a);
}
