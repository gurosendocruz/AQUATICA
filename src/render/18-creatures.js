// ── 18 · Renderização das criaturas ─────────────────────────────────────────
function renderCreature(m, t){
  try{
    renderCreature0(m, t);
  }
  finally{
    retractDraw=null;
    gl.uniform4f(loc.uSp2, 0, 0, 0, 0);
  }
}
function renderCreature0(m, t){
  if(mode==='play'&&m!==player&&m.species===6&&m.hidden>0)return;
  gl.uniform1f(loc.uGhost, phasing(m)?1: 0);
  t=creatureAnim(m, t);
  let g={
    ...m.g
  };
  for(let k of spatial)if(k!=='inflate')g[k]=0;
  const s=size(m), c=color(m), y=(m.depth||0)+.65*s+Math.sin(t*2+m.id)*.065*s, f=m.g.hardShell?clamp(m.shellAnim||0, 0, 1): 0;
  if(f>.001){
    gl.uniform4f(loc.uSp2, 0, 0, 0, 0);
    retractDraw=shellRetraction(m, y, t);
  }
  gl.uniform1f(loc.uToothCount, 0);
  let toothSlot=slotsFor(m.g, 'teeth')[0];
  if(f<.995)renderBaseCreature({
    ...m, g, replacementFinSides:[3,12].includes(m.species)?[-1,1].filter(side=>replacesOriginalFin(m,side)):[], octopusSlots: m.species===18?slotsFor(m.g, 'tentacle'): null, nativeFinLeft: nativeFinScale(m, -1), nativeFinRight: nativeFinScale(m, 1), renderSize: s, curl: null
  },
  t, toothSlot, m.g.teeth||0);
  gl.uniform1f(loc.uToothCount, 0);
  if([2, 3, 10, 11, 12, 13, 14, 15, 5].includes(m.species)){
    let [rx, rz]=bodyRadii(m);
    for(let i=0; i<Math.floor(m.g.pattern*4); i++){
      let p=localWorld(m, Math.sin(i*2.4)*rx*.45, Math.cos(i*2.4)*rz*.47);
      draw(meshes.small, p.x, y+s*.35, p.z, .055*s, .035*s, .095*s, c.map(v=>v*.62), m.angle, 0);
    }
  }
  // Every physical adaptation is one mesh assembly per installed piece.
  if(f<.995)for(let k of spatial)for(let slot of slotsFor(m.g, k)){
    if(k==='teeth')continue;
    if(mobility.includes(k)){
      let i=slotsFor(m.g, k).findIndex(p=>p.t===slot.t&&p.phi===slot.phi);
      if(usesNativeFin(m, k))continue;
      if(k==='flagellum'&&m.species===0&&i===0)continue;
      if(k==='tentacle'&&m.species===18)continue;
      drawSwimOrgan(m, k, slot, t, c, y);
      continue;
    }
    let pm=f>0?{
      ...m, shellAnim: 0
    }
: m, p=anatomicalAttachment(pm,k,slot,t), n=p.spikeNormal||surfaceNormal(m,p);
    if(k==='beak')n=oralDirection(p, n);
    let base=localWorld(m, p.x, p.z), a=m.angle, light=c.map(v=>Math.min(1, v*.8+.19));
    let dir=[Math.cos(a)*n[0]+Math.sin(a)*n[2], n[1], -Math.sin(a)*n[0]+Math.cos(a)*n[2]];
    let tangent=norm(cross(Math.abs(dir[1])>.95?[0, 0, 1]: [0, 1, 0], dir)), bitan=norm(cross(dir, tangent));
    function organic(mesh, width, height, length, col, flap=0){
      let d=norm(dir.map((v, i)=>v+bitan[i]*flap)), b=norm(cross(d, tangent)), inset=k==='spikes'?.065: .025, x=base.x-dir[0]*inset*s, yy=y+p.y-dir[1]*inset*s, z=base.z-dir[2]*inset*s;
      let mat=new Float32Array([...tangent.map(v=>v*width*s), 0, ...b.map(v=>v*height*s), 0, ...d.map(v=>v*length*s), 0, x, yy, z, 1]);
      draw(mesh, x, yy, z, width*s, height*s, length*s, col, 0, 0, 0, mat);
    }
    if(k==='spikes'){
      organic(meshes.horn, .17, .17, .67, m.g.venomGene?[.48, .69, .35]: [.72, .70, .54]);
    }
    if(k==='beak'){
      let f=1+.035*Math.min(7, m.g.beak-1);
      if(p.nativeBeak){
        organic(meshes.beak, .17*f, .19*f, .28*f, [.78, .72, .48]);
      }
      else organic(meshes.beak, .25*f, .22*f, .48*f, [.66, .53, .31]);
    }
    if(k==='fins'){
      drawNativeFin(m, slot, base, y+p.y, dir, tangent, bitan, t, light);
    }
    if(k==='glow')drawLantern(m, t, slot, c);
  }
  retractDraw=null;
  if(f<.5)drawRibbonTongue(m,t);
  if(m.g.hardShell)drawShell(m, y, c, t);
  if(m===player&&mode==='play'){
    if(m.scan>0)draw(meshes.ring, m.x, .02, m.z, s*2.2, .025, s*2.2, [.30, .65, .72], 0, 1);
  }
  gl.uniform1f(loc.uGhost, 0);
  gl.uniform4f(loc.uSp2, 0, 0, 0, 0);
}
// Background creatures exist exclusively in this render list, never in the gameplay population.
// Background colossal silhouettes used for thalassophobia-style deep-ocean passes.
// Silhuetas decorativas gigantes: podem ultrapassar as bordas da tela.
const abyssZones=[{
  species: 26, x: -130, z: -165, r: 40, gate: 1.90, minGen: 5, sz: 9.1, depth: 20
},
{
  species: 28, x: 170, z: -168, r: 52, gate: 2.20, minGen: 5, sz: 11.0, depth: 26
},
{
  species: 27, x: -168, z: 170, r: 58, gate: 2.45, minGen: 5, sz: 13.6, depth: 34
},
{
  species: 29, x: 0, z: 177, r: 42, gate: 3.15, minGen: 5, sz: 16.2, depth: 46
}
];
const abyss=abyssZones.map((q, i)=>({
  id: 1000+i, species: q.species, g: {
    ...genome(q.species, false), size: q.sz, growth: 0, glow: 0, hardShell: 0, spikes: 0, teeth: q.species===27?4: q.species===28?3: 0, fins: 0
  },
  renderSize: q.sz, active: false, pass: null, hp: 100, nut: 30, angle: 0, depth: 0, decorative: true, phase: i*1.7, x: q.x, z: q.z, zone: q
}
));
const dust=Array.from({
  length: 1900
},
()=>({
  x: rand(-W, W), z: rand(-W, W), y: rand(-5, 3), r: rand(.025, .065), p: rand(0, TAU)
}
));
// ===== Main rendering =====
function render(t){
  let mobile=controlMode==='mobile',dpr=mobile?mobileRenderDpr(canvas.clientWidth,canvas.clientHeight):Math.min(1.6,devicePixelRatio||1), w=Math.max(1,Math.round(canvas.clientWidth*dpr)), h=Math.max(1,Math.round(canvas.clientHeight*dpr));
  mobileWorldRender=mobile;mobilePixelsPerUnit=h/(2*Math.max(1,cam.zoom));
  if(canvas.width!==w||canvas.height!==h){
    canvas.width=w;
    canvas.height=h;
    gl.viewport(0, 0, w, h);
  }
  beginScene(w, h);
  let eye=[cam.x, Math.max(35, size(player)*3.5), cam.z+Math.max(35, size(player)*3.5)*15/35], target=[cam.x, 0, cam.z], vp=mul(ortho(cam.zoom*w/h, cam.zoom), view(eye, target));
  gl.uniformMatrix4fv(loc.uVP, false, vp);
  gl.uniform3fv(loc.uCam, eye);
  gl.uniform2f(loc.uFocus, cam.x, cam.z);
  gl.uniform3f(loc.uBio, player.x, player.z, (dead||player.darkTime>0?0: Math.min(3.6, player.g.glow*.48)));
  gl.uniform1f(loc.uTime, t);
  gl.uniform1f(loc.uDeep, depthAt(player.x, player.z));
  gl.uniform1f(loc.uAbyss, 0);
  gl.uniform1f(loc.uAbyssLayer,0);
  if(player.blind>0&&mode==='play'){
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(loc.uDeep, 0);
    gl.uniform2f(loc.uFocus, player.x, player.z);
    gl.uniform3f(loc.uBio, 0, 0, 0);
    renderCreature(player, t);
    finishScene(w, h, t);
    renderFX(vp);
    return;
  }
  draw(meshes.plane, 0, -82, 0, W+60, 1, W+60, [.04, .2, .2], 0, 2);
  renderBackgroundLayers(t);
  for(let r of reef){
    if(Math.abs(r.x-cam.x)>cam.zoom*w/h+12||Math.abs(r.z-cam.z)>cam.zoom*1.3+18)continue;
    let v=r.seed;
    draw(meshes.ball, r.x, -18.6, r.z, r.r, r.r*.44, r.r*.75, [.095, .13, .125], v);
    if(r.kind===0){
      for(let j=0; j<(mobile?3:5); j++){
        let a=v+j*1.27, xx=r.x+Math.cos(a)*r.r*.56, zz=r.z+Math.sin(a)*r.r*.56;
        for(let k=0; k<(mobile?1:3); k++)draw(meshes.fish, xx+Math.sin(t*.7+k*.8+j)*k*.28, -18+k*1.05, zz, .20, .18, 1.15, [.075, .24, .19], a, 0, 1.02);
      }
    }
  }
  let visible=o=>Math.abs(o.x-cam.x)<cam.zoom*w/h+4&&Math.abs(o.z-cam.z)<cam.zoom*1.25+4;
  for(let di=0;di<dust.length;di+=(mobile?2:1)){
    const d=dust[di];
    if(visible(d))draw(meshes.small, d.x+Math.sin(t*.25+d.p)*.7, d.y, d.z+Math.cos(t*.23+d.p)*.6, d.r, d.r, d.r, [.10, .23, .33], 0, 1);
  }
  for(let f of food)if(visible(f))renderFood(f, t);
  for(let o of toxinOrbs)if(visible(o)){
    let r=o.r*(.90+.10*Math.sin(t*3+o.x));
    draw(meshes.ball, o.x, .34, o.z, r, r, r, [.35, .83, .19], 0, 1);
    draw(meshes.small, o.x-r*.25, .34+r*.50, o.z, r*.24, r*.24, r*.24, [.66, .95, .39], 0, 1);
  }
  for(let f of carcasses)if(visible(f))renderMeat(f);
  for(let d of dying)if(visible(d.m))renderDying(d, t);
  for(let n of mobs)if(n.hp>0&&(visible(n)||(n.abyssEncounter&&Math.abs(n.x-cam.x)<cam.zoom*w/h+size(n)*3&&Math.abs(n.z-cam.z)<cam.zoom*1.25+size(n)*3))){
    renderCreature(n, t);
    if(n.gripTime>0&&n.gripTarget?.hp>0)renderGrip(n, t);
  }
  for(let p of pulses)if(visible(p)){
    let rr=1+(1-p.life/2)*p.r;
    draw(meshes.ring, p.x, .04, p.z, rr, .02, rr, [.22, .60, .59], 0, 1);
  }
  for(let i=0;i<particles.length;i++){const p=particles[i];if((!mobile||i%2===0||p.deathBlood)&&visible(p))draw(meshes.small, p.x, p.y, p.z, p.r||.065, p.r||.065, p.r||.065, p.col, 0, 1);}
  finishScene(w, h, t, activeWaterWake(vp,w,h), activeSonarWave(vp,w,h), activeScentTrails(vp,w,h,t));
  renderFX(vp);
}

