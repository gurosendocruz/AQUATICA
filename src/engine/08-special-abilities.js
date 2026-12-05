// ── 08 · Efeitos e habilidades especiais ─────────────────────────────────────────
function fxSkill(m, kind, r, life=1){
  abilityFX.push({
    kind, x: m.x, z: m.z, r, t: 0, life, id: m.id, angle: m.angle
  }
);
}
function markBlood(n){
  n.bloodScent=7;
  n.bloodParticle=0;
}
function escapeGrip(n){
  if(n.heldBy){
    let a=n.heldBy;
    if(a.species===29){
      let g=a.krGrips?.find(q=>q.v===n);
      if(g)krakenRelease(a,g,false);
      else n.heldBy=null;
      return;
    }
    if(a.extraGrips?.includes(n)){
      a.extraGrips=a.extraGrips.filter(v=>v!==n);
      n.heldBy=null;
    }
    else releaseGrip(a);
  }
}
function fleeSchool(m, source){
  if(!source)return;
  let group=mobs.filter(n=>n.species===31&&n.hp>0&&dist(n, m)<14);
  for(let i=0; i<group.length; i++){
    let n=group[i];
    if(n.scatterUntil>sim)continue;
    let a=Math.atan2(n.x-source.x, n.z-source.z)+(i-(group.length-1)/2)*.63+rand(-.2, .2);
    n.scatterAngle=a;
    n.scatterUntil=sim+2.3;
    n.ai=0;
  }
}
function repulsionRange(m){
  return size(m)*4+2+Math.min(3, Math.max(0, (m.g.repelGene||0)-1))*.45;
}
function useRepulsion(m){
  if(carn(m)||(!m.g.repelGene&&m.species!==36)||m.flashCD>0||m.energy<8||m.stun>0||hardActive(m)||phasing(m))return false;
  let r=repulsionRange(m);
  m.flashCD=m===player?18: 12;
  m.energy-=8;
  fxSkill(m, 'clarion', r, 1.2);
  for(let n of mobs){
    if(n===m||n.species===m.species||n.hp<=0||phasing(n)||dist(m, n)>r)continue;
    let dx=n.x-m.x, dz=n.z-m.z, d=Math.hypot(dx, dz);
    if(d<.001){
      dx=Math.sin(m.angle);
      dz=Math.cos(m.angle);
      d=1;
    }
    n.repelX=dx/d;
    n.repelZ=dz/d;
    n.repelTime=2;
    n.target=null;
    n.ai=0;
    if(n.gripTarget)releaseGrip(n);
    if(n===player)say('Clarão · recuo involuntário!');
  }
  if(m===player)say('Repulsão');
  return true;
}
const toxinOrbs=[];
function shrinkEscape(m, source){
  if(m.species!==14||m.shrinkCD>0||m.hp<=0||m.energy<5)return false;
  m.shrinkCD=18;
  m.shrinkTime=3;
  m.energy-=5;
  escapeGrip(m);
  m.shrinkBlend=Math.max(m.shrinkBlend||0, .18);
  fxSkill(m, 'phase', size(m)*1.3, .7);
  return true;
}
// Rastro defensivo: bolhas atrás da medusa, sem depender da recarga do ataque recebido.
function releaseFleeToxin(m, threat){
  if(m.species!==35||m.hp<=0||hardActive(m)||(m.fleeToxinAt||0)>sim||toxinOrbs.length>=36||toxinOrbs.filter(o=>o.owner===m).length>=5)return false;
  m.fleeToxinAt=sim+1.65;
  const dx=(threat?.x??m.x-Math.sin(m.angle))-m.x,dz=(threat?.z??m.z-Math.cos(m.angle))-m.z;
  const a=Math.atan2(dx,dz)+rand(-.35,.35),r=size(m)*.72;
  toxinOrbs.push({owner:m,x:m.x+Math.sin(a)*r,z:m.z+Math.cos(a)*r,vx:Math.sin(a)*.48,vz:Math.cos(a)*.48,r:Math.max(.23,size(m)*.30),life:8,arm:.25});
  return true;
}
function releaseToxin(m, attacked=false){
  if(m.species!==35||m.hp<=0||hardActive(m)||(m.toxinAt||0)>sim||toxinOrbs.length>=24||toxinOrbs.filter(o=>o.owner===m).length>=3)return false;
  m.toxinAt=sim+(attacked?16: rand(26, 40));
  let count=attacked?3: 1;
  for(let i=0; i<count&&toxinOrbs.length<24; i++){
    let a=rand(0, TAU), r=size(m)*.55;
    toxinOrbs.push({
      owner: m, x: m.x+Math.sin(a)*r, z: m.z+Math.cos(a)*r, vx: Math.sin(a)*.7, vz: Math.cos(a)*.7, r: Math.max(.16, size(m)*.22), life: 9, arm: 0.6
    }
);
  }
  return true;
}
function updateToxinOrbs(dt){
  for(let i=toxinOrbs.length-1; i>=0; i--){
    let o=toxinOrbs[i];
    o.life-=dt;
    o.arm-=dt;
    o.x+=o.vx*dt;
    o.z+=o.vz*dt;
    o.vx*=Math.pow(.45, dt);
    o.vz*=Math.pow(.45, dt);
    if(o.life<=0){
      toxinOrbs.splice(i, 1);
      continue;
    }
    if(o.arm>0)continue;
    let v=mobs.find(n=>n.hp>0&&n.species!==35&&!phasing(n)&&!hardActive(n)&&bodyOverlap({
      x: o.x, z: o.z, r: o.r
    },
    n));
    if(v){
      v.spikePoisonTime=Math.max(v.spikePoisonTime||0, 3);
      v.spikePoisonTick=v.spikePoisonTick>0?Math.min(1, v.spikePoisonTick): 1;
      v.spikePoisonDamage=Math.max(v.spikePoisonDamage||0, 2.4*nativeDamageScale(o.owner)*venomGenerationScale(o.owner));
      v.spikePoisonSource=o.owner;
      v.venomTime=Math.max(v.venomTime||0, 1.2);
      burst(o.x, o.z, [.37, .77, .28], 5);
      if(v===player)say('Toxina da medusa · envenenado!');
      toxinOrbs.splice(i, 1);
    }
  }
}
function startLurePlayer(m){
  if(calmAvoidsFight(m, player)) return false;
  if(m.species!==19||m.hp<=0||m.stun>0||hardActive(m)||m.darkTime>0||m.energy<10||(m.playerLureCD||0)>sim||dead||player.hp<=0||phasing(player)||hardActive(player)||player.heldBy||player.repelTime>0||player.lureUntil>sim||dist(m, player)>Math.min(12, 5+size(m)*2.2))return false;
  m.playerLureCD=sim+30;
  m.energy-=10;
  player.lureBy=m;
  player.lureUntil=sim+2;
  m.lurePulse=2;
  fxSkill(m, 'lurePulse', Math.min(12, 5+size(m)*2.2), 2);
  say('Isca mortal · atração hipnótica!');
  return true;
}
function playerLured(m){
  return m===player&&m.lureUntil>sim&&m.lureBy?.hp>0&&m.lureBy.stun<=0&&!(m.lureBy.darkTime>0)&&!hardActive(m.lureBy)&&!phasing(m)&&!hardActive(m)&&m.repelTime<=0&&!m.heldBy;
}
function startShellSpin(m, t){
  if(m.species!==24||!hardActive(m)||m.spinCD>0||m.stun>0||!t||t.hp<=0||m.energy<8)return false;
  m.spinCD=9;
  m.spinTime=2.1;
  m.spinStarted=sim;
  m.spinTarget=t;
  m.spinHit=new Set();
  m.shellOpenedAt=Math.max(m.shellOpenedAt||0, sim+2.3);
  m.energy-=8;
  fxSkill(m, 'armor', size(m)*1.5, .7);
  return true;
}
function peckHealth(t){return clamp(t.hp/Math.max(1,maxHP(t)),0,1);}
function peckCandidate(m,t){
  return !!t&&t!==m&&t.species!==16&&t.hp>0&&!t.decorative&&!hardActive(t)&&!phasing(t)&&visibleTo(m,t)&&size(t)<=size(m)*2.5&&dist(m,t)<contactRange(m,t)+4.5&&canHunt(m,t);
}
function peckScore(m,t){
  const hp=peckHealth(t), damage=15*nativeDamageScale(m)*(1-(profile(t).resistance??0));
  return hp*18+dist(m,t)*.65+(t.hp<=damage?-10:0);
}
function startPeck(m, t){
  if(m.species!==16||m.peckCD>0||m.peckTime>0||m.peckRetreat>0||m.stun>0||m.energy<7||hardActive(m)||!t||t.hp<=0||!visibleTo(m, t)||phasing(t)||hardActive(t)||dist(m, t)>contactRange(m, t)+4.5||size(t)>size(m)*2.5)return false;
  if(m!==player&&!peckCandidate(m,t))return false;
  m.target=t; m.intent=(directlyThreatened(m,t)||activeAnger(m,t))?'counter':'hunt';
  m.peckCD=7;
  m.peckTime=.65;
  m.peckTarget=t;
  m.peckHit=false;
  m.peckRetreat=0;
  m.energy-=7;
  m.peckAngle=Math.atan2(t.x-m.x, t.z-m.z);
  fxSkill(m, 'dash', size(m)*1.5, .4);
  return true;
}
function specialMotion(m, dt){
  if(m.stun>0||m.heldBy||m.repelTime>0)return false;
  if(m.species===24&&hardActive(m)){
    let t=m.spinTarget?.hp>0?m.spinTarget: m.aggressor?.hp>0?m.aggressor: m.target?.hp>0?m.target: null;
    if(t&&dist(m, t)<contactRange(m, t)+3)startShellSpin(m, t);
    if(m.spinTime>0){
      t=m.spinTarget;
      let a=t?.hp>0?Math.atan2(t.x-m.x, t.z-m.z): m.angle;
      steer(m, Math.sin(a), Math.cos(a), dt, 3.8);
      for(let v of mobs){
        if(v===m||v.species===m.species||v.hp<=0||phasing(v)||m.spinHit.has(v.id)||dist(m, v)>contactRange(m, v)+.4*size(m)+.35)continue;
        m.spinHit.add(v.id);
        hurt(m, v, 13*nativeDamageScale(m), .18, false, false, true);
        pushAway(m, v, 8+Math.min(7, size(m)*2));
      }
      return true;
    }
  }
  if(m.species===16){
    if(m.peckTime>0){
      let t=m.peckTarget;
      steer(m, Math.sin(m.peckAngle), Math.cos(m.peckAngle), dt, 3.2, m.peckAngle);
      if(t?.hp>0&&!m.peckHit&&!phasing(t)){
        let p=localWorld(m, 0, size(m)*.72);
        p.r=size(m)*.36+.20;
        let front=(t.x-m.x)*Math.sin(m.peckAngle)+(t.z-m.z)*Math.cos(m.peckAngle);
        if(front>0&&(bodyOverlap(p, t)||dist(m, t)<contactRange(m, t)+.22)){
          m.peckHit=true;
          m.biteAnim=.25;
          hurt(m, t, 15*nativeDamageScale(m), .18, false, false, true);
          pushAway(m, t, 3);
          m.peckTime=0;
          m.peckRetreat=1.15;
          fxSkill(m, 'claw', size(m)*.9, .35);
        }
      }
      return true;
    }
    if(m.peckRetreat>0){
      let t=m.peckTarget, dx=t?.hp>0?m.x-t.x: -Math.sin(m.peckAngle), dz=t?.hp>0?m.z-t.z: -Math.cos(m.peckAngle);
      steer(m, dx, dz, dt, 1.8);
      return true;
    }
    if(m.peckCD<=0&&m.hp>maxHP(m)*.30&&m.energy>12&&!mealTarget(m)&&(m.peckScanAt||0)<=sim){
      m.peckScanAt=sim+.25;
      const candidates=mobs.filter(v=>peckCandidate(m,v)).sort((a,b)=>peckScore(m,a)-peckScore(m,b));
      const weak=candidates.find(v=>peckHealth(v)<=.35||v.hp<=15*nativeDamageScale(m)*(1-(profile(v).resistance??0)));
      const defensive=candidates.find(v=>(directlyThreatened(m,v)||activeAnger(m,v)));
      const desperate=m.energy<25&&Math.random()<.10?candidates.find(v=>peckHealth(v)<=.65):null;
      const t=weak||defensive||desperate;
      if(t&&startPeck(m,t))return specialMotion(m,dt);
    }
  }
  return false;
}
function activateDefense(m, source){
  if(!source||source===m||source.hp<=0||m.hp<=0)return;
  let sp=m.species;
  if(sp===6&&m.abilityCD<=0){
    m.hidden=4;
    m.camoSignalUntil=sim+1.5;
    m.abilityCD=12;
    for(let n of mobs)if(n.species!==20&&n.target===m){
      n.target=null;
      n.ai=0;
    }
    return;
  }
  if(sp===35)releaseToxin(m, true);
  if(sp===14&&(m.heldBy||dist(m, source)<contactRange(m, source)+.65||m.hp<maxHP(m)*.45))shrinkEscape(m, source);
  if(sp===14&&!(m.sprintCD>0)){
    m.sprintTime=2.5;
    m.sprintCD=12;
    fxSkill(m, 'dash', size(m)*2, 1);
  }
  if(sp===31)fleeSchool(m, source);
  if(sp===17){
    npcShellDefense(m);
  }
  if((sp===36||m.g.repelGene)&&m!==player&&dist(m, source)<repulsionRange(m))useRepulsion(m);
  if(sp===11&&!(m.tailCD>0)&&dist(m, source)<size(m)*2.7+size(source)){
    m.tailCD=6;
    m.tailAnim=.7;
    let rear=(source.x-m.x)*Math.sin(m.angle)+(source.z-m.z)*Math.cos(m.angle)<0;
    fxSkill(m, 'electric', size(m)*2, 0.7);
    hurt(m, source, (rear?20: 12)*nativeDamageScale(m)*venomGenerationScale(m), rear?1.5: .85, false, true, true);
    if(source.species!==20)source.venomTime=3;
  }
}
function contactAbility(m, n, amount, stun=0){
  let key='native:'+m.id+':'+n.id;
  if((spikeContacts.get(key)||0)>sim)return;
  spikeContacts.set(key, sim+1.2);
  hurt(m, n, amount*nativeDamageScale(m), stun, false, false, true);
}
function tentaclePoint(m, i, j, t=sim){
  let s=size(m), a=i*TAU/12, r=(.35+j*.18)*s;
  return localWorld(m, Math.sin(a+.10*Math.sin(t*2+j+i))*r, Math.cos(a+.10*Math.sin(t*2+j+i))*r);
}
function nativeContacts(){
  for(let m of mobs){
    if(m.hp<=0||phasing(m)||hardActive(m)||![25, 37].includes(m.species))continue;
    let s=size(m);
    for(let n of mobs){
      if(n===m||n.species===m.species||n.hp<=0||phasing(n)||!visibleTo(m, n)||dist(m, n)>s*2+size(n)*2)continue;
      let hit=false;
      if(m.species===37)hit=dist(m, n)<s*.78+radiusAlong(n, (m.x-n.x)/(dist(m, n)||1), (m.z-n.z)/(dist(m, n)||1));
      else for(let i=0; i<12&&!hit; i++)for(let j=1; j<=5&&!hit; j++){
        let p=tentaclePoint(m, i, j);
        p.r=s*.11;
        hit=bodyOverlap(p, n);
      }
      if(hit)contactAbility(m, n, m.species===37?2: 8, m.species===25?.55: 0);
    }
  }
}
function lure(m, dt){
  for(let n of mobs){
    if(calmAvoidsFight(m,n))continue;
    if(n===m||n.hp<=0||phasing(n)||hardActive(n)||n.species===m.species||n===player||size(n)>size(m)*.55||dist(m, n)>size(m)*5+3||n.alert>0)continue;
    n.lureBy=m;
    n.lureUntil=sim+1.1;
  }
}

