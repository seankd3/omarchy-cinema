// omarchy-cinema contract 17
// Wii — Forecast Sky: airy Wii Weather Channel ceramic sky dome with soft
// drifting porcelain clouds, pale horizon mist, and signature Wii cyan focus.

const vec3 PORCELAIN = vec3(0.960, 0.968, 0.982);
const vec3 SKY_HIGH  = vec3(0.560, 0.765, 0.915);
const vec3 SKY_MID   = vec3(0.755, 0.865, 0.945);
const vec3 MIST      = vec3(0.905, 0.928, 0.955);
const vec3 WII_CYAN  = vec3(0.080, 0.625, 0.865);
const vec3 WII_GLOW  = vec3(0.340, 0.825, 0.980);
const vec3 BEVEL_RIM = vec3(0.515, 0.542, 0.580);
const vec3 SHADOW    = vec3(0.285, 0.340, 0.425);
const vec2 LIGHT_DIR = vec2(-0.15, -0.989);

float stroke(float d, float w) {
    return 1.0 - smoothstep(w * 0.4, w * 1.4, d);
}

vec3 skyStudio(vec2 px, float leanX) {
    vec2 uv = px / resolution;
    float t1 = cycle(60.0) * TAU;
    float t2 = cycle(30.0) * TAU;

    vec3 col = mix(SKY_HIGH, SKY_MID, smoothstep(0.0, 0.58, uv.y));
    col = mix(col, MIST, smoothstep(0.48, 0.96, uv.y));

    // Soft sculpted porcelain cloud banks drifting calmly across the sky.
    float c1 = exp(-pow((uv.y - (0.34 + 0.04 * sin(uv.x * 3.2 + t1 + leanX * 0.4))) * 6.5, 2.0));
    float c2 = exp(-pow((uv.y - (0.58 + 0.05 * cos(uv.x * 2.5 - t2 + leanX * 0.3))) * 5.2, 2.0));
    float c3 = exp(-pow((uv.y - (0.78 + 0.03 * sin(uv.x * 4.0 + t1))) * 6.0, 2.0));
    col = mix(col, PORCELAIN, clamp(c1 * 0.42 + c2 * 0.50 + c3 * 0.36, 0.0, 0.78));

    // Whisper-subtle Wii horizontal airlines fading cleanly with frost.
    float fade = 1.0 - smoothstep(0.8, 3.0, spread);
    if (fade > 0.0) {
        float dist = abs(mod(px.y, 6.0) - 3.0);
        float hairline = 1.0 - smoothstep(0.25, 0.85, dist);
        col = mix(col, vec3(1.0), 0.09 * hairline * fade);
    }

    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        float span = exp(-pow((uv.x - 0.5) * 2.3, 2.0));
        col = mix(col, WII_GLOW, clamp(exp(-fromFoot / (38.0 + 64.0 * voice)) * span * voice * 0.72, 0.0, 0.72));
    }
    return col;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    float leanX = clamp(focusVelocity().x * 0.0005, -1.0, 1.0);
    vec3 sky = skyStudio(px, leanX);
    vec3 col = sky;

    if (nearest > -1.0) {
        float shadow = 0.0;
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 12.0 + 22.0 * w.lift, 18.0 + 28.0 * w.lift));
        }
        col = mix(col, SHADOW, 0.34 * shadow);
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 44.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            col = mix(col, WII_GLOW, clamp(exp(-max(fd, 0.0) / 14.0) * (0.30 + 0.20 * flare) * focusAlpha, 0.0, 0.62));
        }
    }
    if (inside > 0.0) col = mix(col, mix(sky, PORCELAIN, 0.62), inside);
    float below;
    if (atBar(px, below)) {
        col = mix(col, PORCELAIN, 0.65 * step(below, 0.0));
        col = mix(col, BEVEL_RIM, stroke(abs(below), 1.2) * 0.75);
    }
    return vec4(col, 1.0);
}

vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 16.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float flare = windowFlare(w.i, 0.6);
    vec3 tint = focus ? WII_CYAN : vec3(0.55, 0.60, 0.68);
    float topLight = max(dot(n, LIGHT_DIR), 0.0);
    float edge = glassSide(d, 4.0);
    vec3 bent = mix(worldAt(px + n * 8.0).rgb, vec3(1.0), 0.30);
    float line = focus
        ? (1.0 - smoothstep(1.1, 2.2, abs(d - 1.2))) * 0.98
        : (1.0 - smoothstep(0.35, 1.15, abs(d - 0.5))) * 0.85;
    float halo = focus ? exp(-max(d, 0.0) / 8.5) * step(0.0, d) * (0.26 + 0.18 * flare) : 0.0;
    float a = clamp(max(max(edge * 0.78, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.78 * (1.0 - line) + tint * line + vec3(1.0) * line * topLight * 0.42 + WII_GLOW * halo;
    return vec4(min(col, vec3(a)), a);
}
