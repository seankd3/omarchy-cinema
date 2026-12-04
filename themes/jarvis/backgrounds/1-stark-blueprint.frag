// omarchy-cinema contract 17
// Jarvis — Stark Workshop Blueprint: deep cobalt engineering drafting field
// with precision concentric drafting arcs, hairline coordinate grid, subtle
// scanning compass sweep, and warm Stark amber-gold focus highlights.

const vec3 COBALT  = vec3(0.020, 0.055, 0.115);
const vec3 DEEP    = vec3(0.010, 0.026, 0.058);
const vec3 CYAN    = vec3(0.224, 0.784, 1.000);
const vec3 AMBER   = vec3(1.000, 0.702, 0.278);

float stroke(float d, float w) {
    return 1.0 - smoothstep(w * 0.35, w * 1.35, d);
}

vec3 blueprintWorld(vec2 px) {
    vec2 uv = px / resolution;
    vec2 center = resolution * 0.5;
    vec2 rel = px - center;
    float r = length(rel);
    float ang = atan(rel.y, rel.x);

    vec3 col = mix(COBALT, DEEP, clamp(r / (length(resolution) * 0.58), 0.0, 1.0));

    // Precision blueprint drafting grid (faded smoothly as frost coarsens).
    float crisp = 1.0 - smoothstep(0.8, 3.0, spread);
    if (crisp > 0.0) {
        vec2 minor = abs(mod(px, 48.0) - 24.0);
        vec2 major = abs(mod(px, 192.0) - 96.0);
        float mLine = max(stroke(minor.x, 0.75), stroke(minor.y, 0.75)) * 0.085;
        float MLine = max(stroke(major.x, 0.95), stroke(major.y, 0.95)) * 0.17;
        col += CYAN * (mLine + MLine) * crisp;

        // Concentric drafting compass rings + slow orbital scanner arc.
        float r1 = stroke(abs(r - 220.0), 1.0) * 0.22;
        float r2 = stroke(abs(r - 380.0), 1.0) * 0.16;
        float r3 = stroke(abs(r - 560.0), 1.0) * 0.12;
        float sweepAngle = mod(ang - cycle(30.0) * TAU + TAU, TAU);
        float sweep = exp(-sweepAngle * 2.8) * stroke(abs(r - 380.0), 2.4) * 0.55;
        col += CYAN * (r1 + r2 + r3) * crisp + AMBER * sweep * crisp;
    }

    if (voice > 0.005) {
        float ring = stroke(abs(r - (160.0 + 90.0 * voice)), 2.2) * voice;
        col += mix(CYAN, AMBER, 0.4) * ring * 0.65;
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
    vec3 col = blueprintWorld(px);
    float fd = focusAlpha > 0.0 ? rectDistance(px, focused, 0.0) : FAR;
    if (fd > -1.0 && fd < 85.0) {
        float flare = focusedIndex >= 0 ? windowFlare(focusedIndex, 0.5) : 0.0;
        col += AMBER * exp(-max(fd, 0.0) / 24.0) * (0.18 + 0.16 * flare) * focusAlpha;
    }
    float below;
    if (atBar(px, below)) {
        col = mix(col, DEEP, 0.72 * step(below, 0.0));
        col += CYAN * stroke(abs(below), 1.0) * 0.50;
    }
    return vec4(col, 1.0);
}

vec4 frame(vec2 px, Window w) {
    float d = edgeDistance(w);
    if (d < -2.0 || d > 16.0) return vec4(0.0);
    bool focus = w.i == focusedIndex;
    float flare = windowFlare(w.i, 0.55);
    vec3 tint = focus ? AMBER : CYAN;
    float edge = glassSide(d, 4.5);
    vec2 n = edgeNormal(px, w.rect, w.rounding);
    vec3 bent = worldAt(px + n * 8.0).rgb * 0.85;
    float line = (1.0 - smoothstep(0.5, 1.8, abs(d - 0.8))) * (focus ? 0.96 : 0.72);
    float halo = exp(-max(d, 0.0) / (focus ? 9.5 : 6.0)) * step(0.0, d) * (focus ? 0.30 + 0.16 * flare : 0.12);
    float a = clamp(max(max(edge * 0.65, line), halo), 0.0, 1.0);
    vec3 col = bent * edge * 0.65 * (1.0 - line) + tint * (line + halo);
    return vec4(min(col, vec3(a)), a);
}
