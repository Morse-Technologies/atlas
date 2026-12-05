// The two programs of the halftone mark.
export const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
export const FRAG = `precision mediump float;
uniform vec2 res;uniform float t;uniform vec3 bg;uniform vec3 c1;uniform vec3 c2;uniform float cell;uniform sampler2D logo;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}
void main(){
  vec2 cellId=floor(gl_FragCoord.xy/cell);
  vec2 c=(cellId+.5)*cell;                         // every dot is sized at its cell centre
  vec2 q=fract(gl_FragCoord.xy/cell)-.5;
  float size=min(res.x*.86,res.y*.62);
  vec2 lp=(c-res*vec2(.5,.52))/size+.5;
  // the mark breathes: a slow ripple runs through it and it drifts a little
  lp.x+=.016*sin(lp.y*8.+t*.9)+.012*sin(t*.35);
  lp.y+=.012*sin(lp.x*7.+t*.7)+.010*cos(t*.3);
  vec4 m=texture2D(logo,lp);
  float inside=step(.0,lp.x)*step(lp.x,1.)*step(.0,lp.y)*step(lp.y,1.);
  float shape=m.r*inside;
  // a bright pass sweeps across the mark every few seconds
  float sw=fract(t*.08)*2.6-.8;
  float band=smoothstep(.22,0.,abs((lp.x*.8+lp.y*.6)-sw));
  // quiet drifting field behind it
  vec2 uv=c/res.y;
  float f=fbm(uv*1.5+vec2(t*.035,-t*.02));
  f=smoothstep(.4,1.,f)*.34;
  float r=max(f,shape*(.5+.12*band))+band*.08*step(.1,f+shape);
  float a=1.-smoothstep(r-.06,r+.06,length(q));
  vec3 ink=mix(c2,c1,m.g*inside);                  // inner mark in teal, outer in ink
  vec3 col=shape>.2?ink:mix(c1,c2,.35);
  gl_FragColor=vec4(mix(bg,col,a*step(.03,r)),1.);
}`;
