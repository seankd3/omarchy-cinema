// omarchy-cinema contract 16
// Liquid Glass: optical curved glass over a luminous drifting pearl-sapphire
// caustic studio. Every window sits as a thick sheet of frosted crystal with
// RGB prismatic edge refraction, crisp top-left specular catchlights, soft
// optical depth shadows, and a calm azure-cyan caustic tide along the foot
// while dictating.

const vec3 PEARL     = vec3(0.960, 0.978, 0.996);
const vec3 SKY_TOP   = vec3(0.115, 0.275, 0.565);
const vec3 SKY_MID   = vec3(0.065, 0.175, 0.425);
const vec3 SKY_DEEP  = vec3(0.045, 0.095, 0.265);
const vec3 AQUA_RIB  = vec3(0.165, 0.760, 0.940);
const vec3 TEAL_GLOW = vec3(0.320, 0.885, 0.920);
const vec3 IRIS_RIB  = vec3(0.460, 0.435, 0.935);
const vec3 ROSE_TINT = vec3(0.765, 0.525, 0.920);
const vec3 SAPPHIRE  = vec3(0.020, 0.455, 0.910);
const vec3 AZURE     = vec3(0.280, 0.785, 1.000);
const vec3 SHADOW    = vec3(0.035, 0.070, 0.165);
const vec3 RIM_COOL  = vec3(0.760, 0.845, 0.955);
const vec2 LIGHT_DIR = vec2(-0.42, -0.908);
const vec2 COUNTER   = vec2(0.42, 0.908);

float stroke(float d, float w) {
    return 1.0 - smoothstep(w * 0.4, w * 1.4, d);
}

