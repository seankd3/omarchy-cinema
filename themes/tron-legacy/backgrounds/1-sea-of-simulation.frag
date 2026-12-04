// omarchy-cinema contract 17
// Tron Legacy — Sea of Simulation: obsidian digital ocean under a starry Grid
// horizon, luminous cyan wave crests rolling gently toward shore, distant
// Solar Sailer beam arcs, and Clu-orange focus rims.

const vec3 ORANGE = vec3(1.0, 0.52, 0.10);
const vec3 CYAN   = vec3(0.0, 0.86, 1.0);
const vec3 ICE    = vec3(0.68, 0.96, 1.0);
const vec3 DEEP   = vec3(0.008, 0.020, 0.036);

float stroke(float d, float w) {
    return 1.0 - smoothstep(w * 0.35, w * 1.35, d);
}

vec3 seaWorld(vec2 px) {
    vec2 uv = px / resolution;
    float horizon = 0.44;
    float t1 = cycle(30.0) * TAU;
    float t2 = cycle(60.0) * TAU;

    // Deep obsidian night sky with subtle cyan-teal horizon glow and Solar Sailer arc.
    vec3 col = DEEP;
    float hDist = abs(uv.y - horizon);
    col += CYAN * exp(-hDist / 0.11) * 0.16;
    col += ICE * exp(-hDist / 0.012) * 0.42;

    if (uv.y < horizon) {
        // Distant luminous Grid spire / Portal column on the horizon.
        float beam = exp(-pow((uv.x - 0.5) * 28.0, 2.0)) * smoothstep(0.02, horizon, uv.y);
        col += ICE * beam * 0.28;
        // High Solar Sailer light arc sweeping slowly across the upper sky.
        float arcY = 0.24 - 0.09 * sin(uv.x * 3.14159);
        float arc = exp(-pow((uv.y - arcY) * 90.0, 2.0)) * (0.45 + 0.55 * sin(uv.x * 4.0 - t1));
        col += CYAN * max(arc, 0.0) * 0.24;
    } else {
        // Perspective digital ocean below the horizon.
        float depth = max(uv.y - horizon, 0.003);
        float z = 0.22 / depth;
        float x = (uv.x - 0.5) * z;
        float wave1 = sin(z * 1.8 - t1 * 2.0 + sin(x * 0.8 + t2) * 1.2);
        float wave2 = cos(z * 3.1 - t2 * 3.0 - x * 0.6);
        float crest = smoothstep(0.55, 0.98, 0.6 * wave1 + 0.4 * wave2);
        float fade = smoothstep(0.003, 0.08, depth) * (1.0 - smoothstep(1.0, 3.5, spread));
        col += mix(CYAN, ICE, crest) * crest * 0.28 * fade;

        // Shimmering reflection of the Portal beam on the water.
        float rippleX = (uv.x - 0.5) + 0.008 * sin(z * 4.0 - t1 * 2.0);
        float refl = exp(-pow(rippleX * (16.0 + 18.0 * depth), 2.0)) * exp(-depth * 2.8);
        col += ICE * refl * 0.34;
    }

    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        float span = exp(-pow((uv.x - 0.5) * 2.2, 2.0));
        col += CYAN * exp(-fromFoot / (38.0 + 64.0 * voice)) * span * voice * 0.55;
    }
    return col;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
    }
    vec3 col = seaWorld(px);
    float fd = focusAlpha > 0.0 ? rectDistance(px, focused, 0.0) : FAR;
    if (fd > -1.0 && fd < 90.0) {
        float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
        col += ORANGE * exp(-max(fd, 0.0) / 26.0) * (0.20 + 0.16 * flare) * focusAlpha;
    }
    float below;
    if (atBar(px, below)) {
        col = mix(col, DEEP, 0.72 * step(below, 0.0));
        col += CYAN * stroke(abs(below), 1.0) * 0.55;
    }
    return vec4(col, 1.0);
}

vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 18.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    float flare = windowFlare(w.i, 0.55);
    vec3 tint = focus ? ORANGE : CYAN;
    float edge = glassSide(d, 5.0);
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    vec3 bent = worldAt(px + n * 10.0).rgb * 0.85;
    float line = (1.0 - smoothstep(0.5, 1.8, abs(d - 0.8))) * (focus ? 0.98 : 0.75);
    float halo = exp(-max(d, 0.0) / (focus ? 10.0 : 6.0)) * step(0.0, d) * (focus ? 0.34 + 0.18 * flare : 0.14);
    float a = clamp(max(max(edge * 0.65, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.65 * (1.0 - line) + tint * (line + halo) + vec3(0.35) * line * (focus ? 0.45 : 0.20);
    return vec4(min(col, vec3(a)), a);
}
