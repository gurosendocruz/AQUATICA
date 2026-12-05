// ── 19 · Efeitos visuais e HUD ─────────────────────────────────────────
function renderFX(vp){
  let fx=$('fx'), w=canvas.clientWidth, h=canvas.clientHeight;
  if(fx.width!==w||fx.height!==h){
    fx.width=w;
    fx.height=h;
  }
  let ctx=fx.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  if(player.blind>0&&mode==='play')return;
  function project(x, y, z){
    return [(vp[0]*x+vp[4]*y+vp[8]*z+vp[12]+1)*w/2, (1-vp[1]*x-vp[5]*y-vp[9]*z-vp[13])*h/2];
  }
  if(mode==='play'){
    ctx.save();
    for(let m of mobs){
      if(m.hp<=0||!m.g.glow||m.darkTime>0||(m.g.hardShell&&(m.shellAnim||0)>.5)||(m.species===6&&m.hidden>0)||dist(m, player)>25)continue;
      for(let mo of slotsFor(m.g, 'glow')){
        let tip=lanternPath(m, performance.now()/1000, mo)(1), [x, y]=project(...tip), [x2]=project(tip[0]+size(m)*(3.3+.35*m.g.glow), tip[1], tip[2]), r=Math.max(15, Math.abs(x2-x));
        let g=ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, '#48c8ff70');
        g.addColorStop(.18, '#129ce533');
        g.addColorStop(1, '#0058bb00');
        ctx.fillStyle=g;
        ctx.globalCompositeOperation='screen';
        ctx.fillRect(x-r, y-r, r*2, r*2);
      }
    }
    ctx.restore();
  }
  if(mode==='play'&&mobs.some(n=>n.species===29&&n.abyssEncounter&&n.hp>0&&dist(n, player)<size(n)*3.2)){
    let g=ctx.createRadialGradient(w/2, h/2, 10, w/2, h/2, Math.max(w, h)*.6);
    g.addColorStop(0, '#00000000');
    g.addColorStop(1, '#000000cc');
    ctx.fillStyle=g;
    ctx.fillRect(0, 0, w, h);
  }
  drawEyes(ctx, project, performance.now()/1000);
  let dive=diveEnvelope();
  if(dive>0){
    ctx.save();
    ctx.globalCompositeOperation='screen';
    let mist=ctx.createRadialGradient(w*.5, h*.52, 0, w*.5, h*.52, Math.max(w, h)*.75);
    mist.addColorStop(0, 'rgba(37,145,173,.09)');
    mist.addColorStop(.65, 'rgba(23,78,105,.02)');
    mist.addColorStop(1, 'rgba(0,12,28,0)');
    ctx.globalAlpha=dive;
    ctx.fillStyle=mist;
    ctx.fillRect(0, 0, w, h);
    for(let i=0; i<48; i++){
      let a=i*2.399963, phase=(i*.618033+oceanReveal.t*.31)%1, r=phase*Math.hypot(w, h)*.58, x=w*.5+Math.cos(a)*r, y=h*.52+Math.sin(a)*r, tail=4+phase*18;
      ctx.strokeStyle='rgba(119,209,225,'+(.17*dive*Math.sin(PI*phase))+')';
      ctx.lineWidth=.75+phase;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x-Math.cos(a)*tail, y-Math.sin(a)*tail);
      ctx.stroke();
    }
    ctx.restore();
  }
  if(mode==='play'||mode==='deathScene')for(let f of abilityFX){
    if(f.kind==='dash'||f.kind==='hammerSonar'||f.kind==='krakenCry')continue; // Dash e sonar do martelo são desenhados somente pelo shader da água.
    let q=f.t/f.life, owner=mobs.find(n=>n.id===f.id), x=f.kind==='ink'||f.fixed?f.x: owner?.x??f.x, z=f.kind==='ink'||f.fixed?f.z: owner?.z??f.z, [cx, cy]=project(x, .35, z), [ex]=project(x+f.r, .35, z), r=Math.max(4, Math.abs(ex-cx));
    ctx.save();
    ctx.globalAlpha=Math.max(0,1-q);
    ctx.lineWidth=2;
    let palette={
      lurePulse: '#df9cf5', electric: '#8ceaff', armor: '#d0e1d4', inflate: '#f0d99b', filter: '#83e6b7', hide: '#76b6a5', claw: '#eac38b', sonar: '#80e8da', phase: '#73dafa', light: '#e8dbab', ink: '#05070c'
    };
    ctx.strokeStyle=palette[f.kind]||'#c8f9ff';
    ctx.fillStyle=palette[f.kind]||'#c8f9ff';
    if(f.kind==='feedSoft'){
      ctx.strokeStyle=f.meat?'#d29c83':'#9edec7';
      ctx.globalAlpha=.30*Math.sin(PI*clamp(q,0,1));
      ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(cx,cy,r*(.35+.65*q),r*(.26+.49*q),0,0,TAU);ctx.stroke();
    }
    else if(f.kind==='clarion'){
      ctx.fillStyle='rgba(160,235,255,'+(.22*(1-q))+')';
      ctx.beginPath();
      ctx.arc(cx, cy, r*(.2+q*.8), 0, TAU);
      ctx.fill();
    }
    else if(f.kind==='blood'){
      let rr=r*(.15+q*.85), g=ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
      g.addColorStop(0, '#a00926b0');
      g.addColorStop(.45, '#69051f70');
      g.addColorStop(1, '#49051300');
      ctx.fillStyle=g;
      ctx.fillRect(cx-rr, cy-rr, rr*2, rr*2);
    }
    else if(f.kind==='deathRipple'){
      ctx.strokeStyle='#b8c6c7';
      ctx.globalAlpha*=.38;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r*q, r*q*.72, 0, 0, TAU);
      ctx.stroke();
    }
    else if(f.kind==='electric'){
      for(let i=0; i<7; i++){
        let a=i*TAU/7+f.t*5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for(let j=1; j<=5; j++){
          let rr=r*j/5, off=Math.sin(j*7+i*3+f.t*28)*r*.12;
          ctx.lineTo(cx+Math.cos(a)*rr-Math.sin(a)*off, cy+Math.sin(a)*rr*.75+Math.cos(a)*off);
        }
        ctx.stroke();
      }
    }
    else if(f.kind==='ink'){
      for(let i=0; i<12; i++){
        let a=i*2.4, rr=r*(.15+q*.8)*(.4+(i%4)*.2);
        ctx.beginPath();
        ctx.arc(cx+Math.cos(a)*rr, cy+Math.sin(a)*rr*.7, r*(.18+q*.17), 0, TAU);
        ctx.fill();
      }
    }
    else if(f.kind==='claw'){
      for(let i of [-1, 1]){
        ctx.beginPath();
        ctx.ellipse(cx+i*r*.3, cy, r*.48, r*.23, i*.55, 0, PI);
        ctx.stroke();
      }
    }
    else if(f.kind==='filter'){
      for(let i=0; i<8; i++){
        let a=i*TAU/8+q*2, rr=r*(1-q);
        ctx.beginPath();
        ctx.arc(cx+Math.cos(a)*rr, cy+Math.sin(a)*rr*.75, 3, 0, TAU);
        ctx.fill();
      }
    }
    else{
      for(let i=0; i<(f.kind==='sonar'?3:1); i++){
        let rr=r*Math.max(.12,q-i*.17);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rr, rr*.75, 0, 0, TAU);
        ctx.stroke();
      }
      if(f.kind==='inflate')for(let i=0; i<12; i++){
        let a=i*TAU/12;
        ctx.beginPath();
        ctx.moveTo(cx+Math.cos(a)*r*q*.6, cy+Math.sin(a)*r*q*.45);
        ctx.lineTo(cx+Math.cos(a)*r*q, cy+Math.sin(a)*r*q*.75);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  let target=mode==='play'&&keys.has(' ')&&carn(player)?prey(player)?.target: null;
  if(target){
    let [x, y]=project(target.x, 2.1*size(target), target.z);
    ctx.fillStyle='#08131f';
    ctx.fillRect(x-23, y-4, 46, 5);
    ctx.fillStyle='#fa826d';
    ctx.fillRect(x-23, y-4, 46*clamp(target.hp/maxHP(target), 0, 1), 5);
    ctx.fillStyle='#f8c2b7';
    ctx.font='11px system-ui';
    ctx.textAlign='center';
    ctx.fillText(speciesNames[target.species], x, y-9);
  }
  for(let d of (mode==='play'?damageText: [])){
    const progress=clamp(1-d.life/.85,0,1);
    let [x,y]=project(d.x,2.5+1.6*(1-Math.pow(1-progress,2)),d.z);
    ctx.globalAlpha=smooth01(Math.min(1,d.life/.32));
    ctx.fillStyle=d.bleed?'#f0647b': '#ffad92';
    ctx.font=d.bleed?'bold 16px system-ui': 'bold 20px system-ui';
    ctx.textAlign='center';
    ctx.fillText('−'+d.n, x, y);
    ctx.globalAlpha=1;
  }
}
function renderPreview(t){
  noSpine=true;
  try{
    renderPreview0(t);
  }
  finally{
    noSpine=false;
    gl.uniform4f(loc.uSp2, 0, 0, 0, 0);
  }
}
function renderPreview0(t){
  mobileWorldRender=false;
  let c=$('babyPreview');
  if(!c)return;
  let w=Math.max(1, canvas.width), h=Math.max(1, canvas.height), cw=c.clientWidth||600, ch=c.clientHeight||420;
  if(c.width!==cw||c.height!==ch){
    c.width=cw;
    c.height=ch;
  }
  beginScene(w, h);
  let g=cloneGenome(player.g);
  if(grab&&previewMount){
    let arr=slotsFor(g, grab.k);
    let q={
      ...previewMount
    };
    if(['caudal', 'fins'].includes(grab.k)&&arr.length===2&&Math.sin(q.phi)*Math.sin(arr[1-grab.i].phi)>0)q.phi=(TAU-q.phi)%TAU;
    arr[grab.i]=q;
    g.mounts[grab.k]=arr;
  }
  else if(previewKey&&(previewMount||automaticOrgan(previewKey,player.g))){
    addPart(g, previewKey, previewMount);
    if(wantsTwin())addPart(g, previewKey, {
      t: previewMount.t, phi: (TAU-previewMount.phi)%TAU
    }
);
  }
  let baby={
    ...player, g, x: 0, z: 0, angle: previewAngle, depth: 0, guard: 0, shellClosed: false, shellAnim: 0, biteAnim: previewKey==='teeth'?.36*(.5+.5*Math.cos(t*4)): 0, stun: 0, flash: 0
  };
  let bs=size(baby), cy=.65*bs+Math.sin(t*2+baby.id)*.065*bs, target=[0, cy, 0], eye=[0, cy+Math.sin(previewPitch)*8, Math.cos(previewPitch)*8], v=view(eye, target), ratio=cw/ch, sw=Math.min(w, h*ratio), sh=sw/ratio, z=Math.max(.15, bs*1.75, (surfaceSpan(baby)+bs*(mobility.some(k=>g[k]>0)?1.40: .68))/Math.min(1, ratio))/editorZoom, vp=mul(ortho(z*w/sh, z*h/sh), v);
  gl.uniformMatrix4fv(loc.uVP, false, vp);
  gl.uniform3fv(loc.uCam, eye);
  gl.uniform2f(loc.uFocus, 0, 0);
  gl.uniform3f(loc.uBio, 0, 0, 0);
  gl.uniform1f(loc.uDeep, 0);
  gl.uniform1f(loc.uAbyss, 0);
  gl.uniform1f(loc.uTime, t);
  gl.uniform1f(loc.uToothCount, 0);
  gl.uniform1f(loc.uGhost, 0);
  let stage=Math.max(surfaceSpan(baby)+bs*.85, bs*1.75), floor=cy-bs*1.85;
  if(previewPitch>=.12){
    draw(meshes.ball, 0, floor, 0, stage, .025*bs, stage, [.025, .115, .145], 0, 1);
    for(let f of [.67, .84, .985])draw(meshes.ring, 0, floor+.03*bs, 0, stage*f, .01, stage*f, [.036, .151, .181], 0, 1);
  }
  renderCreature(baby, t);
  finishScene(w, h, t);
  let cx=c.getContext('2d');
  cx.clearRect(0, 0, cw, ch);
  cx.drawImage(canvas, (w-sw)/2, (h-sh)/2, sw, sh, 0, 0, cw, ch);
  let proj=p=>{
    let o=localWorld(baby, p.x, p.z), yy=cy+p.y;
    return [((vp[0]*o.x+vp[4]*yy+vp[8]*o.z+vp[12]+1)*w/2-(w-sw)/2)*cw/sw, ((1-(vp[1]*o.x+vp[5]*yy+vp[9]*o.z+vp[13]))*h/2-(h-sh)/2)*ch/sh];
  };
  editorRay={
    baby, z, ratio, v, cw, ch, clock: t, proj
  };
  const selected=grab?.k||previewKey;
  if(selected&&previewPitch>=0&&!freeEditorMount(baby.species,selected)&&!automaticOrgan(selected,player.g)){
    cx.save();
    cx.strokeStyle='rgba(133,222,201,.60)';
    cx.lineWidth=1;
    for(const slot of availableAttachments(baby.species,selected,player.g,grab?.i??-1)){
      const p=anatomicalAttachment(baby,selected,slot,t), [x,z]=proj(p);
      cx.beginPath();cx.arc(x,z,3.5,0,TAU);cx.stroke();
    }
    cx.restore();
  }
  previewPoints=[];
  for(let k of spatial)slotsFor(player.g, k).forEach((m0, i)=>{
    if(k==='teeth'||(mobility.includes(k)&&(!isModularSwim(baby.species,k)||i===0))||grab&&grab.k===k&&grab.i===i)return;
    let p=anatomicalAttachment(baby,k,m0,t), n=p.spikeNormal||surfaceNormal(baby,p), A=baby.angle;
    let facing=(Math.cos(A)*n[0]+Math.sin(A)*n[2])*v[2]+n[1]*v[6]+(-Math.sin(A)*n[0]+Math.cos(A)*n[2])*v[10];
    if(facing<-.05&&!(k==='spikes'&&Math.abs(previewPitch)>=PI/3))return;
    let [x, zz]=proj(p);
    previewPoints.push({
      x, z: zz, k, i
    }
);
    if(k==='glow'){
      let tip=lanternPath(baby, t, m0)(1), ca=Math.cos(baby.angle), sa=Math.sin(baby.angle), [xx, yy]=proj({
        x: ca*tip[0]-sa*tip[2], y: tip[1]-cy, z: sa*tip[0]+ca*tip[2]
      }
);
      previewPoints.push({
        x: xx, z: yy, k, i
      }
);
    }
    else if(k!=='teeth'){
      let ext=k==='fins'?.35: k==='spikes'?.4: k==='beak'?.25: .08;
      let [xx, yy]=proj({
        x: p.x+n[0]*bs*ext, y: p.y+n[1]*bs*ext, z: p.z+n[2]*bs*ext
      }
);
      previewPoints.push({
        x: xx, z: yy, k, i
      }
);
    }
  }
);
}
let editorZoom=1, editorRay=null;
// Editor: escolhe somente encaixes livres e próximos ao cursor.
function freeEditorMount(sp,k){return k==='spikes'||isModularSwim(sp,k);}
function validEditorMount(k,p){
  if(k==='spikes'){
    const occupied=slotsFor(player.g,k).filter((_,i)=>i!==(grab?.i??-1));
    return isHorizontalSpikeMount(p)&&occupied.length<upgradeLimit(k,player.species)&&cellMountClear(p,occupied);
  }
  if(isModularSwim(player.species,k)){
    const occupied=slotsFor(player.g,k).filter((_,i)=>i!==(grab?.i??-1));
    return isMount(p)&&occupied.length<CELL_FLAGELLA_MAX&&cellMountClear(freeCellMount(p),occupied);
  }
  return !!p&&availableAttachments(player.species,k,player.g,grab?.i??-1).some(q=>sameAttachment(p,q));
}
function normalizeInheritedMounts(m){
  normalizeGenomeMounts(m.species,m.g);
}
function pickMount(q){
  if(!editorRay)return null;
  const k=grab?.k||previewKey;
  if(!k||previewPitch<0&&!freeEditorMount(player.species,k))return null;
  const {baby,clock,proj,cw,ch,v}=editorRay;
  if(freeEditorMount(baby.species,k)){
    const occupied=slotsFor(player.g,k).filter((_,i)=>i!==(grab?.i??-1));
    if(occupied.length>=(k==='spikes'?upgradeLimit(k,baby.species):CELL_FLAGELLA_MAX))return null;
    let best=null, distance=Math.max(9,Math.min(cw,ch)*.035);
    const shapes=k==='spikes'?coreShapes(baby,clock):null;
    const prepared=shapes?{shapes,S:size(baby),lo:Math.min(...shapes.map(a=>a.cz-a.rz)),hi:Math.max(...shapes.map(a=>a.cz+a.rz))}:null;
    const test=slot=>{
      const p=k==='spikes'?freeSpikePoint(baby,slot,clock,prepared):swimMountPoint(baby,k,slot,clock), n=p.spikeNormal,A=baby.angle;
      const facing=(Math.cos(A)*n[0]+Math.sin(A)*n[2])*v[2]+n[1]*v[6]+(-Math.sin(A)*n[0]+Math.cos(A)*n[2])*v[10];
      if((facing<0&&!(k==='spikes'&&Math.abs(previewPitch)>=PI/3))||!cellMountClear(slot,occupied))return;
      const [x,z]=proj(p), d=Math.hypot(x-q.x,z-q.z);
      if(d<distance){distance=d;best=slot;}
    };
    if(k==='spikes'){
      for(const slot of horizontalSpikePoints())test(slot);
      if(best){const angle=horizontalSpikeAngle(best);for(let i=-10;i<=10;i++)test(horizontalSpikeAtAngle(angle+i*.002));}
    }else{
      for(let i=0;i<=32;i++)for(let j=0;j<40;j++)test({t:-.985+i*1.97/32,phi:j*TAU/40});
      if(best){const center=best;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)test(freeCellMount({t:center.t+i*.009,phi:center.phi+j*.023}));}
    }
    return best;
  }
  const free=availableAttachments(baby.species,k,player.g,grab?.i??-1);
  let best=null, distance=Math.max(12,Math.min(cw,ch)*.048);
  for(const slot of free){
    const p=anatomicalAttachment(baby,k,slot,clock), [x,z]=proj(p);
    const d=Math.hypot(x-q.x,z-q.z);
    if(d<distance){best=slot;distance=d;}
  }
  return best?{...best}:null;
}
function partIcon(k){
  let a={
    caudal: '<path d="M10 30 Q35 20 70 6 Q61 30 70 54 Q35 40 10 30Z" fill="#539c9b" stroke="#b0d4c7"/>', tentacle: '<path d="M10 20 Q35 4 40 30 T77 45" stroke="#7cc0bb" stroke-width="8" stroke-linecap="round" fill="none"/>', flagellum: '<path d="M8 30 Q23 4 39 30 T78 30" stroke="#a0c9ab" stroke-width="4" stroke-linecap="round" fill="none"/>', paddle: '<path d="M10 33 Q24 18 39 24 Q72 5 79 30 Q72 55 39 36 Q24 42 10 33Z" fill="#91ad9e" stroke="#c1d4bf"/>', spikes: '<path d="M18 45 Q39 19 72 5 Q57 29 46 48 Q30 54 18 45Z" fill="#aaa68d"/><path d="M25 45 Q47 26 72 5" stroke="#f1e5c1" fill="none"/>', glow: '<ellipse cx="29" cy="43" rx="20" ry="11" fill="#367a81"/><path d="M30 36 Q32 3 54 11 Q68 14 66 29" stroke="#599f9e" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="66" cy="30" r="12" fill="#1d5168"/><circle cx="66" cy="30" r="7" fill="#9ef7ff"/>', fins: '<path d="M13 35 Q28 6 73 8 Q68 26 78 48 Q43 39 18 48Z" fill="#438d91" stroke="#a4c7b6"/><path d="M18 39 65 14M18 39 71 28M18 39 72 44" stroke="#a6d4bf" fill="none"/>', teeth: '<ellipse cx="43" cy="30" rx="36" ry="22" fill="#356f70"/><path d="M20 29 Q45 22 73 30 Q51 48 20 29Z" fill="#20151e"/><path d="M27 28 L32 35 L37 27 L43 36 L49 27 L55 36 L61 29 L65 34 L70 30 M36 39 L41 34 L46 41 L51 35 L56 39" fill="#f0e8d2"/>', beak: '<path d="M13 30 Q41 4 76 24 Q62 50 28 50Z" fill="#c4a36b"/><path d="M14 31 Q43 29 76 24 Q55 40 38 43Z" fill="#4a3329"/>'
  };
  return `<svg class="partPic" viewBox="0 0 86 60" aria-hidden="true">${a[k]}</svg>`;
}
function updateColossalRadar(){
  const radar=$('colossalRadar'), n=mode==='play'&&!dead?currentColossal():null;
  radar.hidden=!n;
  if(!n||!player||player.blind>0)return;
  const cv=$('colossalMap'), ctx=cv.getContext('2d'), C=cv.width/2, scale=(C-14)/(W*Math.SQRT2);
  const point=o=>[C+o.x*scale,C+o.z*scale];
  const [px,pz]=point(player),[nx,nz]=point(n);
  if(![px,pz,nx,nz].every(Number.isFinite))return;
  $('colossalName').textContent=speciesNames[n.species];
  $('colossalDistance').textContent=Math.round(dist(player,n))+' u · '+Math.ceil(100*n.hp/maxHP(n))+'% vida';
  ctx.clearRect(0,0,cv.width,cv.height);
  ctx.fillStyle='#061a25';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.strokeStyle='#72a7af35';ctx.lineWidth=1.5;
  for(const r of [C*.32,C*.64,C-5]){ctx.beginPath();ctx.arc(C,C,r,0,TAU);ctx.stroke();}
  ctx.strokeRect(C-W*scale,C-W*scale,2*W*scale,2*W*scale);
  ctx.beginPath();ctx.moveTo(C,14);ctx.lineTo(C,cv.height-14);ctx.moveTo(14,C);ctx.lineTo(cv.width-14,C);ctx.stroke();
  ctx.strokeStyle='#c79b8880';ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(px,pz);ctx.lineTo(nx,nz);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#efad8d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(nx,nz,11+2*Math.sin(sim*3),0,TAU);ctx.stroke();
  ctx.fillStyle='#f4a181';ctx.beginPath();ctx.arc(nx,nz,5,0,TAU);ctx.fill();
  ctx.save();ctx.translate(px,pz);ctx.rotate(-player.angle);ctx.fillStyle='#e1fff1';ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(-5,-5);ctx.lineTo(0,-2);ctx.lineTo(5,-5);ctx.closePath();ctx.fill();ctx.restore();
  ctx.fillStyle='#93b5bc';ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillText('N',C,17);
}
function updateHUD(){
  if(!player)return;
  updateMobileHUD();
  updateColossalRadar();
  let p=player, g=p.g;
  document.body.classList.toggle("blind", p.blind>0&&mode==='play');
  $('generation').textContent='Geração '+String(generation).padStart(2, '0');
  $('traits').textContent=speciesNames[p.species]+' · '+dietLabel(p)+(g.hardShell?' · Carapaça '+g.hardShell: '')+(g.caudal?' · '+fishStageNames[g.caudal]+' '+g.caudal+'/8': '')+(g.fins?' · Nadadeiras '+g.fins: '')+(g.tentacle?' · Tentáculos N'+g.tentacle: '')+(g.flagellum?' · Flagelos N'+g.flagellum: '')+(g.paddle?' · Remos N'+g.paddle: '')+(g.teeth?' · Dentes '+g.teeth: '')+' · Porte '+size(p).toFixed(2).replace('.', ',')+'×';
  for(let [k, v] of [['hp', p.hp/maxHP(p)*100], ['en', p.energy]]){
    $(k).style.width=clamp(v, 0, 100)+'%';
    $(k+'Text').textContent=k==='hp'?Math.ceil(Math.max(0, p.hp))+'/'+maxHP(p): Math.ceil(clamp(v, 0, 100))+'%';
  }
  $('matText').textContent=Math.floor(p.nut)+'/'+need(p);
  $('matLabel').textContent=needsMeat(p)?'Maturidade · carne': 'Maturidade';
  if(controlMode!=='mobile')$('abilityHUD').innerHTML='BE · '+leftName(p)+' '+(p.abilityCD>0?p.abilityCD.toFixed(1)+'s': '✓')+'<br>BD · '+(p.species===3&&g.hardShell?'Carapaça dura': rightName(p))+' '+(p.species===18&&p.grabCD>0?p.grabCD.toFixed(1)+'s': p.species===5&&p.shockCD>0?p.shockCD.toFixed(1)+'s': p.rightCD>0?p.rightCD.toFixed(1)+'s': p.shellClosed?'fechada': '')+(g.hardShell&&[0, 5, 12, 18].includes(p.species)?'<br>Shift+BD · Carapaça': '')+(g.shockGene?'<br>Q · Choque '+(p.shockCD>0?p.shockCD.toFixed(1)+'s': '✓'): '')+(g.glow?'<br>'+(g.shockGene?'Shift+Q': 'Q')+' · Sonar '+(p.sonarCD>0?p.sonarCD.toFixed(1)+'s': '✓'): '')+(g.repelGene?'<br>R · Repulsão '+(p.flashCD>0?p.flashCD.toFixed(1)+'s': '✓'): '')+(g.bloodGene?'<br>F · Faro de Sangue '+g.bloodGene+' · '+(p.bloodFaroTime>0?'<span style="color:#ff7281">'+(scentActive(p)?'Rastro ': 'Buscando ')+p.bloodFaroTime.toFixed(1)+'s</span>': p.bloodFaroCD>0?p.bloodFaroCD.toFixed(1)+'s': '✓'): '')+(g.venomGene?'<br>Espinhos venenosos · Nv. '+g.venomGene: '')+(p.spikePoisonTime>0?'<br><span style="color:#9fdb70">Veneno '+p.spikePoisonTime.toFixed(1)+'s</span>': '')+(p.bleedTime>0?'<br><span style="color:#ff8794">Sangramento '+p.bleedTime.toFixed(1)+'s</span>': '');
  $('biomeHUD').textContent=player.blind>0?'CEGUEIRA · '+player.blind.toFixed(1)+'s': (player.heldBy?.gripTime>0||player.heldBy?.species===29)?(player.heldBy.species===7?'PRESO POR PINÇA':'PRESO POR TENTÁCULO'): depthAt(p.x,p.z)>1?'FOSSA ABISSAL': depthAt(p.x, p.z)>.55?'ÁGUAS PROFUNDAS': depthAt(p.x, p.z)>.15?'Zona de transição': 'Águas costeiras';
  $('dna').textContent=dna;
  let population=0, kinCount=0, predatorCount=0;
  for(const n of mobs)if(n.hp>0){population++;if(n.species===p.species)kinCount++;if(carn(n))predatorCount++;}
  $('pop').textContent=population;
  $('kin').textContent=kinCount;
  $('pred').textContent=predatorCount;
  let b=nearMate(p), goal=$('goal');
  if(mode==='play'&&ready(p)&&b){
    if(!goal.querySelector('button')){
      goal.innerHTML='<button id="mateNow">Reproduzir · E</button>';
      $('mateNow').onclick=()=>mateRequest=true;
    }
  }
  else{
    goal.textContent=mode==='play'&&needsMeat(p)&&!ready(p)?'Caçe ou encontre carne': '';
  }
  $('hint').textContent=mode==='play'&&needsMeat(p)&&!ready(p)?'Zooplâncton e copépodes recuperam somente energia.': '';
  $('mat').style.width=(100*Math.min(p.nut/need(p), 1))+'%';
  if(controlMode==='mobile'||!$('map').getClientRects().length)return; // não desenhar minimapa oculto
  let ctx=$('map').getContext('2d');
  ctx.clearRect(0, 0, 110, 110);
  ctx.fillStyle='#082833';
  ctx.fillRect(0, 0, 110, 110);
  for(let n of mobs){
    ctx.fillStyle=n===p?'#fff': n.species===p.species?'#8ef3c7': omn(n)?'#d7b16d':carn(n)?'#f4947f':'#b1a4e7';
    ctx.beginPath();
    ctx.arc(55+n.x/W*52, 55+n.z/W*52, n===p?3: 1.5, 0, TAU);
    ctx.fill();
  }
}
function interact(k, shift=false){
  if(k==='f'){
    if(!player.g.bloodGene)say('Adquira a mutação Faro de Sangue.');
    else if(player.bloodFaroCD>0)say('Faro de Sangue recarregando · '+player.bloodFaroCD.toFixed(1)+'s');
    else useBloodFaro(player);
    return;
  }
  if(k==='r'){
    if(!player.g.repelGene)say('Adquira a mutação de repulsão.');
    else if(!useRepulsion(player)&&player.flashCD>0)say('Repulsão recarregando · '+player.flashCD.toFixed(1)+'s');
    return;
  }
  if(k!=='q')return;
  if(player.g.glow&&(shift||!player.g.shockGene)){
    if(!useSonar(player)&&player.sonarCD>0)say('Sonar recarregando · '+player.sonarCD.toFixed(1)+'s');
    return;
  }
  if(player.g.shockGene)electricMutation(player);
  else say('Evolua bioluminescência ou adquira choque elétrico.');
}
// ===== Controles mobile: estado, multitoque e ações compartilhadas com PC =====
let controlMode=(()=>{try{const m=localStorage.getItem('aquatica.controlMode');if(m==='mobile'||m==='pc')return m;}catch(e){}return matchMedia('(pointer:coarse)').matches?'mobile':'pc';})();
const mobileInput={id:null,x:0,z:0,amount:0,attackId:null};
function mobileReady(){return controlMode==='mobile'&&mode==='play'&&!paused&&!dead&&!court&&player?.hp>0;}
function resetMobileInput(){mobileInput.id=null;mobileInput.attackId=null;mobileInput.x=mobileInput.z=mobileInput.amount=0;$('mobileThumb').style.transform='translate(0,0)';}
function syncMobileMode(){document.body.classList.toggle('mobileMode',controlMode==='mobile');document.body.classList.toggle('mobilePlaying',!!mobileReady());}
function changeControlMode(value){controlMode=value;mobileQuality.scale=1.65;mobileQuality.ema=16.7;mobileQuality.count=0;mobileQuality.lastChange=0;try{localStorage.setItem('aquatica.controlMode',value);}catch(e){}resetMobileInput();pointer.active=pointer.down=false;keys.clear();syncMobileMode();}
function controlModeHTML(){return `<div><div class="controlModeCaption">MODO DE CONTROLE</div><div class="controlMode"><button data-control="pc" aria-pressed="${controlMode==='pc'}">PC</button><button data-control="mobile" aria-pressed="${controlMode==='mobile'}">Mobile</button></div></div>`;}
function bindControlMode(redraw){document.querySelectorAll('[data-control]').forEach(b=>b.onclick=()=>{changeControlMode(b.dataset.control);redraw();});}
const mobileIcons={boost:'<path d="M3 12h14M10 5l7 7-7 7M3 6h4M3 18h4"/>',attack:'<path d="M3 6q9 5 18 0l-4 12-5-5-5 5z"/>',right:'<circle cx="12" cy="12" r="8"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',shell:'<path d="M12 3 21 7v6q-2 6-9 9-7-3-9-9V7z"/>',shock:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',sonar:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 1a11 11 0 1 1-11 11"/>',repel:'<path d="M12 4v16M4 12h16M5 5l14 14M19 5 5 19"/>',blood:'<path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z"/>'};
function mobileSkillButton(kind){const b=document.createElement('button');b.className='mobileSkill';b.dataset.kind=kind;b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${mobileIcons[kind]}</svg><span></span><small></small>`;const activate=()=>{if(!mobileReady()||kind==='attack')return;const p=player;switch(kind){case 'boost':boostRequest=true;break;case 'right':useRight(p);break;case 'shell':useRight(p,true);break;case 'shock':interact('q');break;case 'sonar':interact('q',true);break;case 'repel':interact('r');break;case 'blood':interact('f');break;}};
 if(kind!=='attack'){b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();activate();};b.onclick=e=>{if(e.detail===0)activate();};}
 if(kind==='attack'){b.onpointerdown=e=>{if(!mobileReady()||mobileInput.attackId!==null)return;e.preventDefault();mobileInput.attackId=e.pointerId;attackRequest=true;b.setPointerCapture(e.pointerId);};const stop=e=>{if(mobileInput.attackId===e.pointerId)mobileInput.attackId=null;};b.onpointerup=b.onpointercancel=b.onlostpointercapture=stop;b.onclick=e=>{if(e.detail===0&&mobileReady())attackRequest=true;};}return b;}
function updateMobileHUD(){syncMobileMode();if(!mobileReady())return;const p=player,g=p.g;const primaryShell=p.species===4||(p.species===3&&g.hardShell);const right=p.species!==3||g.hardShell;const rows=[[['shell','Carapaça',0,g.hardShell&&[0,5,12,18].includes(p.species),p.shellClosed],['shock','Choque',p.shockCD,g.shockGene&&p.species!==5],['sonar','Sonar',p.sonarCD,g.glow],['repel','Repulsão',p.flashCD,g.repelGene],['blood','Faro',p.bloodFaroCD,g.bloodGene,p.bloodFaroTime>0]],[['boost',leftName(p),p.abilityCD,true],['right',primaryShell?'Carapaça':rightName(p),primaryShell?0:p.species===5?p.shockCD:p.species===18&&!p.gripTarget?p.grabCD:p.rightCD,right,primaryShell?p.shellClosed:p.species===12?p.guard>0:p.species===18&&!!p.gripTarget],['attack','Morder',p.bite,carn(p)]]];
 for(let i=0;i<rows.length;i++){const row=$(i?'mobileMainSkills':'mobileExtra');for(const [kind,label,cd,visible,active] of rows[i]){let b=row.querySelector(`[data-kind="${kind}"]`);if(!b){b=mobileSkillButton(kind);row.append(b);}b.hidden=!visible;b.querySelector('span').textContent=label;b.querySelector('small').textContent=cd>0?cd.toFixed(1)+'s':active?'Ativa':'';b.classList.toggle('cooling',cd>0);b.classList.toggle('active',!!active);b.setAttribute('aria-label',label+(cd>0?' · '+cd.toFixed(1)+' segundos':''));}}
 $('mobileDNA').textContent='DNA '+dna;$('mobileDNA').disabled=dna<=0;$('mobileMate').disabled=!(ready(p)&&nearMate(p));
}
function bindMobileControls(){const pad=$('mobileStick');const move=e=>{if(e.pointerId!==mobileInput.id)return;const r=pad.getBoundingClientRect(),radius=r.width*.30;let x=(e.clientX-r.left-r.width/2)/radius,z=(e.clientY-r.top-r.height/2)/radius;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}mobileInput.x=x;mobileInput.z=z;mobileInput.amount=Math.min(1,l);$('mobileThumb').style.transform=`translate(${x*radius}px,${z*radius}px)`;};pad.onpointerdown=e=>{if(!mobileReady()||mobileInput.id!==null)return;e.preventDefault();mobileInput.id=e.pointerId;pad.setPointerCapture(e.pointerId);move(e);};pad.onpointermove=move;const stop=e=>{if(e.pointerId!==mobileInput.id)return;mobileInput.id=null;mobileInput.x=mobileInput.z=mobileInput.amount=0;$('mobileThumb').style.transform='translate(0,0)';};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=stop;
 $('mobilePause').onclick=()=>{if(mobileReady())togglePause();};$('mobileMate').onclick=()=>{if(mobileReady())mateRequest=true;};$('mobileDNA').onclick=()=>{if(mobileReady()&&dna>0)showEvolution();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){resetMobileInput();if(mobileReady())showPause();}});syncMobileMode();}
let gameStarted=false, bestiaryReturn='main', catalogSpecies=0, catalogModel=null, catalogAngle=.65, catalogPitch=.35, catalogZoom=1, catalogDrag=null;
function overlay(html, m){
  document.body.classList.toggle('menuScreen', ['main', 'start', 'bestiary', 'options', 'pause', 'dead'].includes(m));
  mode=m;
  paused=true;
  resetMobileInput();syncMobileMode();
  pointer.down=false;
  keys.clear();
  $('modal').classList.toggle('fieldAtlas',m==='bestiary');
  $('modal').innerHTML=html;
  $('modal').scrollTop=0;
  $('overlay').hidden=false;
  syncAmbience();
}
function resume(){
  document.body.classList.remove('menuScreen');
  paused=false;
  mode='play';
  resetMobileInput();syncMobileMode();
  ambience();
  syncAmbience();
  $('overlay').hidden=true;
  keys.clear();
  pointer.active=false;
  boostRequest=false;
  mateRequest=false;
  previewKey=null;
}
function menuHeader(title, sub){
  return `<div class="menuHead"><div><div class="tag">AQUATICA / ${GAME_VERSION}</div><h1>${title}</h1><p>${sub}</p></div><button id="menuBack">← Voltar</button></div>`;
}

