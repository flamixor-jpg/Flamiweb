/* FLAMI AI — Улучшенная 3D-сфера голосового режима на WebGL. Подключается из voice.js.
   Если WebGL недоступен или шейдер не собрался, остаётся прежняя 2D-версия. */
(function () {
  const ov = document.querySelector(".voice-overlay");
  const cv2 = document.getElementById("vCanvas");
  const stage = document.querySelector(".v-stage");
  if (!ov || !stage) return;

  const cv = document.createElement("canvas");
  cv.id = "vGL";
  stage.appendChild(cv);

  const gl = cv.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl) {
    cv.remove();
    return;
  }

  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform float uTime, uAmp, uDim, uIntro, uOct, uTheme, uSteps;

float h31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float vn(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x),
        mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x),
        mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) {
    if (float(i) >= uOct) break;
    s += a * vn(p);
    p = p * 2.04 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return s;
}

vec3 rotY(vec3 v, float a) {
  float c = cos(a), s = sin(a);
  return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

vec3 rotX(vec3 v, float a) {
  float c = cos(a), s = sin(a);
  return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
}

float crk(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  float d1 = 9.0, d2 = 9.0;
  for (int a = -1; a <= 1; a++) {
    for (int b = -1; b <= 1; b++) {
      vec2 g = vec2(float(a), float(b));
      vec2 o = vec2(h31(vec3(i + g, 1.0)), h31(vec3(i + g, 2.0)));
      o = 0.5 + 0.42 * sin(uTime * 0.4 + 6.2831 * o);
      float r = length(g + o - f);
      if (r < d1) { d2 = d1; d1 = r; }
      else if (r < d2) { d2 = r; }
    }
  }
  return d2 - d1;
}

float rdg(float x) {
  return 1.0 - abs(2.0 * x - 1.0);
}

float mote(vec2 p, float sc, float vy, float sz, float seed, float tw, float t) {
  vec2 g = p * sc + vec2(sin(t * 0.4 + seed) * 0.25, vy * t);
  vec2 id = floor(g), fr = fract(g) - 0.5;
  float h = h31(vec3(id, seed));
  if (h < 0.85) return 0.0;
  vec2 off = (vec2(h31(vec3(id, seed + 1.0)), h31(vec3(id, seed + 2.0))) - 0.5) * 0.65;
  float glow = smoothstep(sz, 0.0, length(fr - off));
  float twinkle = mix(1.0, 0.35 + 0.65 * sin(t * 3.5 + h * 45.0), tw);
  return glow * twinkle;
}

// Кинематографический ACES-тонемаппинг для сохранения насыщенности ярких вспышек
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * uRes.y);
  float t = uTime;
  float d = length(p);
  float ang = atan(p.y, p.x);
  float th = uTheme;

  float e = 1.0 - pow(1.0 - clamp(uIntro, 0.0, 1.0), 3.0);
  float pulse = 1.0 + uAmp * (0.045 * sin(t * 6.0) + 0.025 * cos(t * 11.0));
  float R = 0.4 * (0.55 + 0.45 * e) * pulse;

  // Палитры тем: c1 - основной неон, c2 - глубокая тень, c3 - яркий акцент
  vec3 c1, c2, c3;
  if (th < 0.5) {
    // Anime: перламутрово-розовый, глубокий пурпурный, нежно-голубой/белый блик
    c1 = vec3(1.0, 0.42, 0.84);
    c2 = vec3(0.42, 0.08, 0.68);
    c3 = vec3(0.88, 0.94, 1.0);
  } else if (th < 1.5) {
    // Obsidian Red: раскалённый алый, тёмный обсидиан, золотисто-оранжевая лава
    c1 = vec3(1.0, 0.22, 0.08);
    c2 = vec3(0.32, 0.02, 0.04);
    c3 = vec3(1.0, 0.78, 0.28);
  } else {
    // Cosmic: индиго-фиолетовый, глубокий космос, ледяной циан
    c1 = vec3(0.52, 0.38, 1.0);
    c2 = vec3(0.12, 0.06, 0.52);
    c3 = vec3(0.35, 0.92, 1.0);
  }

  float sp = 0.38 + uAmp * 0.95;
  vec3 col = vec3(0.0);
  float a = 0.0;

  // Мягкая фоновая туманность и лучи
  float bgNoise = fbm(vec3(p * 1.6, t * 0.07));
  col += c2 * 0.55 * bgNoise * (1.0 - smoothstep(0.12, 1.05, d));
  col += c1 * exp(-d * 2.3) * 0.16 * (0.65 + uAmp);
  col += mix(c1, c3, 0.3) * pow(abs(sin(ang * 6.0 + t * 0.25)), 12.0) * exp(-d * 3.0) * 0.07 * (0.5 + uAmp);

  if (d < R) {
    float z = sqrt(R * R - d * d);
    vec3 n = vec3(p, z) / R;

    // Объёмный реймаршинг плазмы внутри сферы
    vec3 acc = vec3(0.0);
    float tr = 1.0;
    float dz = 2.0 * z / R / uSteps;
    float lw = (th > 0.5 && th < 1.5) ? 3.0 : 1.05;

    for (int i = 0; i < 16; i++) {
      if (float(i) >= uSteps) break;
      float depth = (float(i) + 0.5) * dz;
      // Лёгкое преломление (рефракция) к краям сферы
      vec3 q = vec3(p / R + n.xy * (1.0 - n.z) * 0.22, z / R - depth);
      float w = length(q);
      q = rotY(q, t * sp * 0.42 + w * 0.35);
      q = rotX(q, sin(t * 0.25) * 0.2);

      // Искажение координат (domain warping) для плавных переливов
      vec3 warp = vec3(
        vn(q * 1.8 + vec3(0.0, t * 0.25, 0.0)),
        vn(q * 1.8 + vec3(4.2, -t * 0.2, 1.3)),
        vn(q * 1.8 + vec3(1.1, 2.4, t * 0.22))
      ) - 0.5;

      vec3 fl = (q + warp * 0.35) * 2.3 + vec3(0.0, t * 0.35 * sp, t * 0.25);
      float f1 = pow(rdg(vn(fl)), 16.0);
      float f2 = pow(rdg(vn(fl * 2.15 + vec3(5.0, 1.0, 3.0))), 24.0);
      float lg = pow(rdg(vn(q * 3.1 + vec3(0.0, 0.0, floor(t * 10.0) * 1.7))), 34.0) * (1.0 - w) * lw;

      vec3 em = (c1 * f1 * 2.4 + c3 * f2 * 1.3 + c3 * lg * 3.4 + c2 * 0.14) * (0.35 + uAmp * 1.1) * (1.0 - 0.55 * w);
      acc += em * tr * dz * 1.65;
      tr *= exp(-dz * 0.85);
    }

    // Ядро и глубинное рассеивание
    float core = exp(-d * d / (R * R * 0.065)) * (0.7 + uAmp * 0.75);
    float innerGlow = pow(n.z, 1.4);
    vec3 b = mix(vec3(0.005, 0.002, 0.012), c2 * 0.24, innerGlow * 0.8)
           + acc
           + mix(c1, c3, 0.65) * core * 0.95;

    // Внутренние энергетические потоки и каустика
    float s1 = pow(rdg(fbm(rotY(n, t * sp * 0.3) * 3.8 + vec3(0.0, t * 0.15, 0.0))), 22.0);
    float s2 = pow(rdg(fbm(rotY(n, -t * sp * 0.22) * 6.5 + 9.0)), 28.0);

    float k2 = d / (R * 0.82);
    if (k2 < 1.0) {
      vec3 n2 = vec3(p / (R * 0.82), sqrt(1.0 - k2 * k2));
      float s3 = pow(rdg(fbm(rotY(n2, -t * sp * 0.35) * 4.8 + vec3(3.0, 0.0, t * 0.2))), 22.0);
      b += c2 * s3 * 1.7 * (0.65 + uAmp) + c1 * s3 * 0.6;
    }

    float lm = th < 0.5 ? 0.48 : (th < 1.5 ? 0.35 : 0.6);
    b += (c1 * s1 * (1.0 + uAmp) + c3 * s2 * 0.9) * lm;

    // Уникальные эффекты для каждой темы
    if (th < 0.5) {
      // Anime: перламутровые волны и спиральные рукава
      vec3 wq = rotY(n, t * sp * 0.22) * 2.1;
      float w1 = fbm(wq + vec3(fbm(wq * 1.6 + t * 0.2) * 1.6, 0.0, t * 0.15));
      b += mix(c2, c1, w1) * pow(w1, 1.7) * 1.9 * (0.65 + uAmp) + c3 * pow(w1, 4.5) * 1.6;
      float arm = pow(0.5 + 0.5 * sin(ang * 3.0 + d / R * 8.5 - t * sp * 1.6), 5.0) * (1.0 - d / R);
      b += (c1 * arm * 1.45 + c3 * arm * arm * 0.95) * (0.55 + uAmp);
    } else if (th < 1.5) {
      // Obsidian Red: раскалённые тектонические разломы и тлеющая корка
      float cr = crk(n.xy * 3.3 + vec2(n.z * 1.4, t * 0.02));
      float edge = 1.0 - smoothstep(0.0, 0.085, cr);
      float hotCore = 1.0 - smoothstep(0.0, 0.028, cr);
      b *= mix(0.32, 1.0, edge);
      b += c1 * edge * (1.6 + uAmp * 1.8) + c3 * hotCore * (1.8 + uAmp * 1.5);
    } else {
      // Cosmic: галактическая воронка и звёздная пыль
      float gs = pow(0.5 + 0.5 * sin(ang * 2.0 - log(d / R + 0.05) * 5.2 + t * sp), 3.0) * exp(-d * d / (R * R * 0.48));
      float stars = pow(vn(rotY(n, t * 0.12) * 42.0), 20.0);
      b += (c3 * gs * 1.35 + c1 * gs * 0.7) * (0.55 + uAmp) + mix(c1, c3, 0.7) * stars * 2.4;
    }

    // Усиленный эффект Френеля и хроматическая окантовка стекла
    float fr = 1.0 - n.z;
    b += c1 * pow(fr, 2.4) * 1.15;
    b += vec3(pow(fr, 4.5), pow(fr, 5.5), pow(fr, 6.5)) * c3 * 1.35;
    b += c1 * pow(max(-n.y, 0.0), 3.0) * 0.35 * sqrt(n.z);

    // Студийные блики на стеклянной оболочке
    vec3 l1 = normalize(vec3(-0.45, 0.58, 0.68));
    vec3 l2 = normalize(vec3(0.62, -0.42, 0.65));
    b += vec3(1.0) * pow(max(dot(n, l1), 0.0), 64.0) * 0.85;
    b += c3 * pow(max(dot(n, l2), 0.0), 36.0) * 0.45;

    col = b * uDim;
    a = 1.0;
  }

  // Внешнее атмосферное гало и контурное свечение
  col += c1 * exp(-max(d - R, 0.0) * 7.5) * (0.55 + uAmp * 0.8) * (1.0 - a) * uDim;
  col += mix(c1, c3, 0.4) * smoothstep(0.0065, 0.0, abs(d - R)) * 0.9 * e;

  // Энергетические орбитальные кольца вокруг сферы
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float dir = mod(fk, 2.0) < 0.5 ? 1.0 : -1.0;
    float wob = (sin(ang * (3.0 + fk * 2.0) + t * (1.1 + 0.5 * fk) * dir)
              + 0.6 * sin(ang * (5.0 + fk) - t * 1.7)) * (0.008 + 0.022 * uAmp)
              + (vn(vec3(cos(ang) * 1.6, sin(ang) * 1.6, t * 0.6 + fk * 7.0)) - 0.5) * 0.05 * (1.0 + uAmp * 2.0);
    float lobe = th < 0.5 ? 0.036 * pow(abs(sin(ang * 2.5 + t * 0.35 + fk)), 1.5) * (1.0 + uAmp * 1.5) : 0.0;
    float dd = abs(d - (R * (1.09 + 0.068 * fk) + wob + lobe));
    float fl = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(ang * 2.0 - t * (1.8 + fk) + fk * 2.1), 3.0);
    vec3 ringCol = mix(c1, c3, 0.25 + 0.22 * fk);
    col += ringCol * (smoothstep(0.0045, 0.0, dd) * fl + exp(-dd * 68.0) * 0.25 * fl) * e * (1.0 - fk * 0.12);
  }

  // Тематические орбитальные элементы (осколки для Obsidian, кольца Сатурна для Cosmic)
  if (th > 0.5 && th < 1.5) {
    for (int k = 0; k < 7; k++) {
      float fk = float(k);
      float aa = fk * 0.897 + t * (0.28 + 0.05 * fk);
      vec2 ps = R * (1.48 + 0.18 * sin(fk * 3.0 + t * 0.55)) * vec2(cos(aa), sin(aa));
      float shard = smoothstep(0.03, 0.0, length((p - ps) * vec2(1.0, 2.3)));
      
