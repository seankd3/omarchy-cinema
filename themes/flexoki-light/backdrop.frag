// omarchy-cinema contract 16
// Flexoki Light: ink on vellum, on a writing desk in the morning. Warm rag
// paper with a faint fibre grain, a slow sunbeam drifting across it through
// a mullioned window, and Flexoki's stippled ink orb resting on the sheet.
// Windows are vellum sheets lying on the desk with long soft sun shadows.
// Opening one, a pen inks its outline; closing one leaves a fading ink wash;
// a landing lifts the grain; dragging smudges graphite behind the sheet;
// dictation sets dust motes glinting in the sunbeam. Focus is cobalt ink,
// one crisp rule feathered into the paper fibres.

const vec3 PAPER = vec3(1.0, 0.988, 0.941);
const vec3 BASE50 = vec3(0.949, 0.941, 0.898);
const vec3 BASE100 = vec3(0.902, 0.894, 0.851);
const vec3 BASE300 = vec3(0.718, 0.710, 0.675);
const vec3 BASE600 = vec3(0.435, 0.431, 0.412);
const vec3 INK = vec3(0.063, 0.059, 0.059);
const vec3 COBALT = vec3(0.125, 0.369, 0.651);
const vec3 OCHRE = vec3(0.816, 0.635, 0.082);
const vec3 SUNLIGHT = vec3(1.0, 0.982, 0.918);
const vec2 SUN = vec2(-0.55, -0.83);

// How much of the fine work (grain, stipple, motes) the frost can carry:
// none once a pixel takes the mean over a few px.
float fineness() {
    return 1.0 - smoothstep(0.8, 3.0, spread);
}

// The sunbeam: a broad warm band through the window, its two panes split by
// a soft mullion, swaying slowly across the desk. 1 in full sun.
float sunbeam(vec2 px) {
    vec2 across = normalize(vec2(0.83, -0.55));
    float s = dot(px / resolution.y, across) - 0.12 * sin(cycle(240.0) * TAU) - 0.05 * sin(cycle(600.0) * TAU);
    float beam = smoothstep(-0.05, 0.12, s) * (1.0 - smoothstep(0.55, 0.78, s));
    float mullion = exp(-pow((s - 0.33) / 0.018, 2.0));
    return beam * (1.0 - 0.55 * mullion);
}

// Flexoki's ink orb: a sphere lit from the sun's side, drawn in stipple
// dots that grow sparse toward the light. x its ink, y its shadow on paper.
vec2 inkOrb(vec2 px, float fine) {
    vec2 c = vec2(0.71, 0.60) * resolution + orbit(600.0, 16.0);
    float r = 0.15 * resolution.y;
    vec2 p = (px - c) / r;
    vec2 fall = (px - c + SUN * r * 0.18) / (r * 1.06);
    float shadow = (1.0 - smoothstep(0.85, 1.25, length(fall))) * 0.55;
    float rr = dot(p, p);
    if (rr >= 1.08) return vec2(0.0, shadow);
    float z = sqrt(max(1.0 - rr, 0.0));
    float light = clamp(dot(vec3(p.x, p.y, z), normalize(vec3(SUN * 0.9, 0.55))), 0.0, 1.0);
    float dark = clamp(0.07 + pow(1.0 - light, 1.4) * 0.98, 0.0, 1.0);
    // The sphere's edge breaks up into scattered dots, as on the print.
    dark *= 1.0 - smoothstep(0.86, 1.04, sqrt(rr));

    float cell = 4.5;
    vec2 g = floor(px / cell);
    vec2 jitter = vec2(hash(g), hash(g + 17.0)) - 0.5;
    float dot_ = length(px - (g + 0.5 + jitter * 0.6) * cell);
    float on = step(hash(g + 31.0), dark);
    float stipple = on * (1.0 - smoothstep(0.75, 1.55, dot_));
    // Coarse, the dots are their mean: the cell's ink over its area.
    return vec2(mix(dark * 0.42, stipple, fine), shadow);
}