// Sculpted Liquid Glass studio world: luminous flowing sapphire, sunlit aqua,
// and pearlescent iris glass ribbons with crisp specular caustic crests so
// every frosted window visibly refracts color through its curved crystal rim.
vec3 liquidWorld(vec2 px, float leanX, float ripple) {
    vec2 uv = px / resolution;
    float aspect = resolution.x / max(resolution.y, 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    // Rich optical ocean-sapphire depth gradient with a sunlit upper-left bloom.
    vec3 col = mix(SKY_DEEP, SKY_TOP, smoothstep(1.05, -0.10, uv.y));
    vec2 domeP = (uv - vec2(0.24 - leanX * 0.04, 0.18)) * vec2(0.95, 1.25);
    col = mix(col, AQUA_RIB, 0.46 * exp(-dot(domeP, domeP) * 1.55));
    vec2 domeR = (uv - vec2(0.80 - leanX * 0.03, 0.72)) * vec2(0.95, 1.15);
    col = mix(col, IRIS_RIB, 0.52 * exp(-dot(domeR, domeR) * 1.65));

    // Flowing layered liquid-glass ribbons (periods divide 3600 s).
    float t1 = cycle(30.0) * TAU;
    float t2 = cycle(60.0) * TAU;
    float t3 = cycle(20.0) * TAU;

    float y1 = 0.26 + 0.12 * sin(uv.x * 3.0 + t1 + leanX * 0.45)
                    + 0.045 * cos(uv.x * 5.4 - t2);
    float y2 = 0.54 + 0.13 * cos(uv.x * 2.4 - t2 + leanX * 0.30)
                    + 0.040 * sin(uv.x * 4.8 + t1);
    float y3 = 0.79 + 0.09 * sin(uv.x * 3.4 + t3 - 1.1);

    // Folded glass wave bodies with bright translucent crests and cool troughs.
    float d1 = uv.y - y1;
    float d2 = uv.y - y2;
    float d3 = uv.y - y3;

    float band1 = exp(-pow(d1 * 4.2, 2.0));
    float band2 = exp(-pow(d2 * 3.8, 2.0));
    float band3 = exp(-pow(d3 * 4.6, 2.0));

    // Specular caustic ridge highlights along each ribbon crest (faded with frost).
    float crisp = 1.0 - smoothstep(1.0, 4.0, spread);
    float crest1 = exp(-pow((d1 + 0.012) * 18.0, 2.0)) * crisp;
    float crest2 = exp(-pow((d2 + 0.014) * 16.0, 2.0)) * crisp;
    float crest3 = exp(-pow((d3 + 0.010) * 20.0, 2.0)) * crisp;

    col = mix(col, TEAL_GLOW, band1 * 0.62);
    col = mix(col, IRIS_RIB,  band2 * 0.58);
    col = mix(col, ROSE_TINT, band3 * 0.44 * smoothstep(0.15, 0.90, uv.x));
    col = mix(col, PEARL,     clamp(band1 * 0.24 + band2 * 0.18 + crest1 * 0.62 + crest2 * 0.48 + crest3 * 0.34, 0.0, 0.85));

    // Subtle specular pearl caustic pools drifting across the glass waves.
    vec2 c1 = vec2(0.42 + 0.07 * sin(t2), -0.20 + 0.05 * cos(t1));
    vec2 c2 = vec2(-0.44 + 0.06 * cos(t1), 0.22 + 0.05 * sin(t2));
    float orb1 = exp(-dot(p - c1, p - c1) * 3.2);
    float orb2 = exp(-dot(p - c2, p - c2) * 2.8);
    col = mix(col, vec3(0.84, 0.96, 1.0), orb1 * 0.46);
    col = mix(col, vec3(0.74, 0.82, 1.0), orb2 * 0.36);

    if (ripple > 0.01) {
        col = mix(col, vec3(1.0), min(ripple, 1.0) * 0.30);
    }

    // Gentle vignette for studio depth.
    float vig = dot(uv - 0.5, uv - 0.5);
    col = mix(col, SKY_DEEP * 0.75, clamp(vig * 0.48, 0.0, 0.28));

    // Voice-reactive liquid azure caustic tide along the bottom edge.
    if (voice > 0.005) {
        float fromFoot = max(resolution.y - px.y, 0.0);
        float span = exp(-pow((uv.x - 0.5) * 2.1, 2.0));
        float shimmer = 0.85 + 0.15 * sin(uv.x * 16.0 - cycle(6.0) * TAU);
        float spill = exp(-fromFoot / (44.0 + 76.0 * voice)) * span * voice * shimmer;
        col = mix(col, AZURE, clamp(spill * 0.78, 0.0, 0.78));
        col = mix(col, vec3(1.0), exp(-fromFoot / 6.0) * span * voice * 0.82);
    }

    return col;
}

// One-shot liquid impulse answers: x = specular white swell, y = sapphire rim,
// z = caustic brighten.
vec3 answers(vec2 px) {
    vec3 a = vec3(0.0);
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        int kind = impulseKinds[k];
        float age = e.z;
        if (age > 1.2) break;
        if (age > 1.0 && kind != LAND) continue;
        if (kind == CLOSE) {
            float front = closingFront(px, e);
            if (front > 130.0) continue;
            float g = swell(age, 0.08, 0.85);
            a.x += exp(-front / 28.0) * 0.42 * g;
            a.y += stroke(front, 1.8) * 0.56 * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < 0.0 || d > 380.0) continue;
        if (kind == OPEN) {
            if (age > 0.75) continue;
            float on = openingFront(d, age);
            float g = swell(age, 0.10, 0.75);
            a.y += (stroke(on, 2.0) * 0.72 + 0.24 * exp(-on / 16.0)) * g;
            a.x += exp(-on / 22.0) * 0.48 * g;
        } else if (kind == LAND) {
            float front = d - age * 440.0;
            float g = (1.0 - smoothstep(0.0, 1.2, age)) * exp(-age * 1.5) * e.w;
            a.x += (exp(-abs(front) / 24.0) * 0.85 + exp(-abs(front) / 76.0) * 0.26) * g;
            a.y += (stroke(abs(front - 12.0), 2.2) * 0.72 + 0.26 * exp(-abs(front - 12.0) / 20.0)) * g;
            a.z += exp(-abs(front) / 60.0) * 1.4 * g;
        } else if (kind == FOCUS) {
            a.y += 0.62 * focusWarmth(d, e);
            a.x += 0.30 * focusWarmth(d, e);
        }
    }
    return a;
}