// ============================================================================
// KRAKEN — grito abissal que puxa criaturas e tentáculos que as levam à boca.
// Fases: idle → cry (grito grave + ecos na água) → feast (prende uma a uma).
// Cada tentáculo segura uma presa: o Kraken segura no máximo 8 animais.
// Presa pequena é engolida inteira; as maiores recebem dano até morrer.
// Quem morre aqui alimenta o Kraken na hora e NÃO solta carne.
// Dá para escapar causando dano suficiente ao Kraken (ou a quem o ataca).
// ============================================================================
const krakenRules=Object.freeze({
  tentacles:8, cryDuration:3.8, windup:.7, cooldown:[16,22], grabWindow:3.2, grabGap:.45,
  cryReach:4.8, pullStop:1.25, grabReach:3.0, mouth:.70, swallowRatio:.16
});
function krakenMouth(n){
  const d=size(n)*krakenRules.mouth;
  return {x:n.x+Math.sin(n.angle)*d, z:n.z+Math.cos(n.angle)*d};
}
function krakenPreyOK(n,v){
  return v!==n&&v.hp>0&&!v.decorative&&!v.abyssEncounter&&v.species!==29&&!v.deathQueued&&
    !(v.krImmune>sim)&&!phasing(v)&&!hardActive(v)&&!calmAvoidsFight(n,v);
}
function krakenEscapeThreshold(n){return 14+maxHP(n)*.012;}
function krakenRelease(n,g,escaped=false){
  const i=n.krGrips?n.krGrips.indexOf(g):-1;
  if(i>=0)n.krGrips.splice(i,1);
  const v=g.v;
  if(!v)return;
  if(v.heldBy===n)v.heldBy=null;
  if(v.hp>0){
    v.noMeat=false;
    v.swallowed=false;
    if(escaped){
      const dx=v.x-n.x, dz=v.z-n.z, d=Math.hypot(dx,dz)||1;
      v.knockX=(v.knockX||0)+dx/d*9;
      v.knockZ=(v.knockZ||0)+dz/d*9;
      v.krImmune=sim+4.5;
      if(v===player)say('Você se soltou do tentáculo!');
    }
  }
}
// Dano causado ao Kraken solta quem está preso: o dano do próprio preso conta inteiro;
// dano de terceiros conta pela metade no tentáculo mais próximo do atacante.
function krakenPressure(n,source,d){
  if(!n.krGrips?.length||!(d>0)||!source||source===n)return;
  let g=n.krGrips.find(q=>q.v===source);
  if(g)g.pressure+=d;
  else{
    g=bestBy(n.krGrips,q=>q.v&&q.v.hp>0,q=>dist(q.v,source));
    if(g)g.pressure+=d*.5;
  }
  if(g&&g.pressure>=krakenEscapeThreshold(n))krakenRelease(n,g,true);
}
function krakenFeed(n,v,swallowed){
  const ratio=size(v)/Math.max(.01,size(n));
  nourish(n,Math.max(1,Math.round(2+ratio*14)),Math.min(45,10+ratio*110));
  n.hp=Math.min(maxHP(n),n.hp+Math.min(maxHP(n)*.04,maxHP(v)*.2));
  n.krJawKick=1;
  const m=krakenMouth(n), s=size(n);
  for(let i=0;i<(swallowed?14:18);i++){
    const a=rand(0,TAU), sp=rand(.5,2.4)*Math.sqrt(Math.max(.4,size(v)));
    particles.push({x:m.x,z:m.z,vx:Math.sin(a)*sp,vz:Math.cos(a)*sp,y:rand(.1,.6)*s*.3,life:rand(.6,1.5),col:[.55,.06,.08],r:rand(.03,.09)*Math.sqrt(Math.max(.4,size(v)))});
  }
  krakenGulpSound(n);
}
function krakenKill(n,v,swallowed){
  v.noMeat=true;
  v.swallowed=!!swallowed;
  hurt(n,v,v.hp+9999,0,true,false,true);
  if(v.hp>0)v.hp=0;
  krakenFeed(n,v,swallowed);
}
function krakenGrab(n,v,slotHint=-1){
  const used=new Set(n.krGrips.map(g=>g.slot));
  const loc=Math.atan2(v.x-n.x,v.z-n.z)-n.angle;
  const base=Math.round((((loc%TAU)+TAU)%TAU)/(TAU/8))%8;
  let slot=(slotHint>=0&&!used.has(slotHint))?slotHint:-1;
  for(let k=0;k<8&&slot<0;k++){
    for(const sg of (k?[1,-1]:[1])){
      const q=((base+sg*k)%8+8)%8;
      if(!used.has(q)){slot=q;break;}
    }
  }
  if(slot<0)return false;
  n.krGrips.push({v,slot,t:0,ext:0,state:'reel',st:0,pressure:0,tick:.8});
  v.heldBy=n;
  v.krImmune=0;
  if(v===player)say('O Kraken agarrou você! Cause dano para se soltar.');
  return true;
}
function krakenTick(n,dt){
  const R=krakenRules, s=size(n);
  const k=n.kr??={phase:'idle',t:0,cd:rand(2.5,5),echo:0,gap:0,grab:0};
  n.krGrips??=[];
  n.krFreeze=Math.max(0,(n.krFreeze||0)-dt);
  if(n.hp<=0){
    for(const g of [...n.krGrips])krakenRelease(n,g);
    return;
  }
  k.cd=Math.max(0,k.cd-dt);
  const reach=s*R.cryReach, thr=krakenEscapeThreshold(n), mouth=krakenMouth(n);
  let crying=false;
  if(n.stun>0&&k.phase==='cry'){k.phase='idle';k.cd=rand(8,12);}
  if(k.phase==='idle'){
    if(k.cd<=0&&n.stun<=0&&mobs.some(v=>krakenPreyOK(n,v)&&!v.heldBy&&dist(v,n)<reach*.9)){
      k.phase='cry';k.t=0;k.echo=.35;
      krakenCrySound(n);
    }
    else if(k.cd>0&&n.stun<=0&&n.krGrips.length<R.tentacles){
      // Habilidade em cooldown: o tentáculo que encosta em alguém agarra e leva à boca.
      k.touch=Math.max(0,(k.touch||0)-dt);
      if(k.touch<=0){
        const used=new Set(n.krGrips.map(g=>g.slot));
        for(const v of mobs){
          if(!krakenPreyOK(n,v)||v.heldBy||dist(v,n)>s*3.4+size(v)*2)continue;
          const slot=krakenContact(n,v,used);
          if(slot>=0&&krakenGrab(n,v,slot)){k.touch=R.grabGap;break;}
        }
      }
    }
  }
  else if(k.phase==='cry'){
    crying=true;
    k.t+=dt;
    n.krFreeze=.25;
    n.vx*=.9;n.vz*=.9;
    const fadeOut=clamp((R.cryDuration-k.t)/.5,0,1);
    const ramp=clamp((k.t-R.windup)/.6,0,1)*fadeOut;
    k.echo-=dt;
    if(k.t>.3&&k.echo<=0&&k.t<R.cryDuration-.4){
      k.echo=.3;
      abilityFX.push({kind:'krakenCry',x:n.x,z:n.z,r:reach,t:0,life:2.0,id:n.id,fixed:true});
    }
    for(const v of mobs){
      if(!krakenPreyOK(n,v)||v.heldBy)continue;
      const d=dist(v,n);
      if(d>reach)continue;
      if(v===player)v.abyssFear=1;
      const stop=s*R.pullStop+size(v)*.5;
      if(d<=stop||ramp<=0)continue;
      const ratio=size(v)/Math.max(.01,s);
      const strength=clamp(1.15-ratio*.9,.5,1.1);
      const pull=clamp(s*.85,5,20)*ramp*strength*(.6+.4*(1-d/reach));
      const mv=Math.min(pull*dt,d-stop);
      v.x=clamp(v.x+(n.x-v.x)/d*mv,-W+1,W-1);
      v.z=clamp(v.z+(n.z-v.z)/d*mv,-W+1,W-1);
    }
    if(k.t>=R.cryDuration){k.phase='feast';k.t=0;k.grab=R.grabWindow;k.gap=.2;}
  }
  else if(k.phase==='feast'){
    k.t+=dt;
    k.grab-=dt;
    k.gap-=dt;
    n.krFreeze=.25;
    n.vx*=.9;n.vz*=.9;
    if(k.grab>0&&k.gap<=0&&n.krGrips.length<R.tentacles){
      const v=bestBy(mobs,q=>krakenPreyOK(n,q)&&!q.heldBy&&dist(q,n)<=s*R.grabReach+size(q),q=>dist(q,n));
      if(v&&krakenGrab(n,v))k.gap=R.grabGap;
    }
    const anyNear=mobs.some(q=>krakenPreyOK(n,q)&&!q.heldBy&&dist(q,n)<=s*R.grabReach+size(q));
    if(!n.krGrips.length&&(k.grab<=0||(!anyNear&&k.t>1.2))){
      k.phase='idle';k.cd=rand(R.cooldown[0],R.cooldown[1]);
    }
  }
  // Presas presas: reel → boca → engolir ou triturar.
  for(const g of [...n.krGrips]){
    const v=g.v;
    if(!v||v.hp<=0||v.deathQueued||phasing(v)||hardActive(v)||n.stun>0){krakenRelease(n,g,false);continue;}
    n.krFreeze=.25;
    g.t+=dt;
    g.ext=Math.min(1,g.ext+dt/.35);
    const ratio=size(v)/Math.max(.01,s);
    g.pressure+=dt*thr*.05*clamp(ratio*4,.3,1.5);
    if(g.pressure>=thr){krakenRelease(n,g,true);continue;}
    const dps=(30+maxHP(v)*.08)*Math.sqrt(nativeDamageScale(n));
    const dx=mouth.x-v.x, dz=mouth.z-v.z, d=Math.hypot(dx,dz);
    const stopD=size(v)*.30+s*.05;
    if(g.state==='reel'){
      if(d>stopD){
        const sp=clamp(s*.75/(1+ratio*2),3,16), mv=Math.min(sp*dt,d-stopD);
        v.x=clamp(v.x+dx/d*mv,-W+1,W-1);
        v.z=clamp(v.z+dz/d*mv,-W+1,W-1);
        g.tick-=dt;
        if(g.tick<=0){
          g.tick=.8;
          // Aperto durante o arrasto: machuca, mas quem morre é na boca. Pequenas não sofrem.
          if(ratio>=R.swallowRatio&&v.hp>70)hurt(n,v,Math.min(dps*.14,v.hp*.35),0,true,false,true);
        }
      }
      else{
        g.state=(ratio<R.swallowRatio||v.hp<=70)?'swallow':'chew';
        g.st=0;g.tick=.5;
      }
    }
    if(g.state==='swallow'){
      g.st+=dt;
      v.x=mix(v.x,mouth.x,Math.min(1,dt*9));
      v.z=mix(v.z,mouth.z,Math.min(1,dt*9));
      if(g.st>=.28){krakenKill(n,v,true);krakenRelease(n,g,false);continue;}
    }
    else if(g.state==='chew'){
      g.st+=dt;
      v.x=mix(v.x,mouth.x,Math.min(1,dt*6));
      v.z=mix(v.z,mouth.z,Math.min(1,dt*6));
      g.tick-=dt;
      if(g.tick<=0){
        g.tick=.5;
        const dmg=dps*.5;
        if(v.hp<=dmg){krakenKill(n,v,false);krakenRelease(n,g,false);continue;}
        hurt(n,v,dmg,0,true,false,true);
        n.krJawKick=.7;
      }
    }
  }
  // Mistura suave das poses para a animação.
  const chewing=n.krGrips.some(g=>g.state!=='reel');
  n.krCry=mix(n.krCry||0,crying&&k.t>.12?1:0,Math.min(1,dt*(crying?4.5:2.5)));
  n.krJawKick=Math.max(0,(n.krJawKick||0)-dt*3);
  const jawT=Math.max(crying?.8:0,chewing?.45+.3*Math.sin(sim*9):0,n.krJawKick);
  n.krJaw=mix(n.krJaw||0,jawT,Math.min(1,dt*10));
}
// Grito grave: três vozes graves que afundam de tom (a sensação de algo sendo puxado),
// tremolo áspero, ruído de rumor e um estrondo sub-grave no início.
function krakenCrySound(n){
  if(!amb||!ambOn||paused||!player)return;
  try{
    const ac=amb.ctx;
    if(ac.state!=='running')return;
    const d=dist(n,player), range=Math.max(70,size(n)*9);
    if(d>range)return;
    const vol=clamp(Math.pow(1-d/range,1.2),0,1)*.9+.1;
    const now=ac.currentTime, dur=krakenRules.cryDuration+.9;
    const out=ac.createGain();
    out.gain.setValueAtTime(.0001,now);
    out.gain.linearRampToValueAtTime(vol*.9,now+.6);
    out.gain.setValueAtTime(vol*.9,now+dur-1.5);
    out.gain.exponentialRampToValueAtTime(.001,now+dur);
    const shaper=ac.createWaveShaper(), curve=new Float32Array(1024);
    for(let i=0;i<1024;i++){const x=i/512-1;curve[i]=Math.tanh(x*3.2);}
    shaper.curve=curve;
    const lp=ac.createBiquadFilter();
    lp.type='lowpass';lp.Q.value=3.5;
    lp.frequency.setValueAtTime(130,now);
    lp.frequency.exponentialRampToValueAtTime(440,now+1.3);
    lp.frequency.exponentialRampToValueAtTime(90,now+dur);
    const trem=ac.createGain();
    trem.gain.value=.65;
    const lfo=ac.createOscillator(), lfoGain=ac.createGain();
    lfo.frequency.setValueAtTime(6,now);
    lfo.frequency.linearRampToValueAtTime(13,now+dur);
    lfoGain.gain.value=.35;
    lfo.connect(lfoGain);lfoGain.connect(trem.gain);
    const nodes=[lfo];
    for(const [f,type,lvl] of [[46,'sawtooth',.55],[47.8,'sawtooth',.45],[23.5,'sine',.9]]){
      const o=ac.createOscillator(), og=ac.createGain(), vib=ac.createOscillator(), vg=ac.createGain();
      o.type=type;
      o.frequency.setValueAtTime(f*1.28,now);
      o.frequency.exponentialRampToValueAtTime(f*.8,now+dur);
      vib.frequency.value=5.2;vg.gain.value=f*.045;
      vib.connect(vg);vg.connect(o.frequency);
      og.gain.value=lvl;
      o.connect(og);og.connect(shaper);
      o.start(now);o.stop(now+dur+.1);vib.start(now);vib.stop(now+dur+.1);
      nodes.push(o,vib);
    }
    shaper.connect(lp);lp.connect(trem);trem.connect(out);
    // rumor de ruído marrom, filtrado em faixa grave
    const N=Math.floor(ac.sampleRate*dur), buf=ac.createBuffer(1,N,ac.sampleRate), data=buf.getChannelData(0);
    let last=0;
    for(let i=0;i<N;i++){last=.98*last+.02*(Math.random()*2-1);data[i]=last*5;}
    const ns=ac.createBufferSource(), bp=ac.createBiquadFilter(), ng=ac.createGain();
    ns.buffer=buf;bp.type='bandpass';bp.Q.value=1.2;
    bp.frequency.setValueAtTime(70,now);
    bp.frequency.linearRampToValueAtTime(150,now+1.4);
    bp.frequency.linearRampToValueAtTime(60,now+dur);
    ng.gain.value=.55;
    ns.connect(bp);bp.connect(ng);ng.connect(out);
    ns.start(now);
    // estrondo sub-grave de abertura
    const boom=ac.createOscillator(), bg=ac.createGain();
    boom.type='sine';
    boom.frequency.setValueAtTime(52,now);
    boom.frequency.exponentialRampToValueAtTime(19,now+1.3);
    bg.gain.setValueAtTime(.0001,now);
    bg.gain.linearRampToValueAtTime(.9,now+.08);
    bg.gain.exponentialRampToValueAtTime(.001,now+1.5);
    boom.connect(bg);bg.connect(out);
    boom.start(now);boom.stop(now+1.6);
    lfo.start(now);lfo.stop(now+dur+.1);
    const pan=ac.createStereoPanner?ac.createStereoPanner():null;
    const bus=amb.gameBus||amb.mg;
    if(pan){
      pan.pan.value=clamp((n.x-player.x)/range*2,-.8,.8);
      out.connect(pan);pan.connect(bus);
    }
    else out.connect(bus);
    setTimeout(()=>{try{out.disconnect();if(pan)pan.disconnect();}catch(e){}},(dur+.5)*1000);
  }
  catch(e){console.warn('Grito do Kraken indisponível:',e);}
}
function krakenGulpSound(n){
  if(!amb||!ambOn||paused||!player)return;
  try{
    const ac=amb.ctx;
    if(ac.state!=='running')return;
    const d=dist(n,player), range=Math.max(60,size(n)*7);
    if(d>range)return;
    const vol=clamp(Math.pow(1-d/range,1.2),0,1)*.6+.08, now=ac.currentTime;
    const o=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter();
    o.type='sine';
    o.frequency.setValueAtTime(130,now);
    o.frequency.exponentialRampToValueAtTime(42,now+.32);
    lp.type='lowpass';lp.frequency.value=260;
    g.gain.setValueAtTime(.0001,now);
    g.gain.linearRampToValueAtTime(vol,now+.04);
    g.gain.exponentialRampToValueAtTime(.001,now+.4);
    o.connect(lp);lp.connect(g);g.connect(amb.gameBus||amb.mg);
    o.start(now);o.stop(now+.45);
    o.onended=()=>{try{g.disconnect();lp.disconnect();}catch(e){}};
  }
  catch(e){}
}
// Devolve o índice (0-7) do tentáculo que encosta em v, ou -1. Usa a mesma curva do desenho
// (pose de repouso) para o toque coincidir com o que se vê; tentáculos em "used" já seguram alguém.
function krakenContact(m, v, used=null){
  const s=size(m), cry=m.krCry||0, N=11;
  for(let i=0; i<8; i++){
    if(used&&used.has(i))continue;
    const a=i*TAU/8;
    for(let j=1; j<=N*2; j++){
      const f=j/(N*2);
      const q=a+.24*Math.sin(sim*.9+f*4.4+i)*(.6+f)*(1-.4*cry)+.10*f*Math.sin(sim*2.1-f*5+i*1.3);
      const rr=(.48+2.31*f)*s*(1+.10*cry)*(1-.10*f*f*Math.sin(sim*.6+i));
      const p=localWorld(m, Math.sin(q)*rr, Math.cos(q)*rr);
      p.r=s*(.165*Math.pow(1-f,.9)+.03);
      if(bodyOverlap(p, v))return i;
    }
  }
  return -1;
}
// ============================================================================
// PEIXE-FITA — ataque à distância: extensão, colisão e recolhimento da língua.
// O alcance parte da boca; a direção é fixada ao disparar. Sem repulsão.
// ============================================================================
const ribbonTongueRules = Object.freeze({
  damage:16, cooldown:6, slow:.25, slowDuration:2,
  windup:.18, extend:.24, retract:.30, reach:2.8, minReach:3.2, energy:4
});
function ribbonTongueReach(m){
  return Math.max(ribbonTongueRules.minReach, size(m)*ribbonTongueRules.reach);
}
function ribbonTongueLength(m,elapsed=m.tongueElapsed||0){
  const r=ribbonTongueRules, t=elapsed-r.windup;
  return ribbonTongueReach(m)*clamp(t<r.extend?t/r.extend:1-(t-r.extend)/r.retract,0,1);
}
function ribbonTongueOrigin(m){
  // Centro frontal da cabeça, alinhado à boca e não à cauda.
  const s=size(m), a=m.tongueAngle??m.angle;
  return {x:m.x+Math.sin(a)*.91*s,z:m.z+Math.cos(a)*.91*s};
}
function startRibbonTongue(m,target){
  const r=ribbonTongueRules;
  if(m.species!==23||m.nativeCD>0||m.tongueActive||m.stun>0||m.heldBy||hardActive(m)||phasing(m)||m.energy<r.energy||!target||target===m||target.hp<=0||phasing(target)||!visibleTo(m,target))return false;
  const dx=target.x-m.x,dz=target.z-m.z,aim=Math.atan2(dx,dz);
  const error=Math.atan2(Math.sin(aim-m.angle),Math.cos(aim-m.angle));
  if(Math.abs(error)>.40||dist(m,target)>size(m)*.91+ribbonTongueReach(m)+Math.max(...bodyRadii(target)))return false;
  m.tongueActive=true;
  m.tongueElapsed=0;
  m.tongueAngle=m.angle;
  m.tongueHit=false;
  m.nativeCD=r.cooldown;
  m.energy-=r.energy;
  return true;
}
function tickRibbonTongue(m,dt){
  if(!m.tongueActive)return;
  const r=ribbonTongueRules;
  if(m.hp<=0||m.stun>0||m.heldBy||hardActive(m)||phasing(m)){
    m.tongueActive=false;return;
  }
  const previous=m.tongueElapsed;
  m.tongueElapsed+=dt;
  if(!m.tongueHit&&m.tongueElapsed>=r.windup&&previous<=r.windup+r.extend){
    const length=ribbonTongueLength(m,Math.min(m.tongueElapsed,r.windup+r.extend));
    const o=ribbonTongueOrigin(m), a=m.tongueAngle, step=Math.max(.06,size(m)*.10);
    // Amostrar todo o segmento estendido evita atravessar presas pequenas entre frames.
    for(let i=0;i<=Math.ceil(length/step)&&!m.tongueHit;i++){
      const d=Math.min(length,i*step), p={x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d,r:Math.max(.09,size(m)*.12)};
      const v=mobs.find(v=>v!==m&&v.hp>0&&!v.decorative&&(v.species!==m.species||hostilePair(m,v))&&!phasing(v)&&bodyOverlap(p,v));
      if(v){
        m.tongueHit=true;
        if(hurt(m,v,r.damage*nativeDamageScale(m))>0)v.tongueSlow=Math.max(v.tongueSlow||0,r.slowDuration);
      }
    }
  }
  if(m.tongueElapsed>=r.windup+r.extend+r.retract)m.tongueActive=false;
}
function drawRibbonTongue(m,t){
  if(m.species!==23||!m.tongueActive)return;
  const len=ribbonTongueLength(m);
  if(len<=.001)return;
  const s=size(m),o=ribbonTongueOrigin(m),a=m.tongueAngle??m.angle;
  const y=(m.depth||0)+(.65+Math.sin(t*2+m.id)*.065)*s-.06*s;
  const dx=Math.sin(a),dz=Math.cos(a),width=Math.max(.035,s*.057);
  draw(meshes.small,o.x+dx*len*.5,y,o.z+dz*len*.5,width,width,len*.53,[.74,.28,.35],a);
  draw(meshes.small,o.x+dx*len,y,o.z+dz*len,width*1.3,width*.86,width*1.6,[.88,.39,.43],a);
}
function nativeTick(n, dt){
  n.tongueSlow=Math.max(0,(n.tongueSlow||0)-dt);
  if(n.species===23)tickRibbonTongue(n,dt);
  let peckWas=n.peckTime||0;
  for(let k of ['shrinkCD', 'shrinkTime', 'spinCD', 'spinTime', 'peckCD', 'peckTime', 'peckRetreat', 'lurePulse'])n[k]=Math.max(0, (n[k]||0)-dt);
  if(peckWas>0&&n.peckTime<=0)n.peckRetreat=1.15;
  if(n.species===14)n.shrinkBlend=mix(n.shrinkBlend||0, n.shrinkTime>0?1: 0, Math.min(1, dt*8));
  if(n.species===35){
    if(n.intent==='flee'&&n.target?.hp>0)releaseFleeToxin(n,n.target);
    if(n.toxinAt===undefined)n.toxinAt=sim+rand(15, 35);
    else if(n.toxinAt<=sim)releaseToxin(n, false);
  }
  if(n.species===19&&n.lurePulse<=0&&dist(n, player)<12)startLurePlayer(n);
  for(let k of ['bloodScent', 'bloodParticle', 'sprintCD', 'sprintTime', 'fatigueTime', 'flashCD', 'tailCD', 'tailAnim', 'repelTime', 'venomTime', 'darkTime', 'nativeCD', 'chargeWind', 'chargeTime', 'jawAnim', 'dodgeCD', 'gripTick'])n[k]=Math.max(0, (n[k]||0)-dt);
  if(n.bloodScent>0&&n.bloodParticle<=0&&n.heldBy?.species!==29){
    n.bloodParticle=.35;
    if(dist(n, player)<26&&visibleTo(player, n))burst(n.x, n.z, [.48, .018, .035], 1);
  }
  if(n.species===14&&n.sprintTime>0&&n.sprintTime<=dt)n.fatigueTime=3;
  if(n.species===35){
    let r=size(n)*3.5+1, head=localWorld(n, 0, n.species===16?size(n)*.7: 0);
    for(let f of food)if(edible(n, f)&&dist(n, f)<r){
      f.x=mix(f.x, head.x, dt*2);
      f.z=mix(f.z, head.z, dt*2);
    }
  }
  if(n.species===19&&n.nativeCD<=0){
    lure(n, dt);
  }
  if(n.species===29&&n.abyssEncounter)krakenTick(n, dt);
  if(n.extraGrips){
    n.extraGrips=n.extraGrips.filter(v=>{
      if(n.hp<=0||v.hp<=0||v.extraGripUntil<=sim||phasing(v)||hardActive(v)||n.stun>0){
        if(v.heldBy===n)v.heldBy=null;
        return false;
      }
      return true;
    }
);
  }
}
function specialAI(m, dt){
  let sp=m.species;
  if(m.repelTime>0){
    steer(m, m.repelX, m.repelZ, dt, 1.05);
    return true;
  }
  if(m.heldBy?.species===7){
    steer(m, 0, 0, dt);
    return true;
  }
  if(m.gripTarget&&[18, 26, 29].includes(sp))return true;
  if(sp===7&&m.gripTarget){
    steer(m, 0, 0, dt);
    return true;
  }
  if(m.lureUntil>sim&&m.lureBy?.hp>0&&m.alert<=0){
    let v=m.lureBy;
    steer(m, v.x-m.x, v.z-m.z, dt, .65);
    return true;
  }
  if(sp===31){
    if(m.scatterUntil>sim){
      steer(m, Math.sin(m.scatterAngle), Math.cos(m.scatterAngle), dt, 1.5);
      return true;
    }
    let kin=mobs.filter(n=>n!==m&&n.hp>0&&n.species===31&&dist(m, n)<30);
    if(kin.length){
      let x=kin.reduce((a, n)=>a+n.x, 0)/kin.length, z=kin.reduce((a, n)=>a+n.z, 0)/kin.length;
      if(Math.hypot(x-m.x, z-m.z)>5){
        steer(m, x-m.x, z-m.z, dt, 1);
        return true;
      }
    }
  }
  if(sp===18&&m.hp<maxHP(m)*.19&&m.aggressor?.hp>0){
    releaseGrip(m);
    steer(m, m.x-m.aggressor.x, m.z-m.aggressor.z, dt, 1.25);
    return true;
  }
  let threat=null, bd=Infinity;
  if([6, 14, 32, 36].includes(sp)){
    for(let n of mobs){
      if(n===m||n.hp<=0||!carn(n)||phasing(n)||!visibleTo(m, n)||size(n)<size(m)*.8)continue;
      let d=dist(n, m);
      if(d<7+size(n)&&d<bd){
        threat=n;
        bd=d;
      }
    }
    if(threat)activateDefense(m, threat);
  }
  if(sp===17&&hardActive(m)){
    steer(m, 0, 0, dt);
    return true;
  }
  if(sp===27&&m.chargeWind>0){
    steer(m, 0, 0, dt);
    return true;
  }
  if(sp===27&&m.chargeTime>0){
    steer(m, Math.sin(m.chargeAngle), Math.cos(m.chargeAngle), dt, 2.6);
    for(let v of mobs)if(v!==m&&v.species!==m.species&&v.hp>0&&!m.chargeHit.has(v.id)&&dist(m, v)<size(m)*1.5+size(v)){
      m.chargeHit.add(v.id);
      hurt(m, v, 80*nativeDamageScale(m), 1, true);
      pushAway(m, v, 21);
    }
    return true;
  }
  if(sp===27&&m.nativeCD<=0){
    let v=bestBy(mobs,n=>n!==m&&n.hp>0&&n.species!==sp&&visibleTo(m, n)&&canHunt(m, n)&&n.bloodScent>0&&size(n)<size(m)*1.3&&dist(n, m)<(sp===27?60: 36),n=>dist(n,m));
    if(v){
      m.target=v;
      m.intent='hunt';
      m.ai=.5;
      if(sp===27&&dist(v, m)<size(m)*4+5){
        m.chargeWind=.85;
        m.chargeAngle=Math.atan2(v.x-m.x, v.z-m.z);
        m.chargeHit=new Set();
        m.nativeCD=9;
        fxSkill(m, 'dash', size(m)*2, 1.2);
        return true;
      }
      steer(m, v.x-m.x, v.z-m.z, dt, sp===10?1.07: 1.5);
      if(prey(m))attack(m);
      return true;
    }
  }
  if(sp===26&&m.grabCD<=0&&m.hp>maxHP(m)*(m.abyssEncounter?.08:.15)){
    let v=bestBy(mobs,n=>n!==m&&n.hp>0&&n.species!==sp&&!n.heldBy&&canHunt(m, n)&&!hardActive(n)&&size(n)<size(m)*1.2&&dist(n, m)<size(m)*5.2,n=>dist(n,m));
    if(v&&attachTentacle(m, v)){
      m.vx=m.vz=0;
      fxSkill(m, "claw", size(m)*2.5, .9);
      return true;
    }
  }
  if(sp===27&&m.nativeCD<=0&&m.target?.hp>0&&m.target.species!==m.species&&canHunt(m, m.target)&&dist(m, m.target)<size(m)*4+5){
    m.chargeWind=.85;
    m.chargeAngle=Math.atan2(m.target.x-m.x, m.target.z-m.z);
    m.chargeHit=new Set();
    m.nativeCD=9;
    fxSkill(m, 'dash', size(m)*2, 1.2);
    return true;
  }
  if(sp===28&&m.nativeCD<=0&&m.target?.hp>0&&m.target.species!==m.species&&canHunt(m, m.target)&&dist(m, m.target)<size(m)*2.4+size(m.target)){
    m.nativeCD=5;
    m.jawAnim=.7;
    let v=m.target;
    hurt(m, v, 55*nativeDamageScale(m), 0, true);
    v.darkTime=5;
    fxSkill(m, 'claw', size(m)*2.5, .7);
    return true;
  }
  if(sp===23&&m.alert>0&&m.aggressor?.hp>0)startRibbonTongue(m,m.aggressor);
  return false;
}
function settleGrips(dt){
  for(let m of mobs){
    if(m.hp<=0)continue;
    let v=m.gripTarget;
    if(v&&v.hp>0&&m.gripTime>0){
      if(m.species===7&&v.heldBy===m&&!phasing(v)&&!hardActive(v)&&m.stun<=0&&!phasing(m)&&!hardActive(m)){
        if(m.gripTick<=0){
          m.gripTick=1;
          hurt(m,v,nativeGripDamage(m),0,false,false,true);
          if(v.hp<=0)releaseGrip(m);
        }
      }
      if([18, 26, 29].includes(m.species)){
        if(m.species===18){
          let a=v.angle+PI*.65, rr=size(v)*.58+size(m)*.25;
          m.x=clamp(v.x+Math.sin(a)*rr, -W+1, W-1);
          m.z=clamp(v.z+Math.cos(a)*rr, -W+1, W-1);
          turnToward(m, Math.atan2(v.x-m.x, v.z-m.z), dt);
        }
        else{
          let pull=m.species===26?2.3: .9, dx=m.x-v.x, dz=m.z-v.z, d=Math.hypot(dx, dz), stop=size(m)*.60+size(v)*.32, move=Math.min(Math.max(0, d-stop), size(m)*pull*dt);
          if(d>.001){
            v.x+=dx/d*move;
            v.z+=dz/d*move;
          }
        }
        if(m.gripTick<=0){
          m.gripTick=m.species===26?.9: 1;
          hurt(m, v, nativeGripDamage(m), 0, m.species===26||m.species===29, false, true);
        }
      }
    }
    for(let v of m.extraGrips||[]){
      v.x=mix(v.x, m.x, Math.min(1, dt*.8));
      v.z=mix(v.z, m.z, Math.min(1, dt*.8));
      v.extraDamageAt??=sim+.8;
      if(sim>=v.extraDamageAt){
        v.extraDamageAt=sim+.8;
        hurt(m, v, 16*nativeDamageScale(m), 0, true, false, true);
      }
    }
  }
}
function releaseInk(m){
  if(m.species===26||m.inkCD>0||m.hp<=0)return false;
  m.inkCD=12;
  m.hidden=3;
  m.camoSignalUntil=sim+1.5;
  m.boost=1.6;
  m.dashFactor=2.1;
  let r=size(m)*3.1+1.2;
  inkClouds.push({
    x: m.x, z: m.z, r, life: 3.2, total: 3.2, owner: m, hit: new Set([m.id])
  }
);
  abilityFX.push({
    kind: 'ink', x: m.x, z: m.z, r, t: 0, life: 3.2, id: m.id
  }
);
  return true;
}
function playerGrip(m){
  if(m.gripTarget){
    releaseGrip(m);
    return true;
  }
  if(m.grabCD>0){
    if(m===player)say("Constrição recarregando · "+m.grabCD.toFixed(1)+"s");
    return false;
  }
  if(m.energy<8)return false;
  let targets=mobs.filter(n=>n!==m&&n.hp>0&&!n.decorative&&(n.species!==m.species||hostilePair(m, n))&&!n.heldBy&&!phasing(n)&&!hardActive(n)&&visibleTo(m, n)&&dist(m, n)<=size(m)*2.1+size(n)).sort((a, b)=>dist(m, a)-dist(m, b));
  if(!targets.length){
    if(m===player)say("Aproxime-se de uma presa para agarrar.");
    return false;
  }
  if(!attachTentacle(m, targets[0]))return false;
  m.energy-=8;
  fxSkill(m, "claw", size(m)*2, .7);
  if(m===player){
    rallyAttack(m, targets[0]);
    say("Constrição · BD para soltar");
  }
  return true;
}
function attachTentacle(m, n){
  if(m===n||n.heldBy||m.gripTime>0||(m.species===18&&m.hp<maxHP(m)*.19)||phasing(n)||hardActive(n)||dist(m, n)>size(m)*(m.species===26?5.2: 2.1)+size(n))return false;
  m.grabCD=m.species===26?(m.abyssEncounter?12:18): 12;
  m.gripTime=m.species===29?5: m.species===26?3.8: m.species===18?5: 3;
  m.gripTick=m.species===7?.5:m.species===26?.9:1;
  m.gripTarget=n;
  m.gripPressure=0;
  n.heldBy=m;
  if(n===player)say(m.species===7?'Uma pinça prendeu você!':'Um tentáculo agarrou você!');
  return true;
}
function releaseGrip(m){
  if(m.gripTarget?.heldBy===m)m.gripTarget.heldBy=null;
  m.gripTime=0;
  m.gripTarget=null;
}
function clawHoldPoint(m, v){
  let s=size(m), l=s*.94*(m.g.length||1), D=l*1.08+s*.2+size(v)*.3;
  return [m.x+Math.sin(m.angle)*D, m.z+Math.cos(m.angle)*D];
}
function clawHold(m, v, dt){
  let p=clawHoldPoint(m, v), k=1-Math.exp(-dt*16);
  v.x+=(p[0]-v.x)*k;
  v.z+=(p[1]-v.z)*k;
}
function updateSpecial(dt){
  if(player.lureUntil>sim&&!playerLured(player)){
    player.lureUntil=0;
    player.lureBy=null;
  }
  for(let n of mobs){
    updateBloodFaro(n, dt);
    for(let k of ['blind', 'inkCD', 'grabCD'])n[k]=Math.max(0, (n[k]||0)-dt);
    if(n.gripTime>0){
      n.gripTime-=dt;
      let v=n.gripTarget;
      if(n.hp<=0||!v||v.hp<=0||phasing(v)||phasing(n)||hardActive(v)||n.stun>0||n.gripTime<=0||(n.species===18&&n.hp<maxHP(n)*.19)||dist(n, v)>size(n)*(n.species===26?6: 3.4)+size(v)*1.5)releaseGrip(n);
      else if(n.species===7)clawHold(n, v, dt);
    }
    else if(n.gripTarget)releaseGrip(n);
    if(n.heldBy&&(n.heldBy.hp<=0||n.heldBy.gripTarget!==n&&!n.heldBy.extraGrips?.includes(n)&&!n.heldBy.krGrips?.some(q=>q.v===n)))n.heldBy=null;
  }
  for(let i=inkClouds.length-1; i>=0; i--){
    let c=inkClouds[i];
    c.life-=dt;
    if(c.life<=0){
      inkClouds.splice(i, 1);
      continue;
    }
    let radius=c.r*clamp((c.total-c.life)*2.8, .35, 1);
    for(let n of mobs){
      if(n.hp<=0||c.hit.has(n.id)||phasing(n)||dist(n, c)>radius+size(n)*.3)continue;
      c.hit.add(n.id);
      if(n.species===20)continue;
      n.blind=Math.max(n.blind, 4);
      n.blindTurn=0;
      n.target=null;
      n.ai=0;
      if(n===player)say('Tinta nos olhos · visão perdida!');
    }
  }
}
function backgroundVisible(b){
  let aspect=canvas.width/Math.max(1, canvas.height), height=Math.max(35, size(player)*3.5), vp=mul(ortho(cam.zoom*aspect, cam.zoom), view([cam.x, height, cam.z+height*15/35], [cam.x, 0, cam.z])), by=b.depth+.65*size(b), px=vp[0]*b.x+vp[4]*by+vp[8]*b.z+vp[12], py=vp[1]*b.x+vp[5]*by+vp[9]*b.z+vp[13], r=size(b)*(b.species===29?3.15:3.8);
  return Math.abs(px)<=1+r/(cam.zoom*aspect)&&Math.abs(py)<=1+r/cam.zoom;
}
// Background giants use fixed world-space destinations, never the moving player as a target.
const backgroundMotion={
  26: {
    speed: .65, turn: .12, pause: [12, 25]
  },
  28: {
    speed: 7.2, turn: .42, stay: [28, 42]
  },
  27: {
    speed: 12.8, turn: .32, stay: [30, 46]
  },
  29: {
    speed: .36, turn: .075, pause: [18, 38]
  }
};
// Rotas de fundo persistentes: lula de deriva local, Kraken livre e tubarões nômades.
// As dimensões são independentes da câmera e do tamanho em combate.
// Kraken: escala decorativa moderada, ainda com a maior silhueta do oceano.
const backgroundSizes = {26: 15, 28: 15, 27: 18, 29: 20};
// Camadas de água distintas: lula mais próxima, Kraken no estrato mais profundo.
const backgroundDepths={26:-31.5,28:-40,27:-49,29:-60};
function backgroundLayerDepth(b){return backgroundDepths[b.species];}
function orderedBackground(){return abyss.filter(b=>b.active&&backgroundVisible(b)).sort((a,b)=>a.depth-b.depth);}
function renderBackgroundLayers(t){
  gl.uniform1f(loc.uAbyss,1);
  for(const b of orderedBackground()){
    // Limpa somente o Z de cada camada: preserva a silhueta já desenhada atrás.
    // Dentro do próprio animal, o teste de profundidade continua normal.
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(loc.uAbyssLayer,clamp((-b.depth-31.5)/28.5,0,1));
    renderCreature(b,t*(b.species===29?.18:b.species===26?.30:1));
  }
  gl.uniform1f(loc.uAbyssLayer,0);
  gl.uniform1f(loc.uAbyss,0);
  gl.clear(gl.DEPTH_BUFFER_BIT);
}
function backgroundNomad(b){
  return b.species===27 || b.species===28;
}
function backgroundRenderSize(b){
  return backgroundSizes[b.species];
}
function backgroundGoal(b){
  // O Kraken deriva por destinos próprios, inclusive o centro, sem âncora fixa.
  if(b.species===29){
    if(Math.random()<.40)return {x:rand(-35,35),z:rand(-35,35)};
    for(let i=0;i<20;i++){
      const p={x:rand(-W+15,W-15),z:rand(-W+15,W-15)};
      if(dist(b,p)>35)return p;
    }
    return {x:-b.x*.7,z:-b.z*.7};
  }
  if(backgroundNomad(b)){
    for(let i=0;i<24;i++){
      const p={x:rand(-W+15,W-15),z:rand(-W+15,W-15)};
      if(dist(b,p)>100)return p;
    }
    return {x:-b.x*.9,z:-b.z*.9};
  }
  const ax=(b.anchorX??b.zone.x), az=(b.anchorZ??b.zone.z);
  const a=rand(0,TAU), r=rand(4,b.zone.r*.66);
  return {x:clamp(ax+Math.sin(a)*r,-W+4,W-4),z:clamp(az+Math.cos(a)*r,-W+4,W-4)};
}
// A lula inicial já existe no fundo quando a partida começa. Não acompanha o jogador.

