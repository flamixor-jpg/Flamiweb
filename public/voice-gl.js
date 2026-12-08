/* FLAMI AI — 3D-сфера голосового режима на WebGL. Подключается из voice.js.
   Если WebGL недоступен или шейдер не собрался, остаётся прежняя 2D-версия. */
(function () {
  const ov = document.querySelector(".voice-overlay");
  const cv2 = document.getElementById("vCanvas");
  const stage = document.querySelector(".v-stage");
  if (!ov || !stage) return;

  const cv = document.createElement("canvas");
  cv.id = "vGL";
  stage.appendChild(cv);
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) { cv.remove(); return; }

  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uTime,uAmp,uDim,uIntro,uOct,uTheme,uSteps;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){if(float(i)>=uOct)break;s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec3 rotY(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);}
float crk(vec2 x){vec2 i=floor(x),f=fract(x);float d1=9.,d2=9.;
 for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=vec2(float(a),float(b));
  vec2 o=vec2(h31(vec3(i+g,1.)),h31(vec3(i+g,2.)));
  float r=length(g+o-f);if(r<d1){d2=d1;d1=r;}else if(r<d2)d2=r;}
 return d2-d1;}
float rdg(float x){return 1.-abs(2.*x-1.);}
float mote(vec2 p,float sc,float vy,float sz,float seed,float tw,float t){
 vec2 g=p*sc+vec2(0.,vy*t); vec2 id=floor(g),fr=fract(g)-.5;
 float h=h31(vec3(id,seed)); if(h<.86) return 0.;
 vec2 off=(vec2(h31(vec3(id,seed+1.)),h31(vec3(id,seed+2.)))-.5)*.6;
 return smoothstep(sz,0.,length(fr-off))*mix(1.,.45+.55*sin(t*3.+h*40.),tw);
}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*uRes)/(.5*uRes.y);
 float t=uTime,d=length(p),ang=atan(p.y,p.x),th=uTheme;
 float e=1.-pow(1.-clamp(uIntro,0.,1.),3.);
 float R=.4*(.55+.45*e)*(1.+uAmp*.04*sin(t*5.));
 vec3 c1,c2,c3;
 if(th<.5){c1=vec3(1.,.45,.85);c2=vec3(.6,.15,.8);c3=vec3(1.,.9,.98);}
 else if(th<1.5){c1=vec3(1.,.25,.1);c2=vec3(.45,.03,.06);c3=vec3(1.,.72,.25);}
 else{c1=vec3(.55,.4,1.);c2=vec3(.2,.1,.7);c3=vec3(.45,.85,1.);}
 float sp=.35+uAmp*.9;
 vec3 col=vec3(0.); float a=0.;
 col+=c2*.5*fbm(vec3(p*1.7,t*.06))*(1.-smoothstep(.15,1.,d));
 col+=c1*exp(-d*2.4)*.14*(.6+uAmp);
 col+=c1*pow(abs(sin(ang*7.+t*.25)),10.)*exp(-d*3.2)*.06*(.5+uAmp);
 if(d<R){
  float z=sqrt(R*R-d*d); vec3 n=vec3(p,z)/R;
  vec3 acc=vec3(0.); float tr=1.; float dz=2.*z/R/uSteps;
  float lw=(th>.5&&th<1.5)?2.8:.9;
  for(int i=0;i<16;i++){
   if(float(i)>=uSteps)break;
   vec3 q=vec3(p/R+n.xy*(1.-n.z)*.18,z/R-(float(i)+.5)*dz);
   float w=length(q);
   q=rotY(q,t*sp*.4);
   vec3 fl=q*2.4+vec3(0.,t*.35*sp,t*.25);
   float f1=pow(rdg(vn(fl)),20.);
   float f2=pow(rdg(vn(fl*2.2+vec3(5.,1.,3.))),28.);
   float lg=pow(rdg(vn(q*3.+vec3(0.,0.,floor(t*9.)*1.7))),36.)*(1.-w)*lw;
   vec3 em=(c1*f1*2.2+c3*f2*1.1+c3*lg*3.2+c2*.1)*(.3+uAmp)*(1.-.6*w);
   acc+=em*tr*dz*1.6;
   tr*=exp(-dz*.9);
  }
  float core=exp(-d*d/(R*R*.07))*(.65+uAmp*.6);
  vec3 b=mix(vec3(.004,.002,.01),c2*.16,pow(n.z,1.6)*.7)+acc+mix(c1,c3,.6)*core*.8;
  float s1=pow(rdg(fbm(rotY(n,t*sp*.3)*4.+vec3(0.,t*.15,0.))),26.);
  float s2=pow(rdg(fbm(rotY(n,-t*sp*.2)*7.+9.)),30.);
  float k2=d/(R*.82);
  if(k2<1.){vec3 n2=vec3(p/(R*.82),sqrt(1.-k2*k2));float s3=pow(rdg(fbm(rotY(n2,-t*sp*.35)*5.+vec3(3.,0.,t*.2))),24.);b+=c2*s3*1.6*(.6+uAmp)+c1*s3*.5;}
  float lm=th<.5?.4:(th<1.5?.3:.55);
  b+=(c1*s1*(1.+uAmp)+c3*s2*.8)*lm;
  if(th<.5){
   vec3 wq=rotY(n,t*sp*.2)*2.2;
   float w1=fbm(wq+vec3(fbm(wq*1.6+t*.2)*1.6,0.,t*.15));
   b+=mix(c2,c1,w1)*pow(w1,1.8)*1.8*(.6+uAmp)+c3*pow(w1,5.)*1.4;
   float arm=pow(.5+.5*sin(ang*3.+d/R*9.-t*sp*1.5),6.)*(1.-d/R);
   b+=(c1*arm*1.3+c3*arm*arm*.8)*(.5+uAmp);
  }else if(th<1.5){
   float cr=crk(n.xy*3.2+vec2(n.z*1.5,t*.03));
   float edge=1.-smoothstep(0.,.09,cr);
   b*=mix(.45,1.,edge);
   b+=c1*edge*(1.4+uAmp*1.5)+c3*pow(edge,4.)*1.2;
  }else{
   float gs=pow(.5+.5*sin(ang*2.-log(d/R+.05)*5.+t*sp),3.)*exp(-d*d/(R*R*.5));
   b+=(c3*gs*1.2+c1*gs*.6)*(.5+uAmp)+c3*pow(vn(rotY(n,t*.1)*40.),22.)*2.;
  }
  float fr=1.-n.z;
  b+=c1*pow(fr,2.6)*1.+vec3(pow(fr,5.),pow(fr,6.),pow(fr,7.))*c3*1.1+c1*pow(max(-n.y,0.),3.)*.3*sqrt(n.z);
  b+=vec3(1.)*pow(max(dot(n,normalize(vec3(-.45,.55,.7))),0.),60.)*.7+c3*pow(max(dot(n,normalize(vec3(.6,-.4,.6))),0.),40.)*.35;
  col=b*uDim; a=1.;
 }
 col+=c1*exp(-max(d-R,0.)*8.)*(.5+uAmp*.7)*(1.-a)*uDim;
 col+=c1*smoothstep(.006,0.,abs(d-R))*.8*e;
 for(int k=0;k<4;k++){
  float fk=float(k);
  float wob=(sin(ang*(3.+fk*2.)+t*(1.1+.5*fk)*(mod(fk,2.)<.5?1.:-1.))+.6*sin(ang*(5.+fk)-t*1.7))*(.008+.02*uAmp)
   +(vn(vec3(cos(ang)*1.6,sin(ang)*1.6,t*.6+fk*7.))-.5)*.05*(1.+uAmp*2.);
  float lobe=th<.5?.035*pow(abs(sin(ang*2.5+t*.35+fk)),1.5)*(1.+uAmp*1.5):0.;
  float dd=abs(d-(R*(1.1+.065*fk)+wob+lobe));
  float fl=.35+.65*pow(.5+.5*sin(ang*2.-t*(1.8+fk)+fk*2.1),3.);
  col+=mix(c1,c3,.25+.2*fk)*(smoothstep(.0045,0.,dd)*fl+exp(-dd*70.)*.22*fl)*e*(1.-fk*.12);
 }
 if(th>.5&&th<1.5){
  for(int k=0;k<6;k++){float fk=float(k);float aa=fk*1.047+t*(.25+.05*fk);
   vec2 ps=R*(1.5+.18*sin(fk*3.+t*.5))*vec2(cos(aa),sin(aa));
   col+=mix(c1,c3,.5)*smoothstep(.028,0.,length((p-ps)*vec2(1.,2.4)))*.9*e;}
 }else if(th>1.5){
  float cr_=cos(-.2),sr=sin(-.2);vec2 pr=vec2(p.x*cr_-p.y*sr,p.x*sr+p.y*cr_);
  float el=length(vec2(pr.x,pr.y/.3));
  float rb=smoothstep(1.3*R,1.36*R,el)*smoothstep(1.58*R,1.5*R,el);
  float bands=.5+.5*sin(el/R*38.+vn(vec3(el*9.,0.,t*.1))*3.);
  float vis=(pr.y<0.||d>R)?1.:0.;
  col+=mix(c1,c3,bands)*rb*(.25+.75*bands)*vis*.9*e;
 }
 float tw=th>1.5?1.:0.;
 float m=mote(p,5.,th<.5?.35:(th<1.5?-.45:.05),.12,1.,tw,t)*.9
  +mote(p,9.,th<.5?.7:(th<1.5?-.8:.1),.09,10.,tw,t)*.6
  +mote(p,15.,th<.5?1.2:(th<1.5?-1.3:.2),.065,20.,tw,t)*.4;
 col+=mix(c1,c3,.5)*m*e;
 col=max(pow(1.-exp(-col*1.35),vec3(1.12))+(h31(vec3(gl_FragCoord.xy,t*60.))-.5)*.012,0.);
 gl_FragColor=vec4(col,max(a,max(col.r,max(col.g,col.b))));
}
`;

  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("FLAMI GL:", gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { cv.remove(); return; }
  const pr = gl.createProgram();
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ["uRes", "uTime", "uAmp", "uDim", "uIntro", "uOct", "uTheme", "uSteps"].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });

  window.flamiGL = { on: false };
  const SC = [0.6, 0.8, 1], OCT = [3, 4, 5], STEPS = [7, 11, 16];
  const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
  let q = 2, running = false, last = 0, acc = 0, n = 0, t0 = 0, dim = 1;
  const TH = { anime: 0, "obsidian-red": 1, cosmic: 2 };

  function frame(now) {
    if (ov.hidden) { running = false; window.flamiGL.on = false; cv2.style.display = ""; return; }
    requestAnimationFrame(frame);
    const dt = last ? now - last : 16;
    last = now; acc += dt; n++;
    if (n >= 45) { if (acc / n > 24 && q > 0) q--; acc = 0; n = 0; }
    const w = Math.min(1600, Math.max(64, Math.round(cv.clientWidth * Math.min(window.devicePixelRatio || 1, 3) * SC[q])));
    if (cv.width !== w) { cv.width = cv.height = w; }
    gl.viewport(0, 0, cv.width, cv.height);
    const st = ov.dataset.state;
    dim += ((st === "mute" ? 0.35 : st === "think" ? 0.85 : 1) - dim) * 0.1;
    gl.uniform2f(U.uRes, cv.width, cv.height);
    gl.uniform1f(U.uTime, (now - t0) / 1000);
    gl.uniform1f(U.uAmp, window.flamiAmp || 0);
    gl.uniform1f(U.uDim, dim);
    gl.uniform1f(U.uIntro, (now - t0) / 900);
    gl.uniform1f(U.uOct, OCT[q]);
    gl.uniform1f(U.uSteps, STEPS[q]);
    gl.uniform1f(U.uTheme, TH[document.body.dataset.theme] || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function start() {
    if (running || ov.hidden) return;
    running = true; last = 0; t0 = performance.now();
    window.flamiGL.on = true; cv2.style.display = "none";
    requestAnimationFrame(frame);
  }
  new MutationObserver(start).observe(ov, { attributes: true, attributeFilter: ["hidden"] });
  cv.addEventListener("webglcontextlost", (e) => {
    e.preventDefault(); running = false; window.flamiGL.on = false; cv2.style.display = "";
  });
  start();
})();
