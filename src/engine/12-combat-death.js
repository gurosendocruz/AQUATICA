// ── 12 · Morte, carcaças e combate ─────────────────────────────────────────
function deathBurst(n){
  if(n.swallowed){deathSound(n);return;}
  let s=size(n), count=n.noMeat?0:clamp(Math.round(4+s*s*4), 4, 40), [rx, rz]=bodyRadii(n), skin=color(n), baseY=.65*s;
  for(let i=0; i<count; i++){
    let a=rand(0, TAU), v=rand(1.8, 5.3)*Math.sqrt(s), r=meatChunkRadius(s), off=localWorld(n, rand(-rx*.42, rx*.42), rand(-rz*.58, rz*.58));
    carcasses.push({
      x: off.x, z: off.z, y: Math.max(.12, baseY+rand(-.22, .23)*s), vy: rand(.6, 2.6)*Math.sqrt(s), r, nut: meatMaturity(r), life: 75, species: n.species, shell: 0, vx: Math.sin(a)*v+(n.vx||0)*.22, vz: Math.cos(a)*v+(n.vz||0)*.22, angle: a, tilt: rand(-PI, PI), spin: rand(-5, 5), roll: rand(-4, 4), skin: skin.map(v=>v*.8), shape: rand(.7, 1.4), age: 0, sourceId: n.id, killerId: n.killerId
    }
);
  }
  while(carcasses.length>350)carcasses.shift();
  for(let i=0; i<Math.min(145, Math.round(42+s*25)); i++){
    let a=rand(0, TAU), v=rand(.6, 7)*Math.sqrt(s);
    particles.push({
      x: n.x, z: n.z, vx: Math.sin(a)*v, vz: Math.cos(a)*v, y: rand(.2, 1.1)*s, life: rand(.6, 2.8), col: [rand(.32, .77), .012, .035], r: rand(.035, .17)*Math.sqrt(s), deathBlood: true
    }
);
  }
  for(let i=0; i<3; i++)abilityFX.push({
    kind: 'blood', x: n.x+rand(-.45, .45)*s, z: n.z+rand(-.45, .45)*s, r: s*(2.8+i*.8), t: 0, life: 2.6+i*.75, id: -1, fixed: true
  }
);
  abilityFX.push({
    kind: 'deathRipple', x: n.x, z: n.z, r: s*3.8, t: 0, life: .7, id: -1, fixed: true
  }
);
  deathSound(n);
}
function updateDying(dt){
  for(let i=dying.length-1; i>=0; i--){
    let d=dying[i];
    d.t+=dt;
    if(d.t>=.22){
      deathBurst(d.m);
      dying.splice(i, 1);
    }
  }
}
function renderDying(d, t){
  let f=clamp(d.t/.22, 0, 1), m=d.m;
  renderCreature({
    ...m, angle: m.angle+Math.sin(f*PI*5)*.16, renderSize: d.s*(1+.16*Math.sin(f*PI)-.28*f*f), flash: .2, depth: -.09*d.s*f
  },
  t);
}
function renderMeat(f){
  let y=f.y??.12, r=f.r, tilt=f.tilt||0, shape=f.shape||1;
  draw(meshes.flesh, f.x, y, f.z, r, .64*r, r*shape, [.52, .035, .055], f.angle, 0, tilt);
  draw(meshes.flesh, f.x, y+r*.22, f.z, r*.88, .29*r, r*shape*.85, f.skin||[.38, .13, .14], f.angle, 0, tilt);
  draw(meshes.small, f.x, y-r*.10, f.z, r*.42, .32*r, r*.46, [.74, .20, .18], f.angle+.4, 0, tilt);
}
function beginDeathScene(n){
  if(deathScene)return;
  oceanReveal=null;
  $('oceanReveal').classList.remove('visible');
  dead=true;
  mode='deathScene';
  paused=false;
  deathScene={
    t: 0, x: n.x, z: n.z, s: size(n), gen: generation, species: n.species
  };
  keys.clear();
  pointer.active=pointer.down=false;
  resetMobileInput();syncMobileMode();
  attackRequest=mateRequest=boostRequest=false;
  document.body.classList.remove('blind', 'cinema', 'menuScreen');
  document.body.classList.add('deathScene');
  $('overlay').hidden=true;
  $('deathDetail').textContent=speciesNames[n.species]+' · geração '+generation;
  $('deathCaption').classList.remove('visible');
  $('deathFade').style.opacity=0;
}
function updateDeathScene(dt){
  if(!deathScene)return;
  let d=deathScene;
  d.t+=dt;
  cam.x=mix(cam.x, d.x, Math.min(1, dt*6));
  cam.z=mix(cam.z, d.z, Math.min(1, dt*6));
  let zoom=(4.7+d.s*2.0)*(1+.24*clamp((d.t-1.3)/3, 0, 1));
  cam.zoom=mix(cam.zoom, zoom, Math.min(1, dt*2));
  if(d.t>2.5)$('deathCaption').classList.add('visible');
  $('deathFade').style.opacity=clamp((d.t-(DEATH_LENGTH-.65))/.65, 0, 1);
  if(d.t>=DEATH_LENGTH){
    document.body.classList.remove('deathScene');
    $('deathCaption').classList.remove('visible');
    $('deathFade').style.opacity=0;
    deathScene=null;
    gameStarted=false;
    showStart(true);
  }
}
function burst(x, z, col, n=6){
  for(let i=0; i<n; i++)particles.push({
    x, z, vx: rand(-2, 2), vz: rand(-2, 2), y: rand(.3, .8), life: rand(.3, 1.1), col
  }
);
}
function say(s){
  $('notice').textContent=s;
  $('notice').classList.add('on');
  noticeTime=performance.now()+2500;
}
function prey(m){
  if(!carn(m)||phasing(m)||(m!==player&&m.blind>0))return null;
  let best=null, bd=Infinity;
  let slots=m.g.teeth?slotsFor(m.g, 'teeth'): [defaultMouthMount(m)];
  for(let slot of slots){
    const points=bitePoints(m,slot);
    for(let n of mobs){
      if(m!==player&&activeAnger(m)&&n!==m.angerTarget)continue;
      if(n===m||n.hp<=0||(n.species===m.species&&!hostilePair(m, n))||n.decorative||phasing(n)||!visibleTo(m, n)||(m.species===20&&!carn(n)&&m.energy>=herbivorePredation.hammerEnergy&&m.herbHuntTarget!==n)||(m!==player&&!canHunt(m, n)))continue;
      const hits=points.filter(p=>bodyOverlap(p,n));
      if(hits.length){
        const p=hits.reduce((a,b)=>dist(a,n)<=dist(b,n)?a:b);
        const d=dist(p,n);
        let score=d-((n===m.rival||n===m.familyThreat&&m.familyUntil>sim||n===m.target&&["hunt", "counter", "pack"].includes(m.intent))?10000: 0);
        if(score<bd){
          best={
            target: n, point: p
          };
          bd=score;
        }
      }
    }
  }
  return best;
}
function radiusAlong(m, dx, dz){
  let [rx, rz]=bodyRadii(m), a=m.angle, x=Math.cos(a)*dx-Math.sin(a)*dz, z=Math.sin(a)*dx+Math.cos(a)*dz;
  if(m.species===23)rz=(z>=0?.94:1.75)*size(m);
  if(m.species===20&&z>0)rz=Math.min(rz,1.28*size(m));
  // O rostro do duende não pode impedir o contato da mandíbula inferior.
  if(m.species===28&&z>0)rz=Math.min(rz,1.45*size(m));
  return (m.g.inflate&&m.guard>0?1.5: 1)/Math.sqrt((x/rx)**2+(z/rz)**2);
}
function resolveCollisions(){
  // Só posições e velocidades mudam nestas duas passagens; tamanho e massa permanecem estáveis.
  const solid=mobs.filter(n=>n.hp>0&&!SOFT.has(n.species)&&!(n.species===6&&n.hidden>0));
  const sizes=solid.map(size), masses=sizes.map(s=>s*s);
  for(let pass=0; pass<2; pass++)for(let i=0; i<solid.length; i++){
    const a=solid[i], sa=sizes[i];
    for(let j=i+1; j<solid.length; j++){
      const b=solid[j];
      if(a.heldBy===b||b.heldBy===a)continue;
      let dx=b.x-a.x, dz=b.z-a.z;
      const reach=sa*2+sizes[j]*2;
      if(Math.abs(dx)>reach||Math.abs(dz)>reach)continue;
      let d=Math.hypot(dx, dz);
      if(d<.0001){
        dx=Math.cos(a.id+b.id);
        dz=Math.sin(a.id+b.id);
        d=.0001;
      }
      else{
        dx/=d;
        dz/=d;
      }
      // Cada corpo usa a direção do outro (importante para focinhos assimétricos).
      let min=radiusAlong(a, dx, dz)+radiusAlong(b, -dx, -dz), over=min-d;
      if(over<=0)continue;
      let ma=masses[i], mb=masses[j], wa=mb/(ma+mb), wb=1-wa;
      a.x=clamp(a.x-dx*over*wa, -W+1, W-1);
      a.z=clamp(a.z-dz*over*wa, -W+1, W-1);
      b.x=clamp(b.x+dx*over*wb, -W+1, W-1);
      b.z=clamp(b.z+dz*over*wb, -W+1, W-1);
      let v=(a.vx-b.vx)*dx+(a.vz-b.vz)*dz;
      if(v>0){
        a.vx-=dx*v*wa;
        a.vz-=dz*v*wa;
        b.vx+=dx*v*wb;
        b.vz+=dz*v*wb;
      }
    }
  }
}
// Lula Gigante: o tamanho protege contra predadores pequenos, não contra o jogador.
function squidNpcDefense(source,target){
  if(target.species!==26||!target.abyssEncounter||!source||source===player)return 1;
  return clamp(size(source)/Math.max(.45,size(target))*1.25,.25,1);
}
function hurt(source, target, amount, stun=0, piercing=false, electric=false, reactive=false){
  if(target.hp<=0||target.decorative||source?.decorative||phasing(target)||phasing(source))return 0;
  if(electric&&target.species===20)return 0;
  if(target.species===12&&target.lightTime>0&&source&&source!==target&&dist(source,target)<=contactRange(source,target)+size(target)*.8){
    pufferRepel(target,source);
  }
  if(hardActive(target)&&!piercing){
    target.alert=5;
    target.aggressor=source;
    return 0;
  }
  let d=amount*(reactive?1: bloodDamageFactor(source, target))*(1-(profile(target).resistance??0));
  if(hardActive(target)){
    if(piercing){
      let lv=source?.g?.teeth||0;
      d*=clamp((lv>0?.12+.085*lv: .24)/(1+.17*Math.max(0, target.g.hardShell-1)), .07, .80);
    }
    else d*=Math.max(.15, .52/(1+.17*(target.g.hardShell-1)));
  }
  else if(target.guard>0)d*=piercing?.88: .65;
  const squidDefense=squidNpcDefense(source,target);
  d*=squidDefense;
  // Evita atordoamento contínuo por criaturas muito menores.
  if(squidDefense<1)stun*=squidDefense;
  target.hp-=d;
  if(d>0&&target.species===29&&target.krGrips?.length)krakenPressure(target,source,d);
  if(d>0&&target.abyssEncounter){
    target.lastColossalHit={species:source?speciesNames[source.species]:null,player:source===player,damage:d,time:sim};
    target.lastColossalAttacker=source;
  }
  if(d>0&&target.abyssEncounter&&source===player)target.playerParticipated=true;
  if(d>0&&!reactive&&(source===player||target===player))playerFeedback('hit');
  if(d>0&&target.species===26&&target.gripTarget&&source&&source!==target.gripTarget){
    target.gripPressure=(target.gripPressure||0)+d;
    if(target.gripPressure>=maxHP(target)*(target.abyssEncounter?.14:.09)){
      releaseGrip(target);
      target.gripPressure=0;
    }
  }
  if(d>0&&target.hp<=0&&source&&carn(source)){
    target.killerId=source.id;
    source.mealKill={
      id: target.id, x: target.x, z: target.z, until: sim+12
    };
    source.target=null;
    source.ai=0;
  }
  target.flash=.23;
  if(d>0){
    if(source && !reactive) addStress(target, source, stressSettings.wound * clamp(d / maxHP(target) * 6, .4, 1.8), 'Ferimento');
    markBlood(target);
    if(!reactive){
      activateDefense(target, source);
      alertFamily(target, source);
      if(source===player)rallyAttack(source, target);
      if(rivalPair(source, target)&&target.hp>0&&source.hp>0){
        if(target!==player&&!(target.rivalRetreatUntil>sim))target.rival=source;
        if(source!==player&&!(source.rivalRetreatUntil>sim))source.rival=target;
      }
    }
  }
  if(stun>0&&target.gripTarget)releaseGrip(target);
  if(stun>=.6&&target.species===29&&target.krGrips?.length)for(let g of [...target.krGrips])krakenRelease(target,g,true);
  if(stun>0&&target.extraGrips)for(let v of [...target.extraGrips])escapeGrip(v);
  if(d>0&&target.hp>0&&(target.species===15)){
    if(releaseInk(target)&&source){
      target.wander=Math.atan2(target.x-source.x, target.z-source.z);
      target.inkEscape=sim+1.6;
    }
  }
  if(d>0&&!reactive&&source&&[7, 18].includes(source.species)&&source.grabCD<=0&&target.hp>0&&!(source===player&&source.species===18))attachTentacle(source, target);
  target.alert=5;
  target.aggressor=source;
  target.stun=Math.max(target.stun, stun);
  if(d>0)npcShellDefense(target);
  if(target!==player&&target.g.shockGene&&target.shockCD<=0&&Math.random()<.78)target.pendingShock=true;
  if(source===player||target===player)damageText.push({
    x: target.x, z: target.z, n: Math.round(d), life: .85
  }
);
  return d;
}
// Inflação + Corpo Leve: o impacto afasta o outro animal, não o baiacu.
function pufferRepel(m,target){
  if(m.species!==12||m.guard<=0||!target||target===m||target.hp<=0||phasing(target)||target.decorative)return false;
  if(!m.inflateHits)m.inflateHits=new Set();
  if(m.inflateHits.has(target.id))return false;
  m.inflateHits.add(target.id);
  const force=clamp(13*Math.sqrt(size(m)/Math.max(.15,size(target))),4,20);
  if(dist(m,target)<.001){target.knockX=Math.sin(m.angle)*force;target.knockZ=Math.cos(m.angle)*force;}
  else pushAway(m,target,force);
  fxSkill(m,'light',size(m)*1.7,.45);
  return true;
}
function useMovement(m){
  if(playerLured(m))return false;
  if(hardActive(m)||m.abilityCD>0||m.stun>0||m.energy<5)return false;
  let kind=starterMoves[m.species]?.[0]||'dash', name=leftNames[kind];
  m.abilityKind=kind;
  m.energy-=5;
  m.abilityCD={
    dash: 2, reefDash: 2.5, triloDash: 3, light: 6, phase: 7
  }
  [kind];
  m.abilityTime=.65;
  if(kind==='phase'){
    m.phaseTime=1.25;
    m.abilityTime=1.25;
    abilityFX.push({
      kind: 'phase', x: m.x, z: m.z, r: size(m)*1.9, t: 0, life: 1.25, id: m.id
    }
);
  }
  else if(kind==='light'){
    m.lightTime=2.6;
    m.abilityTime=2.6;
    abilityFX.push({
      kind: 'light', x: m.x, z: m.z, r: size(m)*1.8, t: 0, life: 1, id: m.id
    }
);
  }
  else{
    m.boost={
      dash: .65, reefDash: .58, triloDash: .38
    }
    [kind];
    m.dashFactor={
      dash: 1.85, reefDash: 1.42, triloDash: 1.30
    }
    [kind];
    m.abilityTime=m.boost;
    abilityFX.push({
      kind: 'dash', x: m.x, z: m.z, angle:m.angle, fixed:true, r: size(m)*1.8, t: 0, life: .52, id: m.id
    }
);
  }
  if(m.heldBy&&(kind==='phase'||(['dash', 'reefDash', 'triloDash'].includes(kind)&&m.heldBy.species!==29&&Math.random()<.5)))escapeGrip(m);
  if(m===player)say(name);
  return true;
}