// The desk at px: rag paper, its grain, the sunbeam and the ink orb.
vec3 desk(vec2 px, out float beam) {
    vec2 uv = px / resolution;
    float fine = fineness();
    vec3 col = mix(PAPER, BASE50, smoothstep(0.35, 1.0, length((uv - vec2(0.4, 0.35)) * vec2(1.1, 1.3))));

    // Rag fibres: long soft streaks across a cloudy pulp.
    float fibre = noise(px * vec2(0.08, 0.9)) * 0.6 + noise(px * 0.21 + 7.0) * 0.4;
    float pulp = noise(px * 0.012 + 3.0);
    col = mix(col, BASE100, 0.10 * pulp + 0.05 * mix(0.5, fibre, fine));

    beam = sunbeam(px);
    col = mix(col * vec3(0.968, 0.958, 0.93), SUNLIGHT, beam * 0.8);

    vec2 orb = inkOrb(px, fine);
    col = mix(col, col * vec3(0.90, 0.88, 0.84), orb.y * (1.0 - 0.6 * beam) * 0.5);
    col = mix(col, INK, orb.x * 0.86);
    return col;
}

// Brief answers: x paper light, y cobalt ink, z graphite wash, w ochre dust.
vec4 answers(vec2 px) {
    vec4 a = vec4(0.0);
    float fine = fineness();
    for (int k = impulseCount - 1; k >= 0; k--) {
        vec4 e = impulses[k];
        float age = e.z;
        if (age > 1.4) break;
        int kind = impulseKinds[k];
        if (kind == CLOSE) {
            // An ink wash spreading where it was, its rim feathered by the
            // paper and drying to nothing.
            float feather = (noise(px * 0.09) - 0.5) * 14.0 * mix(0.5, 1.0, fine);
            float front = abs(length(px - e.xy) - 30.0 - age * 190.0 + feather);
            if (front > 90.0) continue;
            float g = swell(age, 0.12, 1.3);
            a.z += (exp(-front / 4.0) * 0.55 + exp(-front / 30.0) * 0.18) * g;
            continue;
        }
        float d = impulseDistance(px, k);
        if (d < -2.0 || d > 420.0) continue;
        if (kind == OPEN) {
            // A pen inks the window's outline once round, from its top left.
            if (age > 1.0) continue;
            float drawn = step(around(px, impulseRect(k)), smoothstep(0.0, 0.55, age));
            float g = 1.0 - smoothstep(0.55, 1.0, age);
            a.y += (1.0 - smoothstep(0.6, 1.6, abs(d - 5.0))) * drawn * 0.75 * g;
        } else if (kind == LAND) {
            float front = d - age * 480.0;
            float g = exp(-age * 2.6) * e.w;
            a.x += exp(-abs(front) / 36.0) * 0.55 * g;
            a.w += exp(-abs(front - 18.0) / 22.0) * 0.30 * g * mix(0.6, noise(px * 0.3), fine);
        } else if (kind == FOCUS) {
            a.y += 0.40 * focusWarmth(d, e);
        }
    }
    return a;
}