// Drag wake: refracting liquid glass trails when moving windows.
void wake(vec2 px, Window w, inout float whiteTrail, inout float blueTrail) {
    vec2 v = w.velocity;
    float speed = length(v);
    if (speed < 40.0) return;
    float k = wakeStrength(w, 1200.0);
    vec4 r = w.rect;
    vec2 tail = -v * 0.26;
    for (int c = 0; c < 4; c++) {
        vec2 a = r.xy + r.zw * vec2(float(c & 1), float(c >> 1));
        float t = clamp(dot(px - a, tail) / max(dot(tail, tail), 1e-3), 0.0, 1.0);
        float dist = segment(px, a, a + tail);
        float width = 2.5 + 15.0 * t;
        whiteTrail += exp(-dist / width) * (1.0 - t) * 0.92 * k;
        blueTrail += exp(-dist / (width * 2.2)) * (1.0 - t) * 0.50 * k;
    }
    for (int g = 1; g <= 3; g++) {
        float d = rectDistance(px, ago(w, 0.045 * float(g)), w.rounding);
        blueTrail += stroke(abs(d - 3.0), 1.4) * (1.0 - 0.28 * float(g)) * k * 0.40;
    }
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

    vec3 a = answers(px);
    float leanX = clamp(focusVelocity().x * 0.0005, -1.0, 1.0);
    vec3 world = liquidWorld(px, leanX, a.z);
    vec3 col = world;

    if (nearest > -1.0) {
        col = mix(col, PEARL, near * 0.16 + lifted * 0.20);

        float shadow = 0.0, whiteTrail = 0.0, blueTrail = 0.0;
        left = windowsAt(px);
        for (int i = -1; next(left, i);) {
            Window w = window(px, i);
            shadow = max(shadow, windowShadow(px, w, vec2(0.0, 1.0), 14.0 + 24.0 * w.lift, 20.0 + 30.0 * w.lift));
            wake(px, w, whiteTrail, blueTrail);
        }
        col = mix(col, SHADOW, 0.34 * shadow);

        // Soft optical azure halo around the focused window.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 48.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            float bloom = exp(-max(fd, 0.0) / 16.0) * (0.28 + 0.20 * flare) * focusAlpha;
            col = mix(col, AZURE, clamp(bloom, 0.0, 0.58));
        }

        float clear = smoothstep(5.0, 16.0, nearest);
        col = mix(col, SAPPHIRE, min(a.y + blueTrail, 1.0) * 0.72 * clear);
        col = mix(col, vec3(1.0), min(a.x + whiteTrail, 1.0) * 0.86);
    }

    // Inside frosted crystal windows: luminous milky-crystal glass letting
    // caustics shine subtly through while holding >= 4.5:1 muted text contrast.
    if (inside > 0.0) {
        vec3 crystal = mix(world, PEARL, 0.56);
        col = mix(col, crystal, inside);
    }
    int over = seen.over;
    if (over >= 0) {
        Window o = window(px, over);
        vec4 r = o.rect;
        float topSheen = exp(-max(px.y - r.y, 0.0) / 80.0);
        float aWin = o.alpha * inside;
        col = mix(col, vec3(1.0), (0.52 * glassStreak(px, r) + 0.22 * topSheen) * aWin);
        if (over == focusedIndex && focusAlpha > 0.0) {
            float inward = max(-edgeDistance(o), 0.0);
            float innerBloom = exp(-inward / 38.0) * 0.18 * focusAlpha;
            col = mix(col, AZURE, innerBloom * aWin);
        }
    }

    // Translucent liquid-glass top bar with crisp white catchlight lip.
    float below;
    if (atBar(px, below)) {
        col = mix(col, PEARL, 0.55 * step(below, 0.0));
        col = mix(col, vec3(1.0), stroke(abs(below + 1.2), 0.9) * 0.85);
        col = mix(col, RIM_COOL, stroke(abs(below), 1.1) * 0.65);
    }

    return vec4(col, 1.0);
}

// Liquid Glass optical window rim: RGB chromatic refraction through the curved
// glass bevel, razor-crisp top-left specular catchlight, subtle lower-right
// counter-reflection, and a smooth sapphire focus aura.
vec4 frame(vec2 px, Window w) {
    vec4 r = w.rect;
    float d = edgeDistance(w);
    if (d < -3.0 || d > 18.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, r, w.rounding);
    float flare = windowFlare(w.i, 0.6);

    // Chromatic dispersion across the 5 px curved glass bevel.
    float bevel = glassSide(d, 5.2);
    vec3 refracted = vec3(
        worldAt(px + n * 15.0).r,
        worldAt(px + n * 11.0).g,
        worldAt(px + n * 7.5).b
    );
    refracted = mix(refracted, vec3(1.0), 0.34);

    // Dual optical catchlights: bright top-left studio highlight + cool lower-right bounce.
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
