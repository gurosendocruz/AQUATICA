// ── 13 · Habilidades e controles de combate ─────────────────────────────────────────
function useRight(m, alternate=false){
  if(alternate&&m.g.hardShell)return toggleShell(m);
  if(m.species===4||(![0, 5, 12, 18].includes(m.species)&&m.g.hardShell))return toggleShell(m);
  if(hardActive(m)||phasing(m)||m.stun>0)return false;
  if(m.species===5)return electricMutation(m);
  if(m.species===3)return false;
  if(m.species===18)return playerGrip(m);
  if(m.rightCD>0||m.energy<8)return false;
  if(m.species===0){
    m.rightCD=5;
    m.energy-=8;
    let r=size(m)*5.5;
    m.suction=1.1;
    abilityFX.push({
      kind: 'filter', x: m.x, z: m.z, r, t: 0, life: 1.1, id: m.id
    }
);
    for(let f of food)if(edible(m, f)&&dist(m, f)<r){
      f.x=mix(f.x, m.x, .85);
      f.z=mix(f.z, m.z, .85);
    }
    m.feedCD=0;
    if(m===player)say('Sucção alimentar');
    return true;
  }
  if(m.species===12){
    m.rightCD=6;
    m.energy-=8;
    m.guard=2.8;
    m.lightTime=2.8;
    m.inflateHits=new Set();
    m.abilityKind='inflate';
    escapeGrip(m);
    abilityFX.push({
      kind: 'inflate', x: m.x, z: m.z, r: size(m)*2, t: 0, life: .8, id: m.id
    }
);
    if(m===player)say('Inflar · Corpo Leve');
    return true;
  }
  return false;
}
function useAbility(m){
  if([6, 14, 17, 36, 11].includes(m.species)){
    activateDefense(m, m.target?.hp>0?m.target: m.aggressor);
    return true;
  }
  if(m.species===29)return false;
  if([7, 18, 26].includes(m.species)){
    let h=prey(m);
    return !!(h&&m.grabCD<=0&&attachTentacle(m, h.target));
  }
  if([16, 35, 31, 25, 37, 32].includes(m.species))return false;
  if(m.species===15)return releaseInk(m);
  if(STARTERS.includes(m.species)){
    if(m.species===5||m.species===12||m.species===0||m.species===4){
      if(useRight(m))return true;
    }
    return useMovement(m);
  }
  if(hardActive(m))return false;
  if(m.abilityCD>0||m.stun>0||m.energy<9)return false;
  let {
    kind, skill: name
  }
  =profile(m);
  m.abilityKind=kind;
  m.abilityCD=kind==='dash'?2: kind==='claw'?2.5: 5;
  m.abilityTime=kind==='ink'?2.4: kind==='armor'||kind==='inflate'||kind==='hide'?2: 1;
  m.energy-=kind==='dash'?5: 8;
  let r=size(m)*(kind==='electric'?2.8: kind==='sonar'?7: kind==='filter'?3.7: kind==='claw'?2.3: 2.5);
  abilityFX.push({
    kind, x: m.x, z: m.z, r, t: 0, life: kind==='ink'?2.4: 1.0, angle: m.angle, id: m.id
  }
);
  if(kind==='dash'){
    m.dashFactor=1.45;
    m.boost=.65+m.g.jet*.22;
    m.boostCD=2;
  }
  if(kind==='electric'){
    m.shock=1;
    for(let n of mobs)if(n!==m&&n.hp>0&&n.species!==m.species&&dist(m, n)<r+size(n)*.4)hurt(m, n, 12+5*m.g.electric+(m.species===13?7: 0), .9+m.g.electric*.25, false, true);
  }
  if(kind==='armor'||kind==='inflate'){
    m.guard=2;
    m.guardCD=5;
    if(kind==='inflate')for(let n of mobs)if(n!==m&&n.species!==m.species&&n.hp>0&&dist(m, n)<r+size(n)*.4)hurt(m, n, 9+3*m.g.spikes);
  }
  if(kind==='filter'){
    for(let f of food)if(edible(m, f)&&dist(m, f)<r){
      f.x=mix(f.x, m.x, .80);
      f.z=mix(f.z, m.z, .80);
    }
    m.feedCD=0;
  }
  if(kind==='ink'&&m.species===15)releaseInk(m);
  if(kind==='hide'||kind==='ink'){
    m.hidden=2.5;
    m.camoSignalUntil=sim+1.5;
    m.boost=kind==='ink'?.65: 0;
    for(let n of mobs)if(n.target===m&&n!==m){
      n.target=null;
      n.intent='wander';
      n.ai=1.5;
      if(kind==='ink'&&![15, 26].includes(m.species)&&dist(n, m)<r)n.stun=.8;
    }
  }
  if(kind==='sonar'){
    m.signal=8;
    for(let n of mobs)if(n!==m&&n.hp>0&&n.species===m.species&&dist(n, m)<r*1.7){
      n.target=m;
      n.intent='school';
      n.ai=3;
    }
  }
  if(kind==='claw'){
    let hit=prey(m);
    if(hit)hurt(m, hit.target, 20+5*m.g.muscle, .25);
    m.bite=.8;
  }
  if(m===player)say(name);
  return true;
}
function applySpikeVenom(source, target){
  let lv=source.g.venomGene||0;
  if(!lv||!source.g.spikes||target.hp<=0)return false;
  target.spikePoisonTime=3;
  target.spikePoisonDamage=Math.max(target.spikePoisonDamage||0, (1.6+.65*Math.min(lv, 8))*venomGenerationScale(source)*squidNpcDefense(source,target));
  target.spikePoisonTick=target.spikePoisonTick>0?Math.min(target.spikePoisonTick, 1): 1;
  target.spikePoisonSource=source;
  if(target===player)say('Espinhos venenosos · envenenado!');
  return true;
}
function updateSpikeVenom(n, dt){
  if(!(n.spikePoisonTime>0))return;
  let step=Math.min(dt, n.spikePoisonTime);
  n.spikePoisonTime=Math.max(0, n.spikePoisonTime-step);
  n.spikePoisonTick-=step;
  if(n.spikePoisonTick<=1e-6){
    n.spikePoisonTick+=1;
    let d=Math.min(n.hp, n.spikePoisonDamage);
    n.hp-=d;
    if(n.hp<=0&&n.spikePoisonSource?.hp>0)n.killerId=n.spikePoisonSource.id;
    if(dist(n, player)<20)burst(n.x, n.z, [.32, .66, .17], 3);
    if(n===player||dist(n, player)<12)damageText.push({
      x: n.x, z: n.z, n: Math.round(d), life: .85
    }
);
  }
  if(n.spikePoisonTime<=0){
    n.spikePoisonDamage=0;
    n.spikePoisonTick=0;
    n.spikePoisonSource=null;
  }
}
function spikeDamage(owner, victim, point=null, hits=null){
  if(!owner.g.spikes||owner.hp<=0||victim.hp<=0||owner.species===victim.species)return 0;
  let contact=(hits||slotsFor(owner.g,'spikes').map(slot=>partHit(owner,'spikes',slot))).find(p=>{
    return point?dist(p, point)<=p.r+point.r: bodyOverlap(p, victim);
  }
);
  if(contact===undefined)return 0;
  let key=owner.id+':'+victim.id;
  if((spikeContacts.get(key)||0)>sim)return 0;
  spikeContacts.set(key, sim+.8);
  let base=7+2*owner.g.spikes;
  if(owner.species===12&&owner.guard>0)base+=19*(nativeDamageScale(owner)-1);
  return base*clamp(size(owner)/Math.max(.45, size(victim)), .4, 2)/(1+victim.g.shell*.4);
}
function contactSpikes(){
  for(let a of mobs){
    if(a.hp<=0||phasing(a)||hardActive(a)||(!a.g.spikes&&!a.g.beak))continue;
    let spikeHits=null;
    for(let b of mobs){
      if(a===b||b.hp<=0||a.species===b.species||dist(a, b)>size(a)*2+size(b)*2)continue;
      if(a.species===12&&a.guard>0&&dist(a,b)<=contactRange(a,b)+.12)pufferRepel(a,b);
      // Reutiliza as hitboxes do mesmo corpo para todos os contatos do quadro.
      if(!spikeHits)spikeHits=slotsFor(a.g,'spikes').map(slot=>partHit(a,'spikes',slot));
      let d=spikeDamage(a,b,null,spikeHits);
      if(d){
        let dealt=hurt(a, b, d);
        if(dealt>0)applySpikeVenom(a, b);
        if(a.species===12&&a.guard>0)pufferRepel(a,b);
      }
      for(let mo of slotsFor(a.g, 'beak')){
        let p=partHit(a, 'beak', mo), key='beak:'+a.id+':'+b.id;
        if((spikeContacts.get(key)||0)>sim||!bodyOverlap(p, b))continue;
        let forward=p.dirX*(b.x-a.x)+p.dirZ*(b.z-a.z);
        if(forward<=0)continue;
        spikeContacts.set(key, sim+.65);
        hurt(a, b, (8+3*a.g.beak)*clamp(size(a)/size(b), .4, 2));
        break;
      }
    }
  }
  for(let [k, t] of spikeContacts)if(t<=sim)spikeContacts.delete(k);
}
function attack(m, manual=false){
  if(!carn(m)){
    if(manual)say('Herbívoros usam bicos, espinhos ou habilidades para se defender.');
    return false;
  }
  if(phasing(m)||m.bite>0||(m.guard>0&&m.species!==12)||m.stun>0||hardActive(m)||m.energy<5)return false;
  let hit=prey(m);
  if(!hit&&!manual)return false;
  if(m===player&&hit)rallyAttack(m, hit.target);
  m.bite=.72;
  m.biteAnim=.36;
  m.bitePending=true;
  m.biteManual=manual;
  return true;
}
function finishBite(m){
  m.bitePending=false;
  if(m.hp<=0||m.stun>0||hardActive(m)||phasing(m)||m.energy<5)return;
  let hit=prey(m);
  if(!hit&&m.heldBy?.species===29){
    m.energy=Math.max(0, m.energy-5);
    krakenPressure(m.heldBy,m,krakenEscapeThreshold(m.heldBy)*.28);
    return;
  }
  if(!hit)return;
  let target=hit.target;
  m.energy=Math.max(0, m.energy-5);
  if(target.species===32&&!(target.dodgeCD>0)){
    target.dodgeCD=5;
    let side=Math.random()<.5?-1: 1;
    target.knockX=Math.cos(m.angle)*side*7;
    target.knockZ=-Math.sin(m.angle)*side*7;
    fxSkill(target, 'dash', size(target)*2, .5);
    return;
  }
  if(hardActive(target)&&!m.g.teeth){
    hurt(m, target, 0);
    if(m===player){
      say('Carapaça fechada: evolua dentes para perfurar com eficiência.');
    }
    else{
      if(m.shellTry?.id!==target.id||sim-m.shellTry.last>3)m.shellTry={
        id: target.id, start: sim, last: sim
      };
      m.shellTry.last=sim;
      if(sim-m.shellTry.start>=3){
        if(!m.abyssEncounter)abandonCostlyHunt(m,target);
        else{m.shellAvoid={id:target.id,until:sim+12};m.target=null;m.ai=0;}
        m.shellTry=null;
      }
    }
    burst(hit.point.x, hit.point.z, [.48, .55, .54], 4);
    return;
  }
  m.shellTry=null;
  let ratio=size(m)/Math.max(.45, size(target)), damage=(12+8*m.g.teeth)*(profile(m).biteFactor??1)*clamp(Math.pow(ratio, 1.38), .18, 4.2);
  if(m!==player&&[18, 19, 20].includes(m.species))damage*=1.10;
  if(m.species===10){
    damage=Math.min(damage*.72, 42, maxHP(target)*.46);
    if(target.species===20)damage*=.80;
  }
  if(m.species===20&&target.species===10)damage*=1.20;
  if(m.species===26&&[10, 20].includes(target.species))damage=Math.min(damage, m.abyssEncounter?45:28);
  if([10, 20].includes(m.species)&&target.species===26&&m.squidHunt===target)damage*=target.abyssEncounter?1.12:1.28;
  let d=hurt(m, target, damage, 0, m.g.teeth>0);
  let bleeding=false;
  if(d){
    burst(target.x, target.z, [.55, .045, .06], 6);
    m.sonarPrey=target;
    m.sonarPreyUntil=sim+7;
    bleeding=applyBleed(m, target, d);
  }
  if(m===player&&d)say(target.hp<=0?'Presa abatida · recolha a carne': 'Mordida · −'+Math.round(d)+' vida'+(bleeding?' · SANGRAMENTO': ''));
  else if(target===player&&bleeding)say('Você está sangrando!');
}
function needsMeat(m){
  return m===player&&carn(m)&&!omn(m)&&(m.gen||1)>=3;
}
function nourish(m, gain, energy){
  let was=ready(m);
  m.energy=Math.min(100, m.energy+energy);
  m.nut=Math.min(need(m), m.nut+gain);
  m.age+=gain*3;
  if(m===player&&!was&&ready(m))say('Maturidade atingida! Procure um parceiro.');
}
// Short, quiet underwater feedback; uses the existing mute/volume bus.
let feedbackAt=-Infinity;
function feedingFeedback(f,meat){
  abilityFX.push({kind:'feedSoft',x:f.x,z:f.z,r:Math.max(.13,size(player)*.43),t:0,life:.32,fixed:true,meat});
}
function playerFeedback(kind){
  if(!amb||!ambOn||paused||mode!=='play'||amb.ctx.state!=='running')return;
  const ac=amb.ctx, now=ac.currentTime;
  if(now-feedbackAt<.075)return;
  feedbackAt=now;
  try{
    const tone=ac.createOscillator(),gain=ac.createGain();
    const [start,end,length,volume]=kind==='dash'?[130,54,.19,.032]:kind==='hit'?[115,46,.13,.042]:[210,125,.095,.018];
    tone.type=kind==='hit'?'triangle':'sine';
    tone.frequency.setValueAtTime(start,now);
    tone.frequency.exponentialRampToValueAtTime(end,now+length);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+length);
    tone.connect(gain);gain.connect(amb.gameBus);tone.start(now);tone.stop(now+length+.01);
    tone.onended=()=>{tone.disconnect();gain.disconnect();};
  }catch(e){/* Feedback must never interrupt simulation. */}
}

