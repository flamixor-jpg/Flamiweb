
/* ---------- FLAMI AI v4: ENERGY ORBS ---------- */

const U = 578;
const C = U / 2;
const R = 116;
const TAU = Math.PI * 2;

const PAL = {
  anime: ["255,105,225", "190,65,255", "255,220,250"],
  "obsidian-red": ["255,65,55", "255,155,65", "120,8,20"],
  cosmic: ["105,150,255", "185,105,255", "80,230,245"]
};

let t = 0;
let amp = 0;
let petals = [];

const hash = n => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

function target() {
  const s = ov.dataset.state;
  return s === "listen" ? 0.65 :
         s === "speak" ? 1 :
         s === "think" ? 0.3 : 0.08;
}

function glow(x, y, radius, color, alpha) {
  const g = cx.createRadialGradient(
    x, y, 0, x, y, radius
  );
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(1, `rgba(${color},0)`);
  cx.fillStyle = g;
  cx.fillRect(
    x-radius, y-radius,
    radius*2, radius*2
  );
}

/* Молнии с разветвлениями */

function lightning(x, y, angle, length, depth, seed) {
  let px = x;
  let py = y;
  let a = angle;
  const points = [];

  cx.beginPath();
  cx.moveTo(x, y);

  for (let i = 0; i < 9; i++) {
    a += (hash(seed+i*3.7)-0.5)*0.65;

    px += Math.cos(a)*length/9;
    py += Math.sin(a)*length/9;

    if (Math.hypot(px-C,py-C) > R*0.93) break;

    cx.lineTo(px,py);
    points.push([px,py,a,i]);
  }

  cx.stroke();

  if (depth < 2) {
    points.forEach(p => {
      if (hash(seed+p[3]*9+depth) > 0.68) {
        lightning(
          p[0], p[1],
          p[2]+(hash(seed+p[3])-0.5)*1.7,
          length*0.48,
          depth+1,
          seed+p[3]*13
        );
      }
    });
  }
}

/* ---------- COSMIC ---------- */

function drawCosmic() {
  cx.save();

  cx.beginPath();
  cx.arc(C,C,R,0,TAU);
  cx.clip();

  const bg = cx.createRadialGradient(
    C-30,C-40,5,C,C,R
  );

  bg.addColorStop(0,"#243c85");
  bg.addColorStop(0.45,"#101b46");
  bg.addColorStop(1,"#030511");

  cx.fillStyle=bg;
  cx.fillRect(0,0,U,U);

  glow(C,C,R*0.8,"110,150,255",0.35);
  glow(C-35,C-45,R*0.45,"170,110,255",0.4);

  /* Меридианы */

  cx.lineWidth=1.2;
  cx.shadowColor="#83eaff";
  cx.shadowBlur=9;

  for(let i=0;i<13;i++) {
    const a=i*Math.PI/13+t*0.12;
    const rx=R*Math.abs(Math.cos(a));

    cx.strokeStyle=i%2
      ? "rgba(100,230,255,0.55)"
      : "rgba(190,120,255,0.55)";

    cx.beginPath();
    cx.ellipse(C,C,Math.max(2,rx),R,a,0,TAU);
    cx.stroke();
  }

  /* Широтные линии */

  for(let i=-4;i<=4;i++) {
    const y=i*R/5;
    const w=Math.sqrt(Math.max(0,R*R-y*y));

    cx.strokeStyle="rgba(130,190,255,0.42)";
    cx.beginPath();
    cx.ellipse(C,C+y,w,Math.max(2,8+Math.abs(y)*0.08),0,0,TAU);
    cx.stroke();
  }

  /* Светящееся ядро */

  glow(C-15,C-25,R*0.55,"100,170,255",0.38);
  glow(C,C,R*0.3,"200,190,255",0.4);

  cx.restore();

  /* Орбиты за пределами сферы */

  cx.save();
  cx.translate(C,C);
  cx.rotate(-0.12);

  for(let i=0;i<3;i++) {
    cx.beginPath();
    cx.ellipse(
      0,0,
      R*(1.5+i*0.13),
      R*(0.19+i*0.035),
      0,0,TAU
    );

    cx.strokeStyle=i===1
      ? "rgba(100,245,255,0.8)"
      : "rgba(145,125,255,0.55)";

    cx.lineWidth=1.8;
    cx.shadowColor="#65eaff";
    cx.shadowBlur=12;
    cx.stroke();
  }

  cx.restore();
  cx.shadowBlur=0;
}

/* ---------- OBSIDIAN RED ---------- */

