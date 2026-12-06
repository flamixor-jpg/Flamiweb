
/* ===== FLAMI VOICE V5 — MAXIMUM GRAPHICS ===== */

function drawCosmic() {
  cx.save();
  cx.beginPath();
  cx.arc(C,C,R,0,TAU);
  cx.clip();

  const bg = cx.createRadialGradient(C-30,C-40,5,C,C,R);
  bg.addColorStop(0,"#344b9c");
  bg.addColorStop(.4,"#17265e");
  bg.addColorStop(1,"#030511");
  cx.fillStyle=bg;
  cx.fillRect(0,0,U,U);

  glow(C,C,R,"70,130,255",.65);
  glow(C-30,C-45,R*.65,"140,180,255",.45);

  // Переплетённая энергетическая сфера
  cx.save();
  cx.globalCompositeOperation="lighter";

  for(let layer=0;layer<2;layer++){
    for(let i=0;i<100;i++){
      const a=i/100*TAU;
      const phase=t*(layer?-.7:.8);
      cx.beginPath();

      for(let j=0;j<=100;j++){
        const v=j/100*TAU;
        const x=C+Math.cos(a+v*.45+phase)*R*.88*Math.sin(v);
        const y=C+Math.sin(v)*R*.88;
        j===0?cx.moveTo(x,y):cx.lineTo(x,y);
      }

      cx.strokeStyle=layer
        ?"rgba(100,235,255,.23)"
        :"rgba(190,140,255,.25)";
      cx.lineWidth=1.2;
      cx.stroke();
    }
  }

  // Перекрёстные линии сетки
  for(let i=0;i<70;i++){
    const a=i/70*TAU;
    cx.beginPath();

    for(let j=0;j<=80;j++){
      const p=j/80;
      const x=C+Math.cos(a+p*TAU*1.4+t*.2)*R*.84;
      const y=C+Math.sin(a+p*TAU*1.4+t*.2)*R*.84;
      j===0?cx.moveTo(x,y):cx.lineTo(x,y);
    }

    cx.strokeStyle="rgba(110,230,255,.22)";
    cx.lineWidth=.8;
    cx.stroke();
  }

  glow(C,C,65,"130,210,255",.65);
  glow(C-10,C-15,35,"220,245,255",.8);
  cx.restore();
  cx.restore();

  // Три внешние орбиты
  cx.save();
  cx.translate(C,C);
  cx.rotate(-.08);

  for(let i=0;i<3;i++){
    cx.beginPath();
    cx.ellipse(
      0,0,
      R*(2.75+i*.12),
      R*(.20+i*.035),
      0,0,TAU
    );
    cx.strokeStyle=i===1
      ?"rgba(100,255,245,.85)"
      :"rgba(100,180,255,.48)";
    cx.lineWidth=2;
    cx.shadowColor="#65eaff";
    cx.shadowBlur=16;
    cx.stroke();
  }

  cx.restore();
  cx.shadowBlur=0;
}

function drawRed(){
  cx.save();
  cx.beginPath();
  cx.arc(C,C,R,0,TAU);
  cx.clip();

  const bg=cx.createRadialGradient(C,C,2,C,C,R);
  bg.addColorStop(0,"#fff0d0");
  bg.addColorStop(.035,"#ffac72");
  bg.addColorStop(.12,"#b92726");
  bg.addColorStop(.48,"#350b18");
  bg.addColorStop(1,"#050105");

  cx.fillStyle=bg;
  cx.fillRect(0,0,U,U);

  glow(C,C,90,"255,55,35",.8);

  // Электрические разветвления
  cx.save();
  cx.globalCompositeOperation="lighter";
  cx.lineCap="round";

  const seed=Math.floor(t*3);

  for(let i=0;i<16;i++){
    const a=i*TAU/16+Math.sin(t*.3)*.08;

    cx.lineWidth=3;
    cx.strokeStyle="rgba(255,90,65,.95)";
    cx.shadowColor="#ff3020";
    cx.shadowBlur=22;

    lightning(C,C,a,R*.95,0,seed*13+i*19);
  }

  // Внутренние вспышки
  glow(C,C,38,"255,210,160",1);
  glow(C,C,17,"255,255,245",1);

  cx.restore();
  cx.restore();

  // Внешние импульсные кольца
  cx.save();

  for(let i=0;i<4;i++){
    const p=(t*.19+i/4)%1;
    cx.globalAlpha=(1-p)*.75;
    cx.beginPath();
    cx.arc(C,C,R+8+p*85,0,TAU);
    cx.strokeStyle="#ff3b27";
    cx.lineWidth=2.5;
    cx.shadowColor="#ff291a";
    cx.shadowBlur=20;
    cx.stroke();
  }

  cx.restore();
  cx.shadowBlur=0;
}

