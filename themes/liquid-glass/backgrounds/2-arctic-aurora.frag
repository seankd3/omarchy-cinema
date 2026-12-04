// omarchy-cinema contract 17
// Liquid Glass — Arctic Aurora: luminous glacial mint, cerulean, and violet
// liquid curtains drifting across deep cobalt ice behind frosted crystal glass.

const vec3 PEARL     = vec3(0.955, 0.980, 0.992);
const vec3 DEEP_ICE  = vec3(0.032, 0.095, 0.195);
const vec3 COBALT    = vec3(0.070, 0.220, 0.440);
const vec3 MINT      = vec3(0.185, 0.885, 0.785);
const vec3 CYAN_ICE  = vec3(0.240, 0.780, 0.975);
const vec3 VIOLET    = vec3(0.515, 0.390, 0.925);
const vec3 SAPPHIRE  = vec3(0.020, 0.455, 0.910);
const vec3 AZURE     = vec3(0.280, 0.785, 1.000);
const vec3 SHADOW    = vec3(0.025, 0.065, 0.135);
const vec3 RIM_COOL  = vec3(0.750, 0.855, 0.945);
const vec2 LIGHT_DIR = vec2(-0.42, -0.908);
const vec2 COUNTER   = vec2(0.42, 0.908);

float stroke(float d, float w) {
    return 1.0 - smoothstep(w * 0.4, w * 1.4, d);
}

vec3 auroraWorld(vec2 px, float leanX, float ripple) {
    vec2 uv = px / resolution;
    float t1 = cycle(30.0) * TAU;
    float t2 = cycle(60.0) * TAU;
    float t3 = cycle(20.0) * TAU;

    vec3 col = mix(DEEP_ICE, COBALT, smoothstep(1.0, 0.0, uv.y));

    // Flowing vertical aurora curtains tilted gently across the glass field.
    float fold1 = 0.5 + 0.5 * sin(uv.x * 4.4 + uv.y * 1.8 + t1 + leanX * 0.5);
    float fold2 = 0.5 + 0.5 * cos(uv.x * 3.1 - uv.y * 2.2 - t2 + leanX * 0.35);
    float arc1 = 0.32 + 0.14 * sin(uv.x * 2.7 + t1) + 0.04 * cos(uv.x * 6.0 - t3);
    float arc2 = 0.64 + 0.13 * cos(uv.x * 2.2 - t2) + 0.04 * sin(uv.x * 5.0 + t1);

    float band1 = exp(-pow((uv.y - arc1) * 3.8, 2.0)) * (0.65 + 0.35 * fold1);
    float band2 = exp(-pow((uv.y - arc2) * 3.5, 2.0)) * (0.65 + 0.35 * fold2);

    float crisp = 1.0 - smoothstep(1.0, 4.0, spread);
    float crest1 = exp(-pow((uv.y - arc1 + 0.012) * 16.0, 2.0)) * crisp;
    float crest2 = exp(-pow((uv.y - arc2 + 0.012) * 15.0, 2.0)) * crisp;

    col = mix(col, MINT,     band1 * 0.72);
    col = mix(col, CYAN_ICE, band1 * fold2 * 0.45);
    col = mix(col, VIOLET,   band2 * 0.68);
    col = mix(col, PEARL,    clamp(crest1 * 0.58 + crest2 * 0.44 + band1 * 0.16, 0.0, 0.82));

    if (ripple > 0.01) col = mix(col, vec3(1.0), min(ripple, 1.0) * 0.30);
    float vig = dot(uv - 0.5, uv - 0.5);
    col = mix(col, DEEP_ICE * 0.75, clamp(vig * 0.50, 0.0, 0.28));

    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        float span = exp(-pow((uv.x - 0.5) * 2.1, 2.0));
        float spill = exp(-fromFoot / (44.0 + 76.0 * voice)) * span * voice;
        col = mix(col, MINT, clamp(spill * 0.78, 0.0, 0.78));
        col = mix(col, vec3(1.0), exp(-fromFoot / 6.0) * span * voice * 0.82);
    }
    return col;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float near = 0.0, lifted = 0.0, focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        float d = max(w.d, 0.0);
        near += exp(-d / 85.0);
        if (w.lift > 0.0) lifted = max(lifted, w.lift * exp(-d / 130.0) * w.alpha);
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }
    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    near = clamp(near, 0.0, 1.0);

    float leanX = clamp(focusVelocity().x * 0.0005, -1.0, 1.0);
    vec3 world = auroraWorld(px, leanX, 0.0);
    vec3 col = world;

    if (nearest > -1.0) {
        col = mix(col, PEARL, near * 0.14 + lifted * 0.18);
        float shadow = 0.0;
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 14.0 + 24.0 * w.lift, 20.0 + 30.0 * w.lift));
        }
        col = mix(col, SHADOW, 0.36 * shadow);
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 48.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            float bloom = exp(-max(fd, 0.0) / 16.0) * (0.28 + 0.20 * flare) * focusAlpha;
            col = mix(col, AZURE, clamp(bloom, 0.0, 0.58));
        }
    }

    if (inside > 0.0) {
        col = mix(col, mix(world, PEARL, 0.58), inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        float topSheen = exp(-max(px.y - o.rect.y, 0.0) / 80.0);
        col = mix(col, vec3(1.0), (0.50 * glassStreak(px, o.rect) + 0.22 * topSheen) * o.alpha * inside);
    }

    float below;
    if (atBar(px, below)) {
        col = mix(col, PEARL, 0.56 * step(below, 0.0));
        col = mix(col, vec3(1.0), stroke(abs(below + 1.2), 0.9) * 0.85);
        col = mix(col, RIM_COOL, stroke(abs(below), 1.1) * 0.65);
    }
    return vec4(col, 1.0);
}

vec4 frame(vec2 px, Window w) {
    vec4 r = w.rect;
    float d = edgeDistance(w);
    if (d < -3.0 || d > 18.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, r, w.rounding);
    float flare = windowFlare(w.i, 0.6);

    float bevel = glassSide(d, 5.2);
    vec3 refracted = vec3(
        worldAt(px + n * 15.0).r,
        worldAt(px + n * 11.0).g,
        worldAt(px + n * 7.5).b
    );
    refracted = mix(refracted, vec3(1.0), 0.34);

    float topSpec = pow(max(dot(n, LIGHT_DIR), 0.0), 2.2);
    float botSpec = pow(max(dot(n, COUNTER), 0.0), 3.0);
    float rimLine = 1.0 - smoothstep(0.4, 1.5, abs(d - 0.6));
    float innerLip = (1.0 - smoothstep(0.3, 1.2, abs(d + 1.0))) * (0.45 + 0.55 * topSpec);

    vec3 rimTint = focus ? mix(SAPPHIRE, AZURE, 0.45) : RIM_COOL;
    float focusRing = focus ? (1.0 - smoothstep(0.9, 2.1, abs(d - 1.1))) * 0.92 : rimLine * 0.72;
    float halo = focus ? exp(-max(d, 0.0) / 9.5) * step(0.0, d) * (0.24 + 0.18 * flare) : 0.0;

    float spec = (rimLine + bevel * 0.55) * (0.68 * topSpec + 0.28 * botSpec) + innerLip * 0.55;
    float a = clamp(max(max(bevel * 0.84, max(focusRing, innerLip)), halo), 0.0, 1.0);
    vec3 col = refracted * bevel * 0.82 * (1.0 - focusRing * 0.65)
             + rimTint * focusRing * 0.88
             + vec3(1.0) * spec * 0.82
             + AZURE * halo;
    return vec4(min(col, vec3(a)), a);
}
