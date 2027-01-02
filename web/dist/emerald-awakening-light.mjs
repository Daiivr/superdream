// Direct GLSL translation of AwakeningLight.h fieldLegend, orbSplit and Magma/Seafloor lighting.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
export const AWAKENING_LIGHT_GLSL = `
vec3 fieldLegend(vec3 paint, vec3 n, vec3 toEye,
                                 float sun, float theater, float power) {
  vec3 v = normalize(toEye);
  vec3 dir = normalize(vec3(-.52, .79, .44));
  float wrap = smoothstep(-.32, .64, dot(n, dir));
  float rim = pow(sat(1.f - dot(n, v)), 3.5);
  float gleam = pow(sat(dot(n, normalize(v + dir))), 48.f);
  vec3 sky = vec3(.18, .28, .43);
  vec3 warm = vec3(1.f, .23, .022);
  vec3 cool = vec3(.09, .54, .91);
  vec3 up = theater < 0.f ? sky : (theater > .5 ? cool : warm);
  vec3 bounce = up * (.14 + .62 * sat(-n.y)) * (.74 + .29 * power);
  vec3 key = vec3(1.25, 1.07, .91) * (.46 + .54 * sun);
  vec3 ink = paint * (sky * .66 + key * wrap + bounce);
  ink += gleam * (.12 + .14 * paint);
  ink += (up + .22) * rim * (.28 + .19 * power);
  return ink;
}

float orbSplit(vec3 p, float seam) {
    float fracture = .054*sin(12.f*p.x+6.f*p.z)
                   + .03*sin(34.f*p.z+19.f*p.y-9.f*p.x);
    return p.y + fracture - mix(-.35, 3.82, seam);
}

vec3 awakeningLight(vec3 c, vec3 p, vec3 n, vec3 eye,
                                    vec4 marker, vec4 orb, vec4 head,
                                    vec4 pulse, vec4 action, bool actor) {
  bool sea = marker.y > .5;
  vec3 dye = sea ? vec3(1, .063, .017) : vec3(.042, .23, 1);
  vec3 hot = sea ? vec3(.024, .68, 1) : vec3(1, .19, .014);
  vec3 view = normalize(eye - p);
  float t = marker.x;
  vec3 field = mix(dye, hot, pulse.y);
  float darken = .31 * pulse.x + .23 * orb.w;
  c *= (1.f - darken) + .14 * field * pulse.x;
  vec3 v = orb.xyz - p;
  float d = dot(v, v);
  vec3 u = head.xyz - p;
  float h = dot(u, u);
  float rim = 1.f - sat(dot(n, view));
  float angular = .21 + .79 * sat(dot(n, v) * inversesqrt(.0001 + d));
  float cone = .19 + .81 * sat(dot(n, u) * inversesqrt(.0001 + h));
  c += dye * (.13 + c) * orb.w * (2.f * angular / (.48 + d));
  c += hot * (action.z == -29.f ? .053 + .66 * c : .27 + c) * head.w *
       (2.5 * cone / (.84 + h));
  if (actor) {
    c += (.19 * pulse.x + .43 * head.w) * field * rim * rim;
    if (action.w == -29.f) {
      float seam = abs(orbSplit(p, action.x));
      float split = exp2(-seam * 4.4) + 2.4 * exp2(-seam * 39.f);
      float strength = smoothstep(0.f, .1, action.x) *
                       (1.f - smoothstep(.86, 1.f, action.x));
      c += (mix(hot, dye, .42) + .29) * strength * split;
      // The dark channels ignite from the inside during the cry.
      float groove =
          sea ? sat((c.r - c.b) * 3.f)
              : 1.f - smoothstep(.048, .15, max(max(c.r, c.b), c.g));
      c += hot * (.057 + .36 * pulse.w) * pulse.y * groove;
      c += (.072 + .35 * head.w) * hot * (1.f - smoothstep(.07, .9, p.y));
    }
  } else {
    float r = length(u.xz);
    float reach = (1.f - smoothstep(2.f, 7.f, r)) *
                  (1.f - smoothstep(.21, 1.3, abs(p.y)));
    float sweep =
        r * 10.f - t * .21 + .63 * sin(dot(p.xz, vec2(2.17, 3.47)));
    float line = max(0.f, cos(sweep));
    line *= line;
    line *= line;
    line *= line;
    float gleam = sat(dot(n, normalize(view + normalize(u + .0001))));
    c += reach * field * (.23 * line + .064 + .59 * pow(gleam, 27.f)) *
         (pulse.x + head.w);
    c *= 1.f - .56 * pulse.y * exp2(-1.2 * r * r);
  }
    // Integrate only the visible portion of the Orb's shell. A raised
    // arm, spine or ledge can pass cleanly in front of the glowing core.
    if (orb.w>0.) {
        float along = dot(v,view);
        vec3 closest = v - along*view;
        float r2 = dot(closest,closest);
        float cover = smoothstep(-.085,.10,along);
        float radius = .178*sat(orb.w);
        float inside = 1.f-smoothstep(radius-.012,radius+.012,sqrt(r2));
        vec3 g = closest/max(.012,radius);
        float veins = sin(7.*g.x+3.*g.y+.09*t+3.*g.z)*cos(5.*g.z-.1*t);
        float gloss = exp2(-21.f*dot(g-vec3(-.26,.51,0),g-vec3(-.26,.51,0)));
        vec3 marble = dye*(.51+1.72*dot(g,g)+.58*veins)+.1+gloss*2.1;
        c = mix(c,marble,cover*inside);
        float halo = .35*exp2(-r2*1.7)+.86*exp2(-r2*17.f);
        float flare = exp2(-abs(closest.y)*74.f-2.f*r2);
        c += (dye+.075)*cover*orb.w*(halo+.65*flare);
    }
    float mist = smoothstep(16.f-5.f*pulse.x,40.f-13.f*pulse.x,distance(p,eye));
    return mix(c, mix(vec3(.55,.75,.89),.15*field+.022,pulse.x),mist);
}

`;
