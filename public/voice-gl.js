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
uniform vec2 uRes; uniform float uTime,uAmp,uDim,uIntro,uOct,uTheme;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){if(float(i)>=uOct)break;s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*uRes)/(.5*uRes.y);
 float t=uTime;
 float e=1.-pow(1.-clamp(uIntro,0.,1.),3.);
 float R=.4*(.55+.45*e)*(1.+uAmp*.035*sin(t*5.));
 float d=length(p);
 vec3 c1,c2,c3;
 if(uTheme<.5){c1=vec3(1.,.48,.88);c2=vec3(.66,.16,.8);c3=vec3(1.,.92,.98);}
 else if(uTheme<1.5){c1=vec3(1.,.29,.18);c2=vec3(.5,.04,.09);c3=vec3(1.,.72,.3);}
 else{c1=vec3(.42,.55,1.);c2=vec3(.27,.2,.75);c3=vec3(.35,.92,.95);}
 float sp=.35+uAmp*.9;
 vec3 col=vec3(0.); float a=0.;
 if(d<R){
  float z=sqrt(max(R*R-d*d,0.)); vec3 n=vec3(p,z)/R;
  float cs=cos(t*sp*.5),sn=sin(t*sp*.5);
  vec3 q=vec3(n.x*cs+n.z*sn,n.y,-n.x*sn+n.z*cs);
  float rim=pow(1.-n.z,3.);
  vec3 b=mix(vec3(.01,.005,.02),c2*.35,pow(n.z,1.5)*.6);
  float f=fbm(q*2.6+vec3(0.,0.,t*sp*.6));
  if(uTheme<.5){
   float l1=1.-smoothstep(0.,.05,abs(f-.5));
   float l2=1.-smoothstep(0.,.04,abs(fbm(q*5.+t*.5)-.5));
   b+=c2*f*.9+c1*l1*(.8+uAmp)+c3*l2*.5+c3*pow(n.z,8.)*(.6+uAmp*.8);
  }else if(uTheme<1.5){
   float w=fbm(q*3.+vec3(0.,t*.5,0.));
   float r=1.-abs(2.*fbm(q*4.+w*1.5+vec3(0.,0.,t*(.8+uAmp)))-1.);
   float bolt=pow(r,mix(14.,7.,uAmp))*(1.-smoothstep(0.,1.,length(n.xy)))*1.4+pow(r,22.)*.8;
   b+=c2*.6*f+c1*bolt*(1.+uAmp)+c3*pow(r,40.)*1.2+c1*pow(n.z,10.)*.5;
  }else{
   float s1=sin(q.x*9.+q.y*5.+t*.6+f*2.),s2=sin(q.y*9.-q.z*5.-t*.5+f*2.);
   b+=c3*smoothstep(.93,1.,abs(s1))*.9+c1*smoothstep(.93,1.,abs(s2))*.9+c2*f*.5;
   float wv=abs(p.y-sin(p.x*20.+t*4.)*uAmp*.1*exp(-p.x*p.x*18.));
   b+=vec3(.8,.9,1.)*(1.-smoothstep(0.,.012,wv))*exp(-p.x*p.x*10.)*(.4+uAmp);
  }
  float spec=pow(max(dot(n,normalize(vec3(-.45,.55,.7))),0.),48.);
  b+=c1*rim*.9+vec3(spec)*.55;
  col=b*uDim; a=1.;
 }
 col+=c1*exp(-max(d-R,0.)*9.)*(.45+uAmp*.6)*(1.-a)*uDim;
 col+=c1*smoothstep(.006,0.,abs(d-R))*.9*e;
 float add=0.;
 if(uTheme<.5){
  float ang=atan(p.y,p.x);
  float rr=R+.045+(.012+uAmp*.05)*sin(ang*7.+t*3.)*sin(ang*3.-t*1.7);
  add=smoothstep(.006,0.,abs(d-rr))+.6*smoothstep(.005,0.,abs(d-rr-.02-uAmp*.02*sin(ang*5.-t*2.)));
  col+=c1*add*e;
 }else if(uTheme<1.5){
  for(int k=0;k<3;k++){float ph=fract(t*.22+float(k)/3.);add+=smoothstep(.006,0.,abs(d-(R+.02+ph*.32)))*(1.-ph)*(.4+uAmp);}
  col+=c1*add;
 }else{
  vec2 pr=vec2(p.x*cos(.14)-p.y*sin(.14),p.x*sin(.14)+p.y*cos(.14));
  add=smoothstep(.007,0.,abs(length(vec2(pr.x,pr.y/.26))-R*1.55))*.8;
  col+=c3*add*(.6+uAmp)*e;
 }
 vec2 g=p*7.+vec2(0.,uTheme<.5?t*.4:(uTheme<1.5?-t*.5:0.));
 vec2 id=floor(g),fr=fract(g)-.5;
 float hh=h31(vec3(id,1.));
 if(hh>.88){
  vec2 off=(vec2(h31(vec3(id,2.)),h31(vec3(id,3.)))-.5)*.6;
  float tw=uTheme>1.5?.5+.5*sin(t*3.+hh*40.):1.;
  col+=mix(c1,c3,.5)*smoothstep(.1,0.,length(fr-off))*tw*.6*e;
 }
 col=min(col,1.);
 gl_FragColor=vec4(col,max(a,max(col.r,max(col.g,col.b))));
}`;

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
  ["uRes", "uTime", "uAmp", "uDim", "uIntro", "uOct", "uTheme"].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });

  window.flamiGL = { on: false };
  const SC = [0.5, 0.75, 1], OCT = [3, 4, 5];
  const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
  let q = weak ? 1 : 2, running = false, last = 0, acc = 0, n = 0, t0 = 0, dim = 1;
  const TH = { anime: 0, "obsidian-red": 1, cosmic: 2 };

  function frame(now) {
    if (ov.hidden) { running = false; window.flamiGL.on = false; cv2.style.display = ""; return; }
    requestAnimationFrame(frame);
    const dt = last ? now - last : 16;
    last = now; acc += dt; n++;
    if (n >= 45) { if (acc / n > 24 && q > 0) q--; acc = 0; n = 0; }
    const w = Math.max(64, Math.round(cv.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5) * SC[q]));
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
                  
