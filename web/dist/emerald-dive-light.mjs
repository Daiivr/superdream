// Literal GLSL translation of Superdream DiveLight.h and DiveLens.metal.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import * as T from "./vendor/three/three.module.min.js";
export const DIVE_BEND_GLSL=`float diveSat(float x){return clamp(x,0.,1.);}
float diveSmooth(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
// Current, refraction and silhouettes all use coordinates relative to the
// original dive point. A streamed route changes the origin, never the time.
vec2 diveBend(vec3 p, vec2 delta, vec2 velocity, float t) {
    float flow = sin(dot(p.xz, vec2(.83,1.67)) + 1.47*t);
    float eddy = cos(dot(p.zx, vec2(-.54,.61)) + .76*t);
    float depth = diveSmooth(.025, 1.3, p.y)*(1.+.45*sin(.31*t+.12*(p.x+p.z)));
    float drag = exp2(-1.38*dot(delta,delta));
    vec2 curl = vec2(.155*flow+.10*eddy,.07*flow-.085*eddy);
    return depth*(curl+drag*(.54*delta+.21*velocity));
}

`;
export const DIVE_FIELD_GLSL=`float diveSat(float x){return clamp(x,0.,1.);}
float diveSmooth(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
// A shoal passing between the swimmer and the sun. Integrate their soft
// shadows into the caustics rather than drawing stamps over the player.
float diveShoal(vec2 light, float t) {
    vec2 q = mat2(.935,.355,-.355,.935)*light;
    q.x -= t*.83;
    vec2 period = vec2(15,9);
    vec2 cell = floor(q/period+.5);
    q -= period*cell;
    float order = cell.x*4.3 + cell.y*1.88;
    q -= vec2(1.42*sin(order),.97*cos(order+1.35)+.23*sin(.88*t+order));
    if (any(greaterThan(abs(q),vec2(3.5,2.6)))) return 1.;
    float shade = 0.;
    for (int i=0; i<6; ++i) {
        float phase = order+float(i)*2.28;
        vec2 lane = vec2(1.07-.61*abs(2.-float(i)), .46*float(i)-1.19);
        lane.x += .69*cos(phase)+.32*sin(.97*t-phase);
        lane.y += .25*sin(phase+.71*t);
        vec2 d = (q-lane)*(.98+.26*cos(phase));
        d.y += .064*sin(2.*d.x+phase+6.1*t)*diveSmooth(.18,.51,-d.x);
        vec2 body = (d-vec2(.03,0))*vec2(2.48,8.97-2.5*d.x);
        float fork = abs(d.y)-.082+.75*(d.x+.46);
        float tail = max(abs(d.x+.46)-.103,max(fork,-fork-.092));
        float fin = abs(d.x-.14+1.17*abs(d.y))+.42*abs(d.y);
        float strength = 1.-diveSmooth(.15,2.3,dot(body,body));
        strength += .7*(1.-diveSmooth(-.06,.13,tail));
        strength += .5*(1.-diveSmooth(.0,.20,fin));
        shade = max(shade,strength);
    }
    return 1. - .46*diveSat(shade);
}

// Light gathers where the surface bends like a lens: knots of light joined by
// threads that swell, thin out and break. x: the threads, y: their soft glow.
vec2 diveNet(vec2 p, float t) {
    vec2 q = p + .30*sin(p.yx*1.31+vec2(.53,-.47)*t) + .13*sin(p.yx*3.3+vec2(-.9,.8)*t);
    vec2 w = q + .11*sin(q.yx*5.1+vec2(1.3,-1.1)*t), k = floor(w);
    vec3 nearest = vec3(8.);
    for (int j=-1; j<=1; ++j) for (int h=-1; h<=1; ++h) {
        vec2 c = k+vec2(h,j);
        vec2 s = fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);
        vec2 d = c+.5+.40*sin(6.283*s+.71*t)-w;
        float e = dot(d,d);
        nearest = e<nearest.x ? vec3(e,nearest.xy) : e<nearest.y ? vec3(nearest.x,e,nearest.y) : vec3(nearest.xy,min(nearest.z,e));
    }
    vec3 distant = sqrt(nearest);
    float seam = distant.y-distant.x, knot = exp2(-5.5*(distant.z-distant.x));
    // Patches of the surface are smooth and focus hardly any light.
    vec2 slow = p*.43+vec2(.21,-.13)*t;
    float swell = .5+.5*sin(slow.x+1.7*sin(slow.y))*cos(1.3*slow.y-.8*slow.x);
    float width = mix(34.,9.,diveSat(.15+.45*swell+.7*knot));
    float strand = exp2(-width*seam)*(.10+.42*swell*swell+1.25*knot);
    return vec2(strand, exp2(-3.4*seam)*(.25+.75*swell));
}

// The net on the ground. Soft lines of uneven thickness that fade out along
// their length, and a finer sheet crossing them. Where both meet it glints.
float diveThreads(vec2 p, float t) {
    vec2 q = p + .24*sin(p.yx*1.7+vec2(.61,-.53)*t) + .09*sin(p.yx*4.3+vec2(-.9,.8)*t);
    vec2 k = floor(q);
    vec3 nearest = vec3(8.);
    for (int j=-1; j<=1; ++j) for (int h=-1; h<=1; ++h) {
        vec2 c = k+vec2(h,j);
        vec3 s = fract(c.xyx*vec3(.1031,.1030,.0973));
        s += dot(s,s.yzx+33.33);
        // Two parabolas in place of a sine.
        vec2 way = 2.*fract((s.xx+s.yz)*s.zy+.132*t)-1.;
        vec2 d = c+.5+1.68*way*(1.-abs(way))-q;
        float e = dot(d,d);
        nearest = e<nearest.x ? vec3(e,nearest.xy) : e<nearest.y ? vec3(nearest.x,e,nearest.y) : vec3(nearest.xy,min(nearest.z,e));
    }
    vec3 distant = sqrt(nearest);
    float seam = distant.y-distant.x, knot = exp2(-6.*(distant.z-distant.x));
    float swell = .5+.5*sin(1.1*p.x+1.6*sin(.9*p.y-.4*t))*cos(1.3*p.y-.7*p.x+.5*t);
    float width = mix(150.,22.,diveSat(.08+.62*swell*swell+.5*knot));
    return exp2(-width*seam*seam)*(.14+.62*swell*swell+.55*knot);
}
float diveLace(vec2 p, float t) {
    float a = diveThreads(p*2.05+vec2(.10,-.06)*t,t);
    // The sheet that crosses it: two families of bent lines, finer and faster.
    vec2 q = mat2(.80,.60,-.60,.80)*p*4.6-vec2(.41,.23)*t;
    vec2 line = sin(q+1.5*sin(.73*q.yx+vec2(.7,-.9)*t));
    vec2 soft = .5+.5*sin(.47*q.yx+vec2(1.7,.4)-.3*t);
    vec2 thin = exp2(-mix(vec2(26.),vec2(7.),soft)*line*line)*soft;
    float b = thin.x+thin.y;
    return .52*a+.27*b+.62*a*b;
}

// Water scatters the sun, so shadows are wide and never dark. The samples lie
// in the surface itself, which keeps a slope from shading itself.
vec3 diveLight(vec3 c, vec3 p, vec3 n, vec3 eye, vec2 player,
                               vec4 water, float sun, bool actor) {
    float t = water.z;
    vec2 world = p.xz+water.xy;
    vec3 V = normalize(eye-p);
    // A refracted key sweeps over rocks, costumes and the seafloor on
    // the same plane. Distinct scales and velocities break up the cells.
    vec2 plane = world + p.y*vec2(-.52,.27);
    float clear = diveSat((sun-.52)/.48);
    float lace = diveLace(plane,t)*(.22+.78*clear);
    vec2 shafts = vec2(dot(plane,vec2(.77,.49)),dot(plane,vec2(.41,-.89)));
    float window = .56+.34*sin(shafts.x*1.44+.36*t+.48*cos(shafts.y));
    float beam = diveSmooth(.51,.9,window)*(.67+.33*cos(shafts.x*8.6-.41*t));
    float exposure = actor ? .76 : mix(diveShoal(plane,t),1.,diveSmooth(1.1,1.9,p.y));  // none above the fish
    float key = diveSat(.36+.76*dot(n,normalize(vec3(.52,1.,-.27))))*sun*exposure;
    vec2 xy = p.xz - player;
    float range = length(xy);
    float away = max(0.,player.y-p.z);
    float distanceFog = 1.-exp2(-.0165*pow(max(range-2.4+.45*away,0.),1.75));
    // Deeper down and further off the lines run together and fade.
    float net = mix(.62,1.,diveSmooth(0.,3.5,p.y))*exp2(-.14*max(range-2.5,0.))*(.45+.55*diveSat(n.y));
    float shade = actor ? 1. : 1.-.39*exp2(-2.39*dot(xy,xy));
    float edge = pow(1.-diveSat(dot(V,n)),3.);
    vec3 blue = vec3(.033,.23,.34);
    vec3 trans = actor ? vec3(.71,.88,.91) : vec3(.28,.56,.74);
    c *= trans*(.76+(.39+.44*window)*key)*shade*(actor ? 1. : .58+.42*exposure);
    vec3 bounce = vec3(.053,.39,.49)*(.16+.115*max(0.,-n.y));
    c += bounce + edge*vec3(.09,.31,.36)*(actor ? .76 : .32);
    c += (c+.24)*vec3(.21,.77,.82)*(.17*beam+.08+lace*(actor ? .40 : .92)*net)*max(key,.10*exposure);
    // Red goes first, then green. What is far keeps only the colour of the water.
    c *= mix(vec3(1),vec3(.42,.86,1.),diveSat(range*.085));
    vec3 abyss = mix(blue,vec3(.008,.085,.205),.45+.4*distanceFog+.1*sin(.4*shafts.y));
    c = mix(c, abyss, distanceFog*.94);
    return c;
}

float diveShade(sampler2DShadow depth, vec3 p,vec3 n,mat4 light){
 vec3 T=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),B=cross(n,T);
 vec3 at=(light*vec4(p+.10*n,1.)).xyz,dx=(light*vec4(T,0.)).xyz,dy=(light*vec4(B,0.)).xyz;
 float lit=0.,allWeight=0.;vec2 way=vec2(1,0);
 for(int i=0;i<12;++i){float r=sqrt((float(i)+.5)/12.),weight=1.15-r*r;vec3 s=at+.95*r*(dx*way.x+dy*way.y);
 way=vec2(-.73737*way.x-.67549*way.y,.67549*way.x-.73737*way.y);
 vec2 st=s.xy*.5+.5;float rim=clamp(20.*min(min(st.x,1.-st.x),min(st.y,1.-st.y)),0.,1.);
 lit+=weight*mix(1.,texture(depth,vec3(st,s.z*.5+.5-.0006)),rim);allWeight+=weight;}
 return .52+.48*lit/allWeight;
}
`;
export const DIVE_LENS_GLSL=`float diveSat(float x){return clamp(x,0.,1.);}
float diveSmooth(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
// Light gathers where the surface bends like a lens: knots of light joined by
// threads that swell, thin out and break. x: the threads, y: their soft glow.
vec2 diveNet(vec2 p, float t) {
    vec2 q = p + .30*sin(p.yx*1.31+vec2(.53,-.47)*t) + .13*sin(p.yx*3.3+vec2(-.9,.8)*t);
    vec2 w = q + .11*sin(q.yx*5.1+vec2(1.3,-1.1)*t), k = floor(w);
    vec3 nearest = vec3(8.);
    for (int j=-1; j<=1; ++j) for (int h=-1; h<=1; ++h) {
        vec2 c = k+vec2(h,j);
        vec2 s = fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);
        vec2 d = c+.5+.40*sin(6.283*s+.71*t)-w;
        float e = dot(d,d);
        nearest = e<nearest.x ? vec3(e,nearest.xy) : e<nearest.y ? vec3(nearest.x,e,nearest.y) : vec3(nearest.xy,min(nearest.z,e));
    }
    vec3 distant = sqrt(nearest);
    float seam = distant.y-distant.x, knot = exp2(-5.5*(distant.z-distant.x));
    // Patches of the surface are smooth and focus hardly any light.
    vec2 slow = p*.43+vec2(.21,-.13)*t;
    float swell = .5+.5*sin(slow.x+1.7*sin(slow.y))*cos(1.3*slow.y-.8*slow.x);
    float width = mix(34.,9.,diveSat(.15+.45*swell+.7*knot));
    float strand = exp2(-width*seam)*(.10+.42*swell*swell+1.25*knot);
    return vec2(strand, exp2(-3.4*seam)*(.25+.75*swell));
}

// MARK: the finished picture, seen through the water

// The upper part of the picture bends with the swell. Below that all is still.
vec2 diveSway(vec2 uv, float aspect, vec4 sea) {
    float k = diveSmooth(.46,.02,uv.y), t = sea.z;
    vec2 q = vec2(uv.x*aspect,uv.y)+.02*sea.xy;
    vec2 bend = vec2(sin(19.*q.y+2.1*t+3.*sin(4.3*q.x+.6*t)),
                         .6*sin(15.*q.x-1.7*t+2.*cos(6.*q.y+.8*t)));
    return uv+bend*(.0052*k*k+.0009*k)/vec2(aspect,1.);
}

// The surface from below, along the upper edge, and the light falling through it.
vec3 diveCeiling(vec3 c, vec2 uv, float aspect, vec4 sea) {
    float t = sea.z;
    vec2 q = vec2((uv.x-.5)*aspect,uv.y);
    // Shafts fan out from a sun above the picture and swing with the swell.
    vec2 lamp = vec2(.34*aspect-.012*sin(.3*t),-.62);
    vec2 ray = q-lamp;
    float turn = ray.x/max(ray.y,.05)+.011*sea.x;
    float broad = sin(9.*turn+.23*t+1.3*sin(3.7*turn-.17*t));
    float fine = sin(31.*turn-.51*t+2.*sin(8.*turn+.29*t));
    float shaft = diveSmooth(.15,1.,.72*broad+.34*fine);
    shaft *= .55+.45*sin(67.*turn+.9*t+3.*broad);
    float reach = diveSmooth(.92,.05,uv.y+.06*sin(5.*turn+.4*t));
    float veil = shaft*reach*reach;
    c += (vec3(.10,.30,.32)+.32*c)*veil;
    // Nearer the surface the water itself is brighter.
    float lift = diveSmooth(.55,0.,uv.y);
    c = mix(c,vec3(.10,.47,.56),.34*lift*lift);
    // The surface is a level sheet, nearest at the top and far at its lower edge.
    float edge = .185+.012*sin(3.1*q.x+.05*sea.x+.7*t)+.007*sin(8.3*q.x-1.1*t);
    float s = 1.-uv.y/edge;
    if (s <= 0.) return c;
    float distancePlane = .55/(s+.13);
    vec2 sheet = vec2(q.x*distancePlane*4.1,distancePlane*3.3)+vec2(.45,-.45)*sea.xy;
    vec2 swell = sheet+.27*sin(sheet.yx*1.3+vec2(1.1,-.9)*t);
    vec2 net = diveNet(swell,1.5*t);
    // Straight up one looks out into the daylight, at a slant only the reef
    // is mirrored. The window breaks into flakes at its rim.
    vec2 w = vec2(q.x-.16*aspect,(uv.y+.05)*2.7)/vec2(.62*aspect,.47);
    float window = diveSmooth(1.15,.25,length(w)+.35*(net.y-.5)+.12*sin(3.*swell.x+2.*t));
    vec3 deep = vec3(.045,.30,.41), day = vec3(.27,.80,.86);
    vec3 sky = mix(deep,day,diveSat(.08+.46*window+.50*net.y*(.35+.65*window)));
    // Broad facets of the swell, then the seams. Far away they run together.
    sky += vec3(.16,.22,.20)*window*sin(1.9*swell.y+1.1*sin(1.3*swell.x-.8*t)+1.2*t);
    sky += vec3(.70,.80,.74)*net.x*(.30+.80*window)*diveSmooth(.05,.55,s);
    float cover = diveSmooth(0.,.62,s)*(.72+.28*window);
    return mix(c,sky,cover);
}
`;
export const DIVE_LENS_VERTEX='in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}';
export const DIVE_LENS_FRAGMENT=`precision highp float;uniform sampler2D picture;uniform vec4 sea;uniform float aspect;in vec2 uv;out vec4 fragColor;${DIVE_LENS_GLSL}
void main(){vec2 seen=vec2(uv.x,1.-uv.y),s=diveSway(seen,aspect,sea);vec3 c=texture(picture,vec2(s.x,1.-s.y)).rgb;c=diveCeiling(c,seen,aspect,sea);fragColor=vec4(mix(1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,12.92*c,lessThanEqual(c,vec3(.0031308))),1.);}`;
export class DiveLens{
 constructor(renderer){this.renderer=renderer;this.target=new T.WebGLRenderTarget(2,2);this.scene=new T.Scene();this.camera=new T.Camera();this.mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:DIVE_LENS_VERTEX,fragmentShader:DIVE_LENS_FRAGMENT,uniforms:{picture:{value:this.target.texture},sea:{value:new T.Vector4()},aspect:{value:1}}});this.mesh=new T.Mesh(new T.PlaneGeometry(2,2),this.mat);this.mesh.frustumCulled=false;this.scene.add(this.mesh)}
 draw(scene,camera,sea){const r=this.renderer,size=r.getDrawingBufferSize(new T.Vector2());if(this.target.width!==size.x||this.target.height!==size.y)this.target.setSize(size.x,size.y);this.mat.uniforms.sea.value.set(...sea);this.mat.uniforms.aspect.value=size.x/size.y;r.setRenderTarget(this.target);r.clear();r.render(scene,camera);r.setRenderTarget(null);r.render(this.scene,this.camera)}
 dispose(){this.target.dispose();this.mat.dispose();this.mesh.geometry.dispose()}
}
