export const VERTEX = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 uv;`;
const OUT = `${HEAD}out vec4 o;`;
export const SHADERS = {
    copy: `${OUT}uniform sampler2D source;void main(){o=texture(source,uv);}`,
    /** A bell curve, once across and once down. */
    blur: `${OUT}uniform sampler2D source;uniform vec2 dir;uniform float sigma;void main(){
  vec4 s=texture(source,uv);float n=1.;int reach=int(min(ceil(sigma*3.),96.));
  for(int i=1;i<=reach;i++){float x=float(i),k=exp(-.5*x*x/(sigma*sigma));s+=k*(texture(source,uv+dir*x)+texture(source,uv-dir*x));n+=2.*k;}
  o=s/n;}`,
    /**
     * How bright the shape is: grey, with a white glow from its edges inward and, if you like, one outward.
     * Red is the brightness, which becomes a shift in time. Green is how much of the place is covered.
     */
    map: `${OUT}uniform sampler2D shape,wide,near;uniform float fill,strength,outer,stripes,gap,sigma;uniform vec2 area;
float bell(float x){return 1./(1.+exp(-1.7*x));}
void main(){
  float a=texture(shape,uv).r,inside=texture(near,uv).r;
  if(stripes>0.){float w=area.x/stripes,x=(fract(uv.x*stripes)-.5)*w,h=.5*(w-gap);a=gap>0.?clamp(h-abs(x)+.5,0.,1.):1.;inside=bell((h-x)/sigma)+bell((h+x)/sigma)-1.;}
  float g=outer*strength*min(1.,2.*texture(wide,uv).r),n=strength*clamp(2.*(1.-inside),0.,1.);
  float light=1.-(1.-fill)*(1.-n);o=vec4(a*light+(1.-a)*mix(light,g,min(1.,outer*5.)),a+(1.-a)*g,0.,1.);}`,
    /** A soft edge: one softness for the brightness, one for the cover. */
    edge: `${OUT}uniform sampler2D source;uniform vec2 dir;uniform vec2 sigma;void main(){
  vec2 s=texture(source,uv).rg,n=vec2(1.);int reach=int(min(ceil(max(sigma.x,sigma.y)*3.),40.));
  for(int i=1;i<=reach;i++){float x=float(i);vec2 k=exp(-.5*x*x/(sigma*sigma));s+=k*(texture(source,uv+dir*x).rg+texture(source,uv-dir*x).rg);n+=2.*k;}
  o=vec4(s/n,0.,1.);}`,
    /** Where on the wheel every place stands: a ramp from top to bottom, bent by smooth noise. Written as eight waves. */
    waves: `${HEAD}layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;layout(location=3)out vec4 o3;
uniform sampler2D grid;uniform vec2 span,middle,shift;uniform float warp,cell,size,height;
vec2 corner(vec2 i){return texelFetch(grid,ivec2(mod(i,size)),0).rg;}
float noise(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(dot(corner(i),f),dot(corner(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),mix(dot(corner(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(corner(i+1.),f-1.),u.x),u.y);}
vec2 e(float k,float a){return vec2(cos(k*a),sin(k*a));}
void main(){
  vec2 q=(vec2(uv.x,1.-uv.y)-middle)*span;float a=6.28318531*(-q.y+warp*noise(q/cell+shift+size*.5))/height;
  o0=vec4(e(1.,a),e(2.,a));o1=vec4(e(3.,a),e(4.,a));o2=vec4(e(5.,a),e(6.,a));o3=vec4(e(7.,a),e(8.,a));}`,
    /**
     * The picture. Every place shows its own moment, and the eight waves are turned to that moment and added up. In the
     * video all colours pass within a pixel or two on the edge. The eye sees
     * their average there: a thin dark line, and a light one around it.
     */
    paint: `${OUT}uniform sampler2D map,w0,w1,w2,w3;uniform float time,reach,line;uniform vec3 tint;uniform vec3 mean,cosine[8],sine[8];
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec2 m=texture(map,uv).rg;if(m.g<.002){o=vec4(0.);return;}
  float a=6.28318531*(time+(m.r*2.-1.)*reach);vec2 turn=vec2(cos(a),sin(a)),r=turn;vec3 c=mean;
  vec4 w[4]=vec4[4](texture(w0,uv),texture(w1,uv),texture(w2,uv),texture(w3,uv));
  for(int i=0;i<8;i++){vec4 q=w[i/2];vec2 z=(i&1)==0?q.xy:q.zw;c+=cosine[i]*(z.x*r.x-z.y*r.y)+sine[i]*(z.x*r.y+z.y*r.x);r=vec2(r.x*turn.x-r.y*turn.y,r.x*turn.y+r.y*turn.x);}
  float beyond=1.-m.g;c=mix(c,c*tint*tint*.34,line*smoothstep(0.,.2,beyond));c=mix(c,mix(vec3(1.),tint*tint,.55),line*smoothstep(.48,.88,beyond));c=clamp(c+(grain(gl_FragCoord.xy)-.5)/255.,0.,1.);o=vec4(c,1.)*m.g;}`,
    /** The wide light: only what is bright enough. */
    pick: `${OUT}uniform sampler2D source;uniform float threshold;void main(){vec3 c=texture(source,uv).rgb;o=vec4(max(c-threshold,0.)/(1.-threshold),1.);}`,
    final: `${OUT}uniform sampler2D source,glow;uniform float light,grain,frame,unit;
vec3 dust(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973)+frame*.618);q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
void main(){
  vec4 s=texture(source,uv);vec3 g=texture(glow,uv).rgb*light;
  if(grain>0.){vec2 p=floor(gl_FragCoord.xy/unit);vec3 n=(dust(p)+dust(p+19.7)+dust(p+71.3)-1.5)*2.;s.rgb=clamp(s.rgb+n*grain*.19*sqrt(max(s.rgb*(1.-s.rgb),0.)),0.,s.a);}
  float a=max(s.a,max(g.r,max(g.g,g.b)));o=vec4(min(s.rgb+g,1.),min(a,1.));}`,
};