function drawAnime(){
  cx.save();
  cx.beginPath();
  cx.arc(C,C,R,0,TAU);
  cx.clip();

  const bg=cx.createRadialGradient(
    C-15,C-20,2,C,C,R
  );

  bg.addColorStop(0,"#ffffff");
  bg.addColorStop(.09,"#ffd9ff");
  bg.addColorStop(.25,"#e45aff");
  bg.addColorStop(.55,"#68178d");
  bg.addColorStop(1,"#090313");

  cx.fillStyle=bg;
  cx.fillRect(0,0,U,U);

  glow(C,C,R,"220,60,255",.65);
  glow(C-20,C-30,85,"255,130,255",.65);

  cx.save();
  cx.globalCompositeOperation="lighter";

  // Многослойные энергетические спирали
  for(let layer=0;layer<9;layer++){
    cx.beginPath();

    for(let i=0;i<=450;i++){
      const a=i/450*TAU*3;
      const r=12+i/450*R*.85;

      const x=C+Math.cos(
        a+t*(.7+layer*.09)+layer*.7
      )*r;

      const y=C+Math.sin(
        a*1.12-t*(.5+layer*.06)+layer
      )*r*.72;

      i===0?cx.moveTo(x,y):cx.lineTo(x,y);
    }

    cx.strokeStyle=layer%2
      ?"rgba(255,140,255,.48)"
      :"rgba(170,130,255,.45)";
    cx.lineWidth=1.5;
    cx.stroke();
  }

  // Сильное светящееся ядро
  glow(C,C,85,"255,80,255",.65);
  glow(C,C,48,"255,190,255",.9);
  glow(C,C,22,"255,255,255",1);

  cx.restore();
  cx.restore();

  // Волнистая энергетическая оболочка
  cx.save();

  for(let layer=0;layer<4;layer++){
    cx.beginPath();

    for(let i=0;i<=300;i++){
      const a=i/300*TAU;
      const r=R+12+layer*5+
        Math.sin(a*6+t*2+layer)*7+
        Math.sin(a*11-t*1.5)*3;

      const x=C+Math.cos(a)*r;
      const y=C+Math.sin(a)*r;

      i===0?cx.moveTo(x,y):cx.lineTo(x,y);
    }

    cx.closePath();
    cx.strokeStyle=layer%2
      ?"rgba(255,130,255,.65)"
      :"rgba(255,190,255,.95)";
    cx.lineWidth=2;
    cx.shadowColor="#ff66ed";
    cx.shadowBlur=22;
    cx.stroke();
  }

  cx.restore();

  // Лепестки
  while(petals.length<65){
    petals.push({
      x:Math.random()*U,
      y:Math.random()*U,
      vx:(Math.random()-.5)*.8,
      vy:.5+Math.random()*1.1,
      r:Math.random()*6,
      size:4+Math.random()*6,
      color:Math.random()>.5?"#ff9be8":"#ffd4f5"
    });
  }

  cx.save();

  petals.forEach(p=>{
    p.x+=p.vx+Math.sin(t+p.r)*.4;
    p.y+=p.vy;
    p.r+=.035;

    if(p.y>U+15){
      p.y=-15;
      p.x=Math.random()*U;
    }

    cx.save();
    cx.translate(p.x,p.y);
    cx.rotate(p.r);
    cx.fillStyle=p.color;
    cx.globalAlpha=.85;
    cx.beginPath();
    cx.ellipse(0,0,p.size*1.7,p.size,0,0,TAU);
    cx.fill();
    cx.restore();
  });

  cx.restore();
}

function drawFx(theme,pal){
  cx.clearRect(0,0,U,U);

  if(theme==="cosmic") drawCosmic();
  else if(theme==="obsidian-red") drawRed();
  else drawAnime();

  // Общая внешняя оболочка
  cx.save();
  cx.beginPath();
  cx.arc(C,C,R,0,TAU);
  cx.strokeStyle=`rgba(${pal[0]},.9)`;
  cx.lineWidth=2.5;
  cx.shadowColor=`rgb(${pal[0]})`;
  cx.shadowBlur=22+amp*20;
  cx.stroke();
  cx.restore();
}