function drawRed() {
  cx.save();

  cx.beginPath();
  cx.arc(C,C,R,0,TAU);
  cx.clip();

  const bg=cx.createRadialGradient(
    C,C,2,C,C,R
  );

  bg.addColorStop(0,"#ff563d");
  bg.addColorStop(0.12,"#781322");
  bg.addColorStop(0.55,"#230811");
  bg.addColorStop(1,"#050105");

  cx.fillStyle=bg;
  cx.fillRect(0,0,U,U);

  glow(C,C,R,"255,30,20",0.35);

  /* Электрические разряды */

  const seed=Math.floor(t*4);

  cx.lineCap="round";
  cx.shadowColor="#ff3525";
  cx.shadowBlur=18;

  for(let i=0;i<11;i++) {
    const a=i*TAU/11+Math.sin(t*0.4)*0.12;

    cx.lineWidth=2.5;
    cx.strokeStyle="rgba(255,95,65,0.95)";

    lightning(
      C,C,a,
      R*(0.85+hash(seed+i)*0.3),
      0,
      seed*17+i*31
    );
  }

  /* Яркое центральное ядро */

  glow(C,C,48,"255,230,190",1);
  glow(C,C,22,"255,255,245",1);

  cx.restore();

  /* Внешние энергетические кольца */

  cx.save();

  for(let i=0;i<3;i++) {
    const p=((t*0.22+i/3)%1);
    const radius=R+12+p*65;

    cx.globalAlpha=(1-p)*0.7;

    cx.strokeStyle="#ff3b28";
    cx.lineWidth=2;
    cx.shadowColor="#ff271a";
    cx.shadowBlur=16;

    cx.beginPath();
    cx.arc(C,C,radius,0,TAU);
    cx.stroke();
  }

  cx.restore();
  cx.shadowBlur=0;
}

/* ---------- ANIME ---------- */

function drawAnime() {
  cx.save();

  cx.beginPath();
  cx.arc(C,C,R,0,TAU);
  cx.clip();

  const bg=cx.createRadialGradient(
    C-25,C-35,3,C,C,R
  );

  bg.addColorStop(0,"#ffffff");
  bg.addColorStop(0.12,"#f9baff");
  bg.addColorStop(0.35,"#a82bce");
  bg.addColorStop(0.72,"#38104f");
  bg.addColorStop(1,"#080313");

  cx.fillStyle=bg;
  cx.fillRect(0,0,U,U);

  glow(C,C,R,"255,65,235",0.5);
  glow(C-25,C-30,R*0.65,"255,160,255",0.5);

  /* Магические энергетические спирали */

  cx.lineWidth=1.3;
  cx.shadowColor="#ff8aff";
  cx.shadowBlur=12;

  for(let j=0;j<7;j++) {
    cx.beginPath();

    for(let i=0;i<=180;i++) {
      const a=i/180*TAU*2.5;
      const radius=15+i*0.48;

      const x=C+Math.cos(a+t*(0.7+j*0.08)+j)*radius;
      const y=C+Math.sin(a*1.15+t*(0.6+j*0.05))*radius*0.68;

      if(i===0) cx.moveTo(x,y);
      else cx.lineTo(x,y);
    }

    cx.strokeStyle=j%2
      ? "rgba(255,190,255,0.5)"
      : "rgba(140,100,255,0.5)";

    cx.stroke();
  }

  glow(C,C,55,"255,225,255",1);
  glow(C,C,23,"255,255,255",1);

  cx.restore();

  /* Волнистая магическая оболочка */

  cx.save();

  for(let j=0;j<3;j++) {
    cx.beginPath();

    for(let i=0;i<=240;i++) {
      const a=i/240*TAU;
      const radius=R+13+j*7+
        Math.sin(a*6+t*2+j)*5+
        Math.sin(a*3-t)*3;

      const x=C+Math.cos(a)*radius;
      const y=C+Math.sin(a)*radius;

      if(i===0) cx.moveTo(x,y);
      else cx.lineTo(x,y);
    }

    cx.closePath();
    cx.strokeStyle=j===0
      ? "#ff91ed"
      : "rgba(225,110,255,0.6)";

    cx.lineWidth=2;
    cx.shadowColor="#ff66ed";
    cx.shadowBlur=18;
    cx.stroke();
  }

  cx.restore();

  /* Лепестки вокруг шара */

  while(petals.length<48) {
    petals.push({
      x:Math.random()*U,
      y:Math.random()*U,
      vx:(Math.random()-0.5)*0.7,
      vy:0.5+Math.random()*1.1,
      r:Math.random()*6,
      size:4+Math.random()*5,
      color:Math.random()>0.5
        ? "#ff9be8"
        : "#ffd4f5"
    });
  }

  cx.save();

  petals.forEach(p=>{
    p.x+=p.vx+Math.sin(t+p.r)*0.4;
    p.y+=p.vy;
    p.r+=0.035;

    if(p.y>U+15) {
      p.y=-15;
      p.x=Math.random()*U;
    }

    if(p.x>U+15) p.x=-15;
    if(p.x<-15) p.x=U+15;

    cx.save();
    cx.translate(p.x,p.y);
    cx.rotate(p.r);
    cx.globalAlpha=0.85;
    cx.fillStyle=p.color;

    cx.beginPath();
    cx.ellipse(0,0,p.size*1.6,p.size,0,0,TAU);
    cx.fill();

    cx.restore();
  });

  cx.restore();
}

/* ---------- ОБЩИЙ РЕНДЕР ---------- */

function drawFx(theme,pal) {
  cx.clearRect(0,0,U,U);

  if(theme==="cosmic") drawCosmic();
  else if(theme==="obsidian-red") drawRed();
  else drawAnime();

  /* Внешнее свечение */

  cx.save();
  cx.beginPath();
  cx.arc(C,C,R,0,TAU);

  cx.strokeStyle=`rgba(${pal[0]},0.8)`;
  cx.lineWidth=2;
  cx.shadowColor=`rgb(${pal[0]})`;
  cx.shadowBlur=20+amp*18;
  cx.stroke();

  cx.restore();
}