vec4 backdrop(vec2 px) {
    Seen seen = UNSEEN;
    float shadow = 0.0, smudge = 0.0, focusRounding = 0.0;
    uint left = windowsAt(px);
    for (int i = -1; next(left, i);) {
        Window w = window(px, i);
        see(seen, w);
        // A sheet's long soft shadow, away from the sun, longer as it lifts.
        shadow = max(shadow, windowShadow(px, w, -SUN, 9.0 + 16.0 * w.lift, 12.0 + 22.0 * w.lift));
        // Dragged, a sheet's trailing edges smudge graphite where they were.
        float k = wakeStrength(w, 1100.0);
        if (k > 0.0) {
            vec4 then = ago(w, 0.1);
            float was = rectDistance(px, then, w.rounding);
            float trailing = smoothstep(0.1, -0.6, dot(edgeNormal(px, then, w.rounding), normalize(w.velocity)));
            smudge = max(smudge, k * trailing * exp(-abs(was + 3.0) / 7.0) * smoothstep(0.0, 14.0, w.d));
        }
        if (w.i == focusedIndex) focusRounding = w.rounding;
    }

    float beam;
    vec3 world = desk(px, beam);
    vec3 col = world;
    float fine = fineness();

    // Dictation: dust motes glinting in the sunbeam, the beam warming.
    if (voice > 0.005 && beam > 0.02) {
        col = mix(col, SUNLIGHT * vec3(1.0, 0.99, 0.95), beam * voice * 0.35);
        vec2 drift = px + vec2(0.0, cycle(60.0) * 120.0) + orbit(30.0, 6.0);
        vec2 g = floor(drift / 22.0);
        vec2 at = (g + 0.2 + 0.6 * vec2(hash(g), hash(g + 9.0))) * 22.0;
        float mote = (1.0 - smoothstep(0.4, 1.6, length(drift - at))) * step(0.55, hash(g + 4.0));
        col = mix(col, mix(SUNLIGHT, OCHRE, 0.25), mix(0.06, mote, fine) * beam * voice * 0.9);
    }

    float nearest = seen.nearest;
    float inside = 1.0 - smoothstep(-1.0, 1.0, nearest);
    vec4 a = answers(px);
    if (nearest > -1.0) {
        col *= mix(vec3(1.0), vec3(0.87, 0.85, 0.81), shadow * (0.62 - 0.22 * beam));
        col = mix(col, BASE600, smudge * 0.30 * mix(0.6, 0.3 + 0.7 * noise(px * vec2(0.06, 0.4)), fine));

        // Cobalt ink feathering into the fibres round the focused sheet.
        float fd = focusAlpha > 0.0 ? rectDistance(px, focused, focusRounding) : FAR;
        if (fd > -1.0 && fd < 30.0) {
            float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
            float fibres = mix(0.75, 0.45 + 0.7 * noise(px * vec2(0.12, 0.5)), fine);
            float bleed = exp(-max(fd, 0.0) / 6.0) * fibres * (0.20 + 0.18 * flare) * focusAlpha;
            col = mix(col, mix(COBALT, PAPER, 0.35), clamp(bleed, 0.0, 0.5));
        }

        float clear = smoothstep(3.0, 9.0, nearest);
        col = mix(col, COBALT, min(a.y, 1.0) * 0.85 * smoothstep(1.0, 3.0, nearest));
        col = mix(col, mix(INK, COBALT, 0.3), min(a.z, 1.0) * 0.35 * clear);
        col = mix(col, OCHRE, min(a.w, 1.0) * 0.35 * clear);
        col = mix(col, SUNLIGHT, min(a.x, 1.0) * 0.7);
    }

    // Vellum: the desk shows through as warmth and the sunbeam's drift,
    // never as ink.
    if (inside > 0.0) {
        col = mix(col, mix(world, PAPER, 0.62) + vec3(0.012, 0.01, 0.0) * beam, inside);
    }

    // The bar: a strip of the same paper ruled off with one ink hairline.
    float below;
    if (atBar(px, below)) {
        col = mix(col, PAPER, 0.8 * step(below, 0.0));
        col = mix(col, INK, (1.0 - smoothstep(0.35, 1.0, abs(below - 0.5))) * 0.55);
    }
    return vec4(col, 1.0);
}

// Each window's edge: an editorial hairline in Flexoki's base-300 at rest;
// with focus, one crisp 1.5 px cobalt rule whose ink feathers a few px into
// the paper. The sheet's cut edge catches the sun as a paler line.
vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 14.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    float lit = max(dot(n, SUN), 0.0);
    float flare = windowFlare(w.i, 0.5);

    float edge = glassSide(d, 2.5);
    vec3 cut = mix(worldAt(px + n * 4.0).rgb, PAPER, 0.6 + 0.3 * lit);

    float line = focus
        ? (1.0 - smoothstep(0.75, 1.45, abs(d - 0.75))) * 0.98
        : (1.0 - smoothstep(0.25, 0.95, abs(d - 0.5))) * 0.85;
    vec3 tint = focus ? COBALT : mix(BASE300, BASE600, 0.25 * (1.0 - lit));
    float bleed = focus ? exp(-max(d - 1.5, 0.0) / 3.5) * step(1.5, d) * (0.16 + 0.14 * flare) : 0.0;

    float a = clamp(max(max(edge * 0.55, line), bleed), 0.0, 1.0);
    vec3 col = cut * edge * 0.55 * (1.0 - line) + tint * line + mix(COBALT, PAPER, 0.3) * bleed * (1.0 - line);
    return vec4(min(col, vec3(a)), a);
}
