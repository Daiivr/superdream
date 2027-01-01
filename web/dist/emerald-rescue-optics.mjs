// Superdream MeadowFocus.swift / Meadow/Post.metal: original stage focal
// band, half-size weighted far layer, 19-tap aperture and pressure lens.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
export function nativeFocus(camera,subjects,height,previous=null){
 if(!subjects.length)return null;
 const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),e=clip.elements,a=new T.Vector2(e[3],e[11]).normalize(),d=subjects.map(p=>a.x*p.x+a.y*p.z),goal=new T.Vector2(Math.min(...d),Math.max(...d)),reach=previous?.clone()||goal.clone();
 if(reach.distanceTo(goal)>12)reach.copy(goal);else reach.lerp(goal,.12);
 reach.x=Math.min(reach.x,goal.x+2);reach.y=Math.max(reach.y,goal.y-2);
 const near=Math.min(...subjects.map(p=>e[3]*p.x+e[7]*.5+e[11]*p.z+e[15]));
 if(near<=.001)return null;
 return{back:clip.clone().invert(),axis:new T.Vector4(a.x,a.y,reach.x,reach.y),range:new T.Vector4(1.6,9,0,near),radius:.0096*Math.hypot(e[1],e[5],e[9])/near*height*.5,reach};
}
export function nativeDefocus(f,x,y,depth){
 const q=new T.Vector4(x*2-1,y*2-1,depth*2-1,1).applyMatrix4(f.back),along=(q.x*f.axis.x+q.z*f.axis.y)/q.w,u=Math.min(1,Math.max(0,(along-f.axis.w-f.range.x)/(f.range.y-f.range.x)));return u*u*(3-2*u)
}
const vertex='in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}';
const focal=`uniform sampler2D depthMap;uniform mat4 back;uniform vec4 axis,band;float defocus(vec2 uv,float depth){vec4 q=back*vec4(uv*2.-1.,depth*2.-1.,1.);return smoothstep(band.x,band.y,dot(q.xz/q.w,axis.xy)-axis.w);}`;
const halfFrag=`uniform sampler2D image;${focal}in vec2 uv;out vec4 color;void main(){ivec2 maxp=textureSize(image,0)-1,base=2*ivec2(gl_FragCoord.xy);vec4 sum=vec4(0),plain=vec4(0);float far=0.;for(int i=0;i<4;i++){ivec2 p=min(base+ivec2(i&1,i>>1),maxp);vec4 c=texelFetch(image,p,0);float b=defocus((vec2(p)+.5)/(vec2(maxp)+1.),texelFetch(depthMap,p,0).r)*(1.-c.a);plain+=c;sum+=vec4(c.rgb,1.)*b;far+=b;}color=vec4(sum.a>.001?sum.rgb/sum.a:plain.rgb*.25,far*.25);}`;
const apertureFrag=`uniform sampler2D halfImage;uniform float apertureRadius;in vec2 uv;out vec4 color;void main(){vec4 mid=texture(halfImage,uv);vec2 px=1./vec2(textureSize(halfImage,0));float reach=apertureRadius*(mid.a>0.?mid.a:1.);vec4 far=vec4(0);for(int i=0;i<19;i++){float r=i==0?0.:i<7?.5:1.;if(reach+1.001<apertureRadius*r)break;float a=i<7?1.0472*float(i):.5236*float(i)+.2618;vec4 s=texture(halfImage,uv+px*apertureRadius*r*vec2(cos(a),sin(a)));float w=clamp(min(reach,apertureRadius*max(s.a,0.))-apertureRadius*r+1.,0.,1.)*clamp(4.*s.a,0.,1.);far+=vec4(s.rgb,1.)*w;}color=vec4(far.a>.01?far.rgb/far.a:mid.rgb,1.);}`;
// Native pressure ripple, vertical UV is inverted relative to Metal. Native
// creature matte and 1.8/1870 inside key line keep the silhouettes sharp.
const compositeFrag=`uniform sampler2D image,farImage;uniform vec4 crests[3],ripple;uniform float focusOn;${focal}in vec2 uv;out vec4 fragColor;
#define gl_FragColor fragColor
void main(){vec2 st=uv;vec2 metric=vec2(ripple.z,1.),dir=ripple.xy,side=vec2(-dir.y,dir.x);if(ripple.w>0.)for(int i=0;i<3;i++){vec4 c=crests[i];if(c.w<=0.||c.z<=0.)continue;vec2 relative=(st-c.xy)*metric/c.z;float y=dot(relative,side),band=(dot(relative,dir)+.36*y*y)/.16,pulse=.13*c.w*c.z*sin(2.*band)*exp2(-band*band-y*y);st+=(dir+.72*y*side)*pulse/metric;}
 vec4 surface=texture(image,st);vec3 c=surface.rgb;if(focusOn>0.){float b=defocus(st,texture(depthMap,st).r);c=mix(c,texture(farImage,st).rgb,smoothstep(0.,.4,b)*(1.-surface.a));}
 if(surface.a>.02){vec2 size=vec2(textureSize(image,0)),px=1.8/1870.*max(size.x,size.y)/size;float coverage=min(min(texture(image,st+px).a,texture(image,st-px).a),min(texture(image,st+vec2(px.x,-px.y)).a,texture(image,st+vec2(-px.x,px.y)).a));coverage=max(coverage,1.-surface.a);coverage=1.-smoothstep(.5,.94,surface.a-coverage);c=mix(c*vec3(.31,.34,.41),c,coverage);}
 gl_FragColor=vec4(mix(1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,12.92*c,lessThanEqual(c,vec3(.0031308))),1.);
}`;
export class RescueOptics{
 constructor(renderer){this.renderer=renderer;this.scene=new T.Scene();this.camera=new T.Camera();this.mesh=new T.Mesh(new T.PlaneGeometry(2,2));this.mesh.frustumCulled=false;this.scene.add(this.mesh);
 const target=(depth=false)=>{const rt=new T.WebGLRenderTarget(2,2,{depthBuffer:depth,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});if(depth){rt.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);rt.depthTexture.minFilter=rt.depthTexture.magFilter=T.NearestFilter;}return rt};
 this.picture=target(true);this.half=target();this.far=target();
 this.u={image:{value:this.picture.texture},depthMap:{value:this.picture.depthTexture},back:{value:new T.Matrix4()},axis:{value:new T.Vector4()},band:{value:new T.Vector4()},halfImage:{value:this.half.texture},farImage:{value:this.far.texture},apertureRadius:{value:0},focusOn:{value:0},crests:{value:Array.from({length:3},()=>new T.Vector4())},ripple:{value:new T.Vector4()}};
 const make=fragmentShader=>new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:vertex,fragmentShader:'precision highp float;precision highp int;\n'+fragmentShader,uniforms:this.u,depthTest:false,depthWrite:false,blending:T.NoBlending});
 this.materials=[make(halfFrag),make(apertureFrag),make(compositeFrag)];this.sky=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:vertex,fragmentShader:'precision highp float;uniform vec3 skyColor;out vec4 color;void main(){color=vec4(skyColor,0.);}',uniforms:{skyColor:{value:new T.Color().setRGB(.52,.78,1)}},depthTest:false,depthWrite:false,blending:T.NoBlending});this.reach=null
 }
 reset(){this.reach=null}
 draw(scene,camera,subjects,ink,quiet=false){const r=this.renderer,s=r.getDrawingBufferSize(new T.Vector2()),w=Math.max(2,s.x),h=Math.max(2,s.y),hw=Math.ceil(w/2),hh=Math.ceil(h/2);this.picture.setSize(w,h);this.half.setSize(hw,hh);this.far.setSize(hw,hh);
 // Native Renderer clears the outdoor scene to (.52,.78,1,0). Three's
 // premultiplied transparent clear can zero the sky RGB, causing black
 // holes between leaves on close-up capture shots. Write the exact native
 // clear in the color target without touching the creature matte or depth.
 const bg=scene.background,oldColor=r.getClearColor(new T.Color()).clone(),oldAlpha=r.getClearAlpha(),oldClear=r.autoClear;scene.background=null;r.setClearColor(bg||oldColor,0);r.setRenderTarget(this.picture);r.clear();this.sky.uniforms.skyColor.value.copy(bg||oldColor);this.mesh.material=this.sky;r.autoClear=false;r.render(this.scene,this.camera);r.render(scene,camera);r.autoClear=oldClear;scene.background=bg;r.setClearColor(oldColor,oldAlpha);
 const f=quiet?null:nativeFocus(camera,subjects,h,this.reach),u=this.u;u.focusOn.value=f?1:0;
 const pass=(i,t)=>{this.mesh.material=this.materials[i];r.setRenderTarget(t);r.render(this.scene,this.camera)};
 if(f){this.reach=f.reach;u.back.value.copy(f.back);u.axis.value.copy(f.axis);u.band.value.copy(f.range);u.apertureRadius.value=f.radius*hh/h;pass(0,this.half);pass(1,this.far)}
 u.ripple.value.set(0,0,w/h,0);for(const c of u.crests.value)c.set(0,0,0,0);if(!quiet&&ink?.direction){const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),d=ink.direction,e=clip.elements,dir=new T.Vector2(e[0]*d.x+e[8]*d.z,e[1]*d.x+e[9]*d.z);dir.x*=w/h;dir.normalize();u.ripple.value.set(dir.x,dir.y,w/h,1);for(let i=0;i<3;i++){const f=ink.fronts[i];if(!f)continue;const q=new T.Vector4(...f.point.toArray(),1).applyMatrix4(clip);if(q.w>0)u.crests.value[i].set(.5+.5*q.x/q.w,.5+.5*q.y/q.w,.5*2.58/q.w,f.power)}}
 pass(2,null)
 }
 dispose(){this.picture.dispose();this.half.dispose();this.far.dispose();this.mesh.geometry.dispose();this.materials.forEach(m=>m.dispose());this.sky.dispose()}
}
