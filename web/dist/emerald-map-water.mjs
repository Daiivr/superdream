// Native MapWater.metal and NatureSurface.metal translated from Superdream.
// Copyright 2026 Anshu Chimala and contributors, PolyForm Noncommercial 1.0.0.
// Source-preserving GLSL: packed shoreline coordinates, fresh water and seas,
// waves, bed refraction, foam, water/rock light and exact native repeating texture.

// Literal Field.metal surfHeight. Keep the world-space splash centre and
// course separate from the hero; foam follows the curved travel path.
export const SURF_HEIGHT_GLSL=`
uniform float surfEnabled;uniform vec4 surfContact,surfRing;
float surfHeight(vec2 p){
 float distanceToBody=distance(p,surfContact.xy),bow=1.-smoothstep(.02,.58,abs(distanceToBody-.57));
 float shell=distance(p,surfRing.xy)-(.22+1.56*(1.-(1.-surfRing.z/44.)*(1.-surfRing.z/44.))*sqrt(max(0.,surfRing.w)));
 float wave=exp2(-18.*shell*shell)*cos(shell*9.);
 return bow*surfContact.z*.038+.094*wave*(1.-surfRing.z/44.)*surfRing.w;
}`;

export const NATIVE_WATER_GLSL=`
const float seaLevel=-.105;
const vec3 waterKey=vec3(.38630,.81552,-.42922);
struct Swell {float f,height,breaking,set;};
struct SeaPoint {vec2 q,seaward,chop,slope;float s;Swell w;vec4 a,b,fine;float broad,near;};
float waterSmooth(float a,float b,float x){float f=clamp((x-a)/(b-a),0.,1.);return f*f*(3.-2.*f);}
float bump(float x){return exp2(-1.4427*x*x);}
float waterSun(vec3 p,vec3 n){
 vec3 q=(sunMatrix*vec4(p+n*.022+vec3(0,.012,0),1.)).xyz;
 vec2 st=q.xy*.5+.5;if(any(lessThan(st,vec2(0)))||any(greaterThan(st,vec2(1))))return 1.;
 vec2 o=vec2(.00074,-.00031);float z=q.z*.5+.5-.0005;
 float s=texture(shadow,vec3(st,z))+texture(shadow,vec3(st+o,z))+texture(shadow,vec3(st-o,z))+texture(shadow,vec3(st+vec2(o.y,-o.x),z))+texture(shadow,vec3(st-vec2(o.y,-o.x),z));
 vec2 edge=min(st,1.-st);return mix(1.,.2*s,waterSmooth(0.,.05,min(edge.x,edge.y)));
}
${SURF_HEIGHT_GLSL}
uniform vec3 surfCourse;
vec3 trailing(vec2 d,vec2 course,float bend){float speed=length(course);if(speed<.03)return vec3(0);vec2 ahead=course/speed,side=vec2(ahead.y,-ahead.x);float x=.35-dot(d,ahead);if(x<0.)return vec3(0);float y=dot(d,side)-.5*bend*x*x,away=abs(y),hand=y<0.?-1.:1.,start=smoothstep(0.,.7,x),fade=exp2(-.30*x)*speed*start*(1.-smoothstep(7.5,9.5,x));float arm=away-(.26+.34*x),band=exp2(-2.4*arm*arm);vec2 outward=normalize(side*hand+ahead*.34),slope=outward*(sin(7.4*arm)*band*.30*fade);float inside=1.-smoothstep(-.35,.05,arm);slope+=ahead*(sin(5.2*x+1.6*y*y)*inside*.10*fade);float width=.20+.055*x,churn=exp2(-away*away/(width*width))*exp2(-.42*x)*.62,crest=exp2(-26.*(arm+.06)*(arm+.06))*exp2(-.62*x)*.70;return vec3(slope,max(churn,crest)*speed*start);}
vec3 mapWake(vec2 p){vec2 d=p-hero;float r=length(d);if(surfEnabled>0.){vec3 w=vec3(0);if(r<3.){float h=surfHeight(p);w=vec3((h-surfHeight(p+vec2(.05,0)))*20.,(h-surfHeight(p+vec2(0,.05)))*20.,clamp(9.*h-.10,0.,1.));}return r<10.?w+trailing(p-surfContact.xy,surfCourse.xy,surfCourse.z):w;}if(r>3.)return vec3(0);float ring=cos(26.*r-2.6*clock)*exp2(-30.*(r-.24)*(r-.24));return vec3(d/max(r,.05)*.30*ring,.34*exp2(-160.*(r-.20)*(r-.20)));}

float softNoise(vec2 xy) {
    vec2 uv = floor(xy);
    vec4 x = uv.x + vec4(0,1,0,1);
    vec4 y = uv.y + vec4(0,0,1,1);
    vec4 salt = fract(x * 0.03773 + y * 0.1171);
    salt = fract((salt * 17.334 + 2.121) * salt * (salt + 17.61));
    vec2 f = fract(xy);
    f = f * f * (3. - 2. * f);
    vec2 row = mix(salt.xz, salt.yw, f.x);
    return mix(row.x, row.y, f.y);
}

vec3 skyGradient(vec3 ray) {
    float h = max(ray.y,0.);
    vec3 c = mix(vec3(.40,.74,.95),vec3(.13,.47,.93),waterSmooth(0.,.20,h));
    c = mix(c,vec3(.055,.27,.80),waterSmooth(.14,.80,h));
    float side = .5+.5*ray.x;
    return c+vec3(.30,.16,.03)*exp2(-26.*h)*(.35+.65*side);
}

vec3 airLight(vec3 c, vec3 ray, float range, float extra) {
    // Clear air: nothing on the set is veiled. Only land and sea that stand for
    // miles away turn bluer, without going pale or grey.
    float k = max(1.-exp2(-.0045*max(range-28.,0.)),.42*extra);
    vec3 haze = vec3(.17,.47,.86)+vec3(.05,.03,0.)*(.5+.5*ray.x);
    return mix(c,haze,k);
}

float crest(float f) {
    return waterSmooth(.16,.42,f)*(1.-waterSmooth(.42,.98,f));
}

Swell swellAt(vec2 q, float s, float t) {
    float bend = softNoise(q*.29)+.42*softNoise(q*.81+3.7);
    float phase = s/2.7+.58*bend+t*.19;
    float n = floor(phase);
    Swell w;
    w.f = phase-n;
    w.set = softNoise(vec2(q.x*.33-q.y*.07+n*7.31,n*3.17));
    float strong = waterSmooth(.22,.74,w.set);
    w.height = crest(w.f)*waterSmooth(10.,3.4,s)*waterSmooth(-.15,1.2,s)*(.28+.72*strong);
    w.breaking = waterSmooth(.30,.62,w.set)*waterSmooth(5.2,2.4,s)*waterSmooth(-.1,.5,s);
    return w;
}

vec3 scatter(vec3 cell) {
    uvec3 u = uvec3(ivec3(cell)+65536)*1664525u+1013904223u;
    u.x += u.y*u.z; u.y += u.z*u.x; u.z += u.x*u.y;
    u ^= u>>16;
    u.x += u.y*u.z; u.y += u.z*u.x; u.z += u.x*u.y;
    return vec3(u&0xffffffu)/16777216.;
}

vec2 scatter(vec2 cell) {
    uvec2 u = uvec2(ivec2(cell)+65536)*1664525u+1013904223u;
    u.x += u.y*1664525u; u.y += u.x*1664525u;
    u ^= u>>16;
    u.x += u.y*1664525u; u.y += u.x*1664525u;
    u ^= u>>16;
    return vec2(u&0xffffffu)/16777216.;
}

float causticNet(vec2 p, float t) {
    p += .16*vec2(sin(p.y*2.1+t*.8),sin(p.x*2.6-t*.7));
    vec2 cell = floor(p), f = p-cell;
    float a = 9., b = 9.;
    for (int y = -1; y <= 1; ++y) for (int x = -1; x <= 1; ++x) {
        vec2 o = vec2(x,y), h = scatter(cell+o);
        vec2 d = o+.5+.40*sin(t+6.2832*h)-f;
        float e = dot(d,d);
        if (e < a) { b = a; a = e; } else b = min(b,e);
    }
    float wall = sqrt(b)-sqrt(a);
    return exp2(-13.*wall)+.42*exp2(-3.6*wall);
}

vec4 stones(vec2 p, float scale, float crowd, float sun, float soft, inout float shade) {
    vec2 q = p*scale, cell = floor(q), f = q-cell;
    vec2 h = scatter(cell), k = scatter(cell+71.);
    if (h.x > crowd) return vec4(0.);
    float r = mix(.10,.25,k.x*k.x);
    vec2 d = f-mix(vec2(.32),vec2(.68),scatter(cell+19.));
    float turn = 6.2832*h.y;
    vec2 e = vec2(d.x*cos(turn)+d.y*sin(turn),(d.y*cos(turn)-d.x*sin(turn))*(1.25+.5*k.y));
    float rough = r*(1.+.13*sin(3.*atan(e.y,e.x)+9.*k.x));
    float l = length(e), edge = max(soft*scale,.012);
    vec2 castAt = d+vec2(.67,-.74)*r*.55;
    shade *= 1.-.50*sun*(1.-waterSmooth(r*.55,r*1.25,length(castAt)));
    float cover = 1.-waterSmooth(rough-edge,rough+edge,l);
    vec2 outward = d/max(length(d),1e-4)*min(l/rough,1.);
    vec3 n = normalize(vec3(outward.x,1.1-.85*sat(l/rough),outward.y));
    vec3 c = mix(mix(vec3(.30,.25,.27),vec3(.62,.50,.40),k.x),vec3(.90,.84,.72),step(.72,k.y));
    float light = .42+.85*sun*sat(dot(n,waterKey));
    return vec4(c*mix(vec3(.62,.74,1.),vec3(1.08,1.,.86),sun)*light,cover);
}

float rippleHeight(vec2 p, float s, float pitch) {
    float drift = .62*softNoise(p*vec2(.42,.62))+.34*softNoise(p*vec2(1.3,1.9)+5.)+.13*softNoise(p*vec2(4.1,5.3)+2.);
    float w = fract(s*pitch+2.4*drift);
    return waterSmooth(0.,.34,w)*(1.-waterSmooth(.34,1.,w));
}

float ripplePatch(vec2 p) {
    return waterSmooth(.40,.74,softNoise(p*vec2(.50,.72)+2.6))*waterSmooth(.20,.76,softNoise(p*vec2(2.3,3.4)+9.));
}

vec3 rippleRelief(vec2 p, float s, vec2 seaward, float pitch, float rise) {
    const float e = .012;
    float h = rippleHeight(p,s,pitch);
    vec2 g = vec2(rippleHeight(p+vec2(e,0),s+seaward.x*e,pitch),rippleHeight(p+vec2(0,e),s+seaward.y*e,pitch))-h;
    vec2 to = vec2(.67,-.74)*.25/pitch;
    float high = rippleHeight(p+to,s+dot(to,seaward),pitch);
    return vec3(g*rise/e,1.-.21*waterSmooth(.10,.75,high-h));
}

SeaPoint seaSkin(vec2 q, vec3 V, float range, float depth, float s, vec2 seaward, float t, sampler2D tile) {
    SeaPoint k;
    vec2 lean = V.xz/max(V.y,.12), q0 = q;
    float s0 = s;
    k.w = swellAt(q,s,t);
    if (s < 11.) {
        // Meet the raised face of the wave, rather than painting it flat.
        for (int i = 0; i < 2; ++i) {
            vec2 shift = lean*(k.w.height*.13);
            q = q0+shift;
            s = s0+dot(shift,seaward);
            k.w = swellAt(q,s,t);
        }
    }
    k.s = s;
    k.q = q = q0;
    k.seaward = seaward;
    k.near = 1.-waterSmooth(16.,46.,range);
    k.a = vec4(texture(tile,q*.155+t*vec2(.0060,.0105)));
    k.b = vec4(texture(tile,q.yx*.37+t*vec2(.0150,-.0090)));
    k.fine = vec4(texture(tile,q*.93+t*vec2(-.021,.027)));
    float calm = mix(.30,1.,waterSmooth(.02,.55,depth))*mix(.10,1.,exp2(-.0022*max(range-12.,0.)*max(range-12.,0.)));
    k.chop = ((k.a.rg-.5)*1.2+(k.b.gr-.5)*.95+(k.fine.rg-.5)*.55*k.near)*calm;
    float face = (crest(k.w.f+.03)-crest(k.w.f-.03))*16.;
    k.slope = -seaward*face*k.w.height*.55+k.chop*.62;
    k.broad = softNoise(q*vec2(.13,.21)+5.1);
    return k;
}

float laceFoam(vec2 q, float cover, float t, float soft, sampler2D tile, inout float body) {
    float lace = .58*float(texture(tile,q*.30+t*vec2(.004,.010)).b)
               + .42*float(texture(tile,q.yx*.86-t*vec2(.006,.002)).b);
    float k = 1.04-cover;
    body = sat((lace+.10-k)*3.);
    return waterSmooth(k,k+.10+soft,lace+.10)*waterSmooth(.04,.22,cover);
}

vec3 seaSurface(SeaPoint k, vec3 V, float range, float depth, vec3 under,
                         float lap, float sun, float t, sampler2D tile) {
    Swell w = k.w;
    vec2 q = k.q;
    vec3 N = normalize(vec3(-k.slope.x,1.,-k.slope.y));
    float far = waterSmooth(20.,60.,range);
    float d = max(depth+w.height*.10,0.);
    // Red goes first, then green, so sand turns aqua, turquoise, then blue.
    float path = d*(1.+.50/max(V.y,.34));
    vec3 clear = exp(-vec3(1.38,.200,.150)*path);
    float veil = 1.-exp(-.50*path);
    float dab = d*(1.+.55*(k.broad-.5)+.16*(k.a.a-.5)*(1.-far));
    vec3 water = mix(vec3(.030,.70,.66),vec3(.004,.44,.66),waterSmooth(.35,1.5,dab));
    water = mix(water,vec3(.003,.190,.50),waterSmooth(1.3,3.4,dab));
    float lit = clamp(1.+1.15*dot(N.xz,normalize(vec2(.6,.35))),.55,1.7);
    float shade = mix(.66,1.,sun);
    vec3 c = under*clear*(1.-.86*veil)+water*veil*shade*lit;
    // Sun passes through the thin top of a standing wave.
    float glow = w.height*waterSmooth(.26,.42,w.f)*(1.-waterSmooth(.42,.62,w.f));
    c += vec3(.02,.40,.32)*glow*shade*.8*waterSmooth(.1,.4,d);
    c *= 1.-.22*waterSmooth(.10,.27,w.f)*(1.-waterSmooth(.27,.36,w.f))*waterSmooth(.05,.5,w.breaking+w.height);
    // Sky on the surface, only where the view is shallow enough to see it.
    vec3 M = normalize(vec3(-k.chop.x*.6,1.,-k.chop.y*.6));
    float fresnel = (.02+.62*pow(1.-sat(dot(M,V)),5.))*(1.-.8*sat(w.height*1.6));
    vec3 R = reflect(-V,M);
    R.y = abs(R.y);
    c = mix(c,skyGradient(R)*vec3(.62,.90,1.05),fresnel);
    // Sun: small hard facets, twinkling as two copies of the chop slide past.
    vec3 H = normalize(V+normalize(vec3(.30,.62,-.72)));
    vec2 want = H.xz/H.y, miss = want-N.xz/N.y+(k.fine.gr-.5)*1.5;
    vec2 path2 = want+k.chop*.5;
    float road = exp2(-2.6*dot(path2,path2))*waterSmooth(.5,3.,k.s);
    float facet = float(texture(tile,q*1.27-t*vec2(.045,.018)).b)*float(texture(tile,q.yx*.71+t*vec2(.022,.037)).b);
    float glint = waterSmooth(.79,.84,facet)*exp2(-2.8*dot(miss,miss))*road*sun;
    c += vec3(2.6,2.45,2.1)*glint*mix(.5,1.,k.near);
    // Foam: closed on the breaking lip, opening into threads behind it.
    float ragged = .16*(k.b.a-.5)+.10*(k.broad-.5);
    float lip = waterSmooth(.26,.36,w.f+ragged)*(1.-waterSmooth(.39,.54,w.f+ragged));
    float wake = waterSmooth(.36,.42,w.f)*(1.-waterSmooth(.44,.94,w.f));
    float cover = w.breaking*(.74*lip+.40*wake*(1.-lip));
    cover = max(cover,.34*w.breaking*waterSmooth(2.0,.6,k.s)*waterSmooth(0.,.2,w.f)*(1.-waterSmooth(.7,1.,w.f)));
    cover = max(cover,lap*(.50+.22*sin(1.2*t+6.*k.broad)));
    float body=0., soft = sat(range*.0016);
    float foam = laceFoam(q+.5*k.chop,cover,t,soft,tile,body);
    vec3 white = mix(vec3(.70,.92,.97),vec3(1.16,1.16,1.10),sat(body+.3*(lit-1.)));
    return mix(c,white*mix(vec3(.46,.68,.88),vec3(1.),sun),foam*.95);
}

float footing(float drop, float s, inout vec3 c) {
    c = mix(c,vec3(.98,.82,.50),waterSmooth(.06,.42,drop));
    return min(drop*(1.4+6.*drop),min(3.9,.115*s+.021*s*s));
}

vec3 groundLight(vec3 c, vec3 n, float sun, float contact) {
    // Low relief reads as if the sun stood lower than its shadows say.
    float slant = clamp(1.+2.1*(n.x*waterKey.x+n.z*waterKey.z)/(max(n.y,.3)*waterKey.y),.42,1.42);
    vec3 cool = c*vec3(.41,.455,.51)+c*c*vec3(.05,.04,.02);
    vec3 gold = c*vec3(1.12,1.03,.82)+vec3(.030,.023,.012);
    c = mix(cool*mix(1.,slant,.35),gold*slant,sun);
    return c*(1.-contact*vec3(1.,.93,.76));
}

vec3 dampSand(vec3 c, vec2 p, float s) {
    float damp = waterSmooth(-2.7,-1.0,s+.34*(softNoise(p*.8)-.5));
    return c*mix(vec3(1.),vec3(.80,.765,.75),damp);
}

vec3 hewn(vec3 p, inout vec3 n, float scale, float foot) {
    vec3 base = n, tint = vec3(1.);
    float total = 0.;
    for (int level = 0; level < 2; ++level) {
        float size = scale*(level != 0 ? 2.3 : .72), keep = 1.-waterSmooth(.10,.30,foot*size);
        if (keep <= 0.) break;
        vec3 q = p*size*vec3(1.,1.35,1.);
        q += .22*vec3(softNoise(q.yz*1.3),softNoise(q.zx*1.3+4.),softNoise(q.xy*1.3+8.));
        vec3 cell = floor(q-.5), id = vec3(0.), next = vec3(0.);
        float a = 9., b = 9.;
        for (int i = 0; i < 8; ++i) {
            vec3 o = cell+vec3(i&1,(i>>1)&1,i>>2), d = o+.18+.64*scatter(o)-q;
            float e = dot(d,d);
            if (e < a) { b = a; next = id; a = e; id = o; } else if (e < b) { b = e; next = o; }
        }
        // Neighbours meet over about a pixel, so facet edges stay smooth.
        float seam = sqrt(b)-sqrt(a), wide = max(.030,1.6*foot*size);
        vec3 own = scatter(id+31.), h = mix(scatter(next+31.),own,.5+.5*sat(seam/max(.05,2.4*foot*size)));
        vec3 tilt = h*2.-1.;
        tilt -= base*dot(tilt,base);
        n += tilt*(level != 0 ? .20 : .52)*keep;
        float line = 1.-waterSmooth(.2*wide,wide,seam);
        float split = step(.72,own.z);
        tint *= 1.+keep*((level != 0 ? .04 : .20)*(h.y-.5)*2.+line*(split > 0. ? -.26 : .13*sat(.4+base.y))*(level != 0 ? .25 : 1.));
        total += keep;
    }
    // Beds: thin hard ledges between softer, darker partings.
    float lift = (p.y+.16*p.x+.05*p.z+.05*softNoise(p.xz*3.))*scale*3.4, bed = fract(lift);
    float fade = (1.-waterSmooth(.08,.30,foot*scale*3.4))*(1.-waterSmooth(.55,.9,abs(base.y)));
    float hard = scatter(vec2(floor(lift),3.)).x;
    n.y += fade*(.34*(1.-waterSmooth(0.,.16,bed))-.24*waterSmooth(.82,.96,bed));
    tint *= 1.+fade*(.20*(hard-.5)-.34*waterSmooth(.86,.95,bed)*(1.-waterSmooth(.97,1.,bed)));
    n = normalize(n);
    return mix(tint,tint*vec3(1.03,1.,.95),hard);
}

float mapRun(vec2 p, float t, inout float fresh) {
    float lobe = softNoise(p*.42+2.7)+.35*softNoise(p*1.25+9.2);
    float beat = t*.16+.55*lobe+.30, n = floor(beat), f = beat-n;
    float power = .30+.70*softNoise(p*.26+n*5.3);
    float rise = waterSmooth(0.,.30,f)*(1.-waterSmooth(.34,1.,f));
    fresh = waterSmooth(0.,.16,f)*(1.-waterSmooth(.28,.62,f));
    return .02+.17*power*rise+.05*(softNoise(p*2.1)-.5);
}

vec3 mapWater(bool pond, vec3 p, vec3 n, vec3 pigment, vec2 uv,
                float lap, vec3 wake, vec3 eye, float t, vec2 home,
                float cloud, sampler2D tile) {
  vec3 to = eye - p;
  float range = length(to);
  vec3 V = to / range;
  float s = uv.x, depth = uv.y;
  // Patterns are laid outward on the whole land, not on the map one stands in.
  vec2 ground = p.xz + home;
  vec2 seaward = n.xz / max(n.y, .2), flow = pond ? seaward : vec2(0);
  if (pond)
    seaward = vec2(0.);
  float open = sat(length(seaward));
  float fresh = 0.;
  // Waves run up, foam and wet sand end 1.6 tiles outward. Nothing of them is
  // worked outward beyond.
  bool near = s < 1.6;
  float reach = pond   ? .3
                : near ? mapRun(ground, t, fresh) * (.35 + .65 * open)
                       : .1;
  float inside = s + reach, cover = waterSmooth(0., .05, inside);
  float foot = range * .00075 / max(V.y, .15);

  float film = max(depth, .045 * sat(inside * 1.4));
  float lift = .66 * (1. - exp(-film / .95));
  vec2 at = ground - V.xz / max(V.y, .3) * lift * cover;
  float swing = dot(at - ground, seaward);
  SeaPoint k;
  if (cover > 0.) {
    vec2 drift = vec2(0.);
    if (dot(flow, flow) > .001)
      drift = -flow * (fract(t * .23 + softNoise(ground * .31)) - .5) * 2.2;
    k = seaSkin(ground + drift, V, range, film, s, seaward, t, tile);
    if (pond) {
      k.w.height = 0.;
      k.w.breaking = 0.;
      if (dot(flow, flow) > .001) {
        // The current carries the ripples along. Two layers take turns,
        // so neither is ever seen to jump back.
        float f = fract(t * .23 + softNoise(ground * .31)),
              turn = abs(2. * f - 1.);
        vec2 other = ground - flow * (fract(f + .5) - .5) * 2.2;
        vec2 a2 = vec2(texture(tile, other * .155).rg) - .5,
               b2 = vec2(texture(tile, other.yx * .37).gr) - .5;
        k.chop = mix(k.chop,
                     (a2 * 1.2 + b2 * .95) *
                         mix(.30, 1., waterSmooth(.02, .55, film)),
                     turn) *
                 1.25;
        k.q = ground;
      }
      k.slope = k.chop * .46;
      k.s = .7; // no road of glitter on a pond
    } else {
      float calm = open * waterSmooth(5.6, 3.0, s);
      k.w.height *= calm;
      k.slope = mix(k.chop * .62, k.slope, calm);
      k.w.breaking *= .78 * open * open;
      // Out at sea two long swells cross. They run on over every map.
      float off =
          waterSmooth(4., 9., s) * (1. - waterSmooth(38., 70., range));
      if (off > 0.) {
        const vec2 one = vec2(.83, .56), two = vec2(-.42, .91);
        float a = cos(dot(ground, one) * 1.05 + t * .80 + 2.6 * k.broad),
              b = cos(dot(ground, two) * 1.72 + t * 1.05 - 1.9 * k.broad);
        vec2 roll = (one * a * .11 + two * b * .075) * off;
        k.slope += roll;
        k.chop += roll * 1.3;
      }
    }
    k.slope += wake.xy;
    k.chop += wake.xy;
    vec2 bend = -k.slope * min(film, .8) * .42;
    at += bend;
    swing += dot(bend, seaward);
  }
  float sun = waterSun(p, vec3(0,1,0)) * cloud;
  float contact = standing(p.xz);

  vec3 c = vec3(0.);
  if (depth < 2.9 || cover < 1.) {
    float here = min(s + swing, s + .4);
    float wetBed = waterSmooth(-.4, .8, here),
          fine = 1. - waterSmooth(.05, .13, foot);
    vec3 relief = vec3(0, 0, 1);
    // On dry sand 'lap' tells where feet and houses keep the wind from drawing
    // ripples.
    float still = 1. - sat(lap * 1.15);
    float strength =
        fine * open *
        (here < -.4
             ? still * waterSmooth(-.8, -1.9, here) *
                   waterSmooth(.40, .72,
                              softNoise(at * vec2(.23, .31) + 2.6)) *
                   (.35 + .65 * softNoise(at * 1.3 + 9.)) * .62
             : (.25 + .6 * ripplePatch(at * .8 + 3.)) *
                   waterSmooth(.15, .8, here));
    if (pond)
      strength = 0.;
    if (strength > .02) {
      relief =
          rippleRelief(at, here, seaward, mix(7.6, 4.6, step(-.4, here)),
                       mix(.0100, .012, wetBed) * strength);
      relief.z = mix(1., relief.z, strength);
    }
    if (!pond && here < -.8) {
      // Wind leaves low mounds and hollows in dry sand.
      vec2 q = at * vec2(.62, .95);
      float h = softNoise(q);
      relief.xy += vec2(softNoise(q + vec2(.12, 0)) - h,
                          softNoise(q + vec2(0, .12)) - h) *
                   open * waterSmooth(-.8, -2., here) * 1.1;
    }
    vec3 m = normalize(vec3(-relief.x, 1., -relief.y));
    float tone = .6 * softNoise(at * vec2(.36, .52) + 4.) +
                 .4 * softNoise(at * vec2(1.05, 1.5));
    float grain = softNoise(at * 83.) - .5;
    vec3 sand =
        pigment * (1. + .16 * (tone - .5) +
                   .045 * grain * (1. - waterSmooth(9., 20., range)));
    float wet =
        waterSmooth(-.80, -.40, s + .20 * (softNoise(ground * 1.7) - .5)) *
        (1. - waterSmooth(.1, .9, here));
    // Broad pale crowns and faint hollows keep a wide beach from going blank.
    if (!pond)
      sand *= 1. +
              .20 *
                  (waterSmooth(.30, .72, softNoise(at * .19 + 21.)) - .5) *
                  waterSmooth(-.6, -1.8, here);
    vec3 washed =
        pond ? mix(vec3(.40, .31, .16), vec3(.52, .44, .24), tone)
             : vec3(.86, .77, .56) * (1. + .14 * (tone - .5));
    sand = mix(pond ? sand : dampSand(sand, at, here - .1), washed,
               waterSmooth(-.1, pond ? .2 : .9, here));
    if (!pond)
      sand *= mix(vec3(1.), vec3(.72, .64, .57), wet);
    // Weed grows in beds where the water is about knee deep.
    float weed =
        here > .3
            ? waterSmooth(.50, .66,
                         .62 * softNoise(at * (pond ? 1.1 : .50) + 21.) +
                             .38 * softNoise(at * 3.9 + 4.)) *
                  waterSmooth(.25, 1.2, here)
            : 0.;
    sand = mix(sand,
               (pond ? vec3(.11, .20, .05) : vec3(.15, .27, .15)) *
                   (.75 + .7 * softNoise(at * 9.)),
               weed * (pond ? .85 : .70));
    float grit = 1., drift = softNoise(at * vec2(.55, 1.1) + 13.) * .7 +
                              softNoise(at * 2.3) * .3;
    float crowd =
        waterSmooth(.46, .76, drift) * waterSmooth(-.6, .5, here) * .5 +
        .05 * waterSmooth(-.8, 0., here);
    if (pond)
      crowd = .14 + .42 * waterSmooth(.35, .7, drift);
    crowd *= fine;
    vec4 big = vec4(0.), small = vec4(0.);
    if (crowd > .012)
      big = stones(at, pond ? 2.9 : 5.2, crowd * .7, sun, foot, grit),
      small = stones(at + 3.7, pond ? 6.5 : 11., crowd, sun, foot, grit);
    c = groundLight(sand * grit, m, sun, contact) *
        mix(1., relief.z, .35 + .65 * sun);
    float shiny = mix(.72, 1., waterSmooth(.2, .5, here));
    c = mix(c, small.rgb * shiny, small.a);
    c = mix(c, big.rgb * shiny, big.a);
    if (!pond && cover < 1.) {
      // The film left behind mirrors the sky until it sinks in.
      float shine =
          wet * waterSmooth(-.34, .0, inside) * (.45 + .55 * fresh);
      vec3 R = reflect(-V, normalize(m + vec3(.05 * (tone - .5), 0, 0)));
      float f = .04 + .66 * pow(1. - sat(V.y), 2.6);
      c = mix(c,
              skyGradient(R) * mix(vec3(.45, .62, .80), vec3(1.), sun),
              sat(shine * f + .30 * wet * f));
    }
    // The bed is outward of sight before it is no longer worked outward.
    c *= mix(1., 1. - waterSmooth(1.7, 2.9, depth), cover);
  }
  if (cover > 0.) {
    float gather = depth > 2.9
                       ? 0.
                       : waterSmooth(.02, .20, film) * exp2(-.9 * film) *
                             sun * (1. - waterSmooth(.06, .2, foot)) *
                             (pond ? .30 : 1.);
    vec3 under = c;
    if (gather > .02) {
      vec2 floorAt = at + .10 * k.chop;
      // Fine meshes that brighten and fade in slow patches.
      float net = causticNet(floorAt * 2.7, t * .9 + .7),
            wide = softNoise(floorAt * .9 + t * .10);
      under *=
          1. + gather * (1.05 * net * waterSmooth(.22, .80, wide) - .07);
    }
    // Each map has its own bed. Once it is outward of sight, all of them share
    // one depth, so no straight edge shows where two of them meet.
    if (!pond)
      film = mix(film, 3.15 + .9 * (k.broad - .5),
                 waterSmooth(1.9, 2.9, film) * waterSmooth(4., 8., s));
    // In a shadow the foam round a rock thins outward instead of turning to paint.
    vec3 sea = seaSurface(
        k, V, range, film, under,
        max(s > -.4 ? lap * mix(.52, 1., sun) : 0., wake.z), sun, t, tile);
    // Over the shafts one can dive into, the light gives outward.
    sea *= mix(vec3(1.), vec3(.30, .42, .62),
               waterSmooth(4., 6.6, depth));
    if (pond) {
      // Fresh water is greener at the edge and deep blue-green in the
      // middle, and a bank shades its own foot.
      sea *= mix(vec3(1., .93, .80), vec3(.80, .84, .92),
                 waterSmooth(.15, 1.9, film));
      sea *= mix(.66, 1., waterSmooth(0., .30, s));
      float race = length(flow) * lap;
      if (race > .01) {
        float body=0., foam = laceFoam(ground - flow * t * .05, .5 * race, t,
                                    .04, tile, body);
        sea = mix(sea, vec3(.92, 1., 1.) * mix(.6, 1., sun), foam * .8);
      }
    } else if (near) {
      // The rolled lip, wide on some stretches and gone on others, the lace
      // it drags back, and a torn older line farther outward.
      float along = softNoise(ground * 1.1 + t * .05),
            width = mix(.016, .060, along * along);
      float gap = waterSmooth(.22, .46,
                             .7 * along + .3 * softNoise(ground * 3.7) +
                                 .25 * fresh);
      float edge = bump((inside - .03 - .5 * width) / width) *
                   (.60 + .28 * fresh) * gap;
      float trail = waterSmooth(.03, .12, inside) *
                    exp2(-2.8 * max(inside, 0.)) * (.40 + .34 * fresh) *
                    waterSmooth(1.1, 0., s);
      float old =
          .50 *
          bump((s - .42 - .30 * (softNoise(ground * .9 - t * .06) - .5)) /
               .09) *
          waterSmooth(.45, .70, softNoise(ground * 1.4 + 23. + t * .04));
      float froth = max(max(edge, trail), old) * (.45 + .55 * open) *
                    mix(.75, 1., sun),
            body = 0.;
      float foam =
          froth > .04 ? laceFoam(ground, froth, t, .07, tile, body) : 0.;
      vec3 white =
          mix(vec3(.76, .90, .93), vec3(1.12, 1.11, 1.05), body);
      sea = mix(sea, white * mix(vec3(.52, .64, .74), vec3(1.), sun),
                foam * .88);
      c *= 1. - .10 * waterSmooth(-.06, .012, inside);
    }
    c = mix(c, sea, cover);
  }
  return c;
}

vec3 coastSurface(float id,vec3 p,vec3 n,vec3 pigment,vec2 uv,float extra,vec3 eye,float t,sampler2D tile){
vec3 to=eye-p;float range=length(to);vec3 V=to/range;extra/=255.;float sun=waterSun(p,n);float contact=id==45.?0.:standing(p.xz);
    if (id==45.) {
        // Blades and leaves are single sheets. Light either side, let the sun
        // through the thin ones and keep the stem ends in cool shade.
        vec3 N = dot(n,V) < 0. ? -n : n;
        float direct = sat(.42+.58*dot(N,waterKey));
        float through = sat(dot(-N,waterKey))*.55;
        vec3 cool = pigment*vec3(.20,.46,.58)*(.72+.28*n.y)+vec3(.002,.014,.024);
        vec3 gold = pigment*(vec3(1.46,1.17,.44)*direct+vec3(.95,1.02,.20)*through);
        float gloss = pow(sat(dot(N,normalize(V+waterKey))),18.)*uv.y;
        vec3 c = (cool+gold*sun+vec3(.30,.32,.22)*gloss*sun)*mix(.42,1.,extra);
        return airLight(c,-V,range,0.);
    }
    // Rock, wood, shell: warm bounce from the sand, the sky's blue above.
    float foot = range*.00075;
    vec3 c = pigment;
    if (id==44.) {
        c *= hewn(p,n,3.4,foot);
        c *= 1.+.10*(softNoise(p.xz*61.+p.y*47.)-.5)*(1.-waterSmooth(5.,11.,range));
    } else if (uv.y > 0.) {
        // uv: height up a trunk, and turns around it. Old frond scars.
        float around = uv.y*6.2832, lift = uv.x*8.5+.24*sin(around*2.+uv.x*3.)+.5*softNoise(vec2(uv.x*2.3,uv.y*7.));
        float ring = fract(lift), deep = .55+.75*softNoise(vec2(floor(lift)*3.7,uv.y*5.));
        float seen = 1.-waterSmooth(.12,.45,foot*8.5);
        c *= 1.-seen*deep*.42*waterSmooth(.70,.86,ring)*(1.-waterSmooth(.93,1.,ring))+seen*.08*waterSmooth(0.,.1,ring)*(1.-waterSmooth(.1,.4,ring));
        c *= 1.+.20*(softNoise(vec2(uv.y*46.,uv.x*2.1))-.5);
    }
    float direct = sat(.10+1.02*dot(n,waterKey));
    vec3 sky = vec3(.34,.47,.76)*(.62+.38*n.y);
    vec3 bounce = vec3(.30,.20,.10)*sat(.5-.6*n.y);
    c = c*((sky+bounce)*mix(.35,1.,extra)+vec3(1.42,1.18,.84)*direct*sun);
    c *= 1.-.6*contact;
    if (p.y < seaLevel && id==44. && uv.y > 0.) {
        float drop = seaLevel-p.y;
        float deep = footing(drop,uv.x,c);
        SeaPoint k = seaSkin(p.xz+V.xz/max(V.y,.12)*drop,V,range,deep,uv.x,vec2(0,-1),t,tile);
        float net = causticNet(p.xz*1.75+p.y,t*.9+.7)*exp2(-1.2*drop)*sun*waterSmooth(.02,.2,drop);
        c *= 1.+1.3*net;
        c = mix(c*.7,seaSurface(k,V,range,deep,c,.8*bump(drop/.05),sun,t,tile),waterSmooth(0.,.015,drop));
    }
    return airLight(c,-V,range,0.);
}
`;
