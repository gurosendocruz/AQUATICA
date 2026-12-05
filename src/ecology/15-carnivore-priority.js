// ── 15 · Prioridade alimentar dos carnívoros ─────────────────────────────────────────
// 1.2.7 — fatigue and food recovery. No changes to damage, diet or energy values.
const huntRecoveryRules=Object.freeze({shellEnergy:35,critical:18,recovered:40,window:6,progress:.12});
// 1.2.8: a presa só é evitada enquanto a energia está em recuperação, nunca por cronômetro.
function huntAvoided(m,n){return !!n&&m.recoveryPrey===n&&m.energy<huntRecoveryRules.recovered&&!directlyThreatened(m,n);}
function abandonCostlyHunt(m,t){
  if(m===player||m.abyssEncounter||!t)return;
  if(m.energy<huntRecoveryRules.recovered){m.recoveryPrey=t;m.huntRecovering=true;}
  if(m.herbHuntAvoid===t){m.herbHuntAvoid=null;m.herbHuntRetry=0;}
  clearHerbHunt(m);clearPack(m);
  if(m.rival===t){m.rival=null;if(t.rival===m)t.rival=null;}
  if(m.predatorContact===t){m.predatorContact=null;m.predatorDuel=false;}
  if(m.angerTarget===t)endAnger(m);
  if(m.gripTarget===t)releaseGrip(m);
  if(m.ecoPrey===t)m.ecoPrey=null;
  if(m.bloodFaroTarget===t){m.bloodFaroTarget=null;m.bloodFaroTime=0;}
  if(m.mealRival===t)m.mealRival=null;
  m.target=null;m.intent='wander';m.bitePending=false;m.ai=0;m.ecoScanAt=0;m.herbHuntScanAt=0;
  m.huntProgress=null;
  if(m.energy<huntRecoveryRules.recovered)m.huntRecovering=true;
}
function monitorCostlyHunt(m){
  if(!carn(m)||m===player||m.abyssEncounter)return;
  if(m.familyUntil>sim&&m.familyThreat?.hp>0){m.huntProgress=null;return;}
  const t=m.gripTarget?.hp>0?m.gripTarget:m.herbHuntTarget?.hp>0?m.herbHuntTarget:m.packTarget?.hp>0?m.packTarget:combatIntent(m)?m.target:null;
  if(!t?.hp||t.hp<=0){m.huntProgress=null;return;}
  if(huntAvoided(m,t)){m.bitePending=false;clearHerbHunt(m);clearPack(m);if(m.target===t){m.target=null;m.intent='wander';m.ai=0;}m.huntProgress=null;return;}
  if(m.energy<5){abandonCostlyHunt(m,t);return;}
  if(!t.g?.hardShell){m.huntProgress=null;return;}
  let p=m.huntProgress;
  if(!p||p.target!==t)p=m.huntProgress={target:t,start:sim,hp:t.hp,energy:m.energy};
  const weak=t.hp<=maxHP(t)*.12;
  if(m.energy<=huntRecoveryRules.shellEnergy&&hardActive(t)&&(!m.g.teeth||!weak&&m.energy<=22)){
    abandonCostlyHunt(m,t);return;
  }
  if(sim-p.start>=huntRecoveryRules.window){
    const progress=(p.hp-t.hp)/maxHP(t);
    if(!weak&&progress<huntRecoveryRules.progress&&(hardActive(t)||m.energy<=huntRecoveryRules.shellEnergy||p.energy-m.energy>=10)){
      abandonCostlyHunt(m,t);return;
    }
    m.huntProgress={target:t,start:sim,hp:t.hp,energy:m.energy};
  }
}
function clearHuntRecovery(m){
  if(m.recoveryPrey&&m.herbHuntAvoid===m.recoveryPrey){m.herbHuntAvoid=null;m.herbHuntRetry=0;}
  m.huntRecovering=false;m.recoveryPrey=null;
}
function hungerRecoveryAI(m,dt){
  if(!carn(m)||m===player||m.abyssEncounter)return false;
  if(m.energy<=huntRecoveryRules.critical)m.huntRecovering=true;
  if(m.energy>=huntRecoveryRules.recovered){
    clearHuntRecovery(m);
  }
  if(!m.huntRecovering)return false;
  // Actual attack, family defense and forced motion still outrank food.
  if(m.heldBy||m.gripTarget||hardActive(m)||m.rivalRetreatUntil>sim||m.familyUntil>sim&&m.familyThreat?.hp>0||mobs.some(n=>n!==m&&n.hp>0&&directlyThreatened(m,n)&&dist(m,n)<contactRange(m,n)+4))return false;
  let meal=mealTarget(m), best=null, bd=36+size(m)*2;
  if(meal){
    const competitor=mealCompetitor(m,meal);
    if(!competitor)best=meal;
    else if(hungryMealAI(m,dt))return true;
  }
  if(!best)for(const f of food){
    if(!edible(m,f))continue;
    const d=dist(m,f);
    if(d<bd){best=f;bd=d;}
  }
  if(!best&&m.energy>=10)return false; // viable alternative prey may be hunted
  clearHerbHunt(m);clearPack(m);
  if(m.angerTarget)endAnger(m);
  if(m.rival?.rival===m)m.rival.rival=null;
  m.rival=null;m.predatorContact=null;m.predatorDuel=false;m.mealRival=null;
  m.bitePending=false;m.mateHold=0;m.mateContact=null;m.target=best;m.intent='food';m.ai=0;
  if(best)steer(m,best.x-m.x,best.z-m.z,dt,dist(m,best)<size(m)*.7?0:1);
  else roam(m,dt,.9);
  return true;
}
function activeCarnivoreHunt(m){
  const t=m.herbHuntTarget?.hp>0?m.herbHuntTarget:packValid(m)?m.packTarget:['hunt','pack','counter'].includes(m.intent)?m.target:null;
  return !!(t?.hp>0&&t!==m.mealRival&&m.energy>herbivorePredation.commitmentEnergy&&canHunt(m,t)&&dist(m,t)<(m.abyssEncounter?Math.max(110,size(m)*8):34+size(m)*2));
}
function hungryCarnivore(m){
  if(!carn(m)||omn(m)||m===player||m.abyssEncounter)return false;
  if(m.energy<carnivoreMealRules.hungry)m.mealHungry=true;
  if(m.energy>=carnivoreMealRules.satisfied)m.mealHungry=false;
  return !!m.mealHungry;
}
function mealTarget(m){
  if(m!==player&&carn(m)&&!omn(m)&&!m.abyssEncounter&&(!hungryCarnivore(m)||activeCarnivoreHunt(m)&&m.energy>=carnivoreMealRules.critical))return null;
  if(!carn(m)||m.energy>=86&&m.nut>=need(m)*.65||m.stun>0||m.blind>0||m.heldBy||m.gripTarget||m.repelTime>0||m.chargeTime>0||m.chargeWind>0)return null;
  let danger=m.aggressor;
  if(m.alert>0&&danger?.hp>0&&dist(m, danger)<5+size(danger)&&size(danger)>size(m)*.85)return null;
  let best=null, bd=20+size(m)*2+(m.energy<45?15: 0);
  for(let f of carcasses){
    if(!edibleCorpse(m, f))continue;
    let d=dist(m, f)*(m.mealKill&&f.sourceId===m.mealKill.id? .45: 1);
    if(d<bd){
      bd=d;
      best=f;
    }
  }
  return best;
}
function mealCompetitor(m,f){
  let best=null, bd=Infinity;
  for(const n of mobs){
    if(n===m||n.hp<=0||n.decorative||n.species===m.species||!edibleCorpse(n,f)||phasing(n)||!visibleTo(m,n))continue;
    const gap=dist(n,f)-size(n)*.95-f.r;
    if(gap>carnivoreMealRules.contestGap||dist(m,n)>Math.min(14,7+size(m)*2+size(n)))continue;
    const recent=n.lastMeatFeed;
    const eating=recent?.until>sim&&(recent.sourceId===f.sourceId||dist(recent,f)<3)&&dist(n,recent)<size(n)+2;
    const approaching=n.target===f||n.intent==='food'&&carcasses.includes(n.target)&&dist(n.target,f)<3;
    const touching=gap<=.15&&!activeCarnivoreHunt(n);
    if(!eating&&!approaching&&!touching)continue;
    if(!canHunt(m,n,true)||hardActive(n)&&!m.g.teeth||size(n)>size(m)*(1.05+individualAggression(m)*.30)||m.hp<=maxHP(m)*.30||m.energy<5)continue;
    if(gap<bd){best=n;bd=gap;}
  }
  return best;
}
function hungryMealAI(m,dt){
  if(!hungryCarnivore(m)){
    if(m.mealRival&&m.target===m.mealRival){m.target=null;m.intent='wander';m.bitePending=false;m.ai=0;}
    m.mealRival=null;
    return false;
  }
  // Preserve active hunts, family defence, retreats and urgent survival.
  if(m.stun>0||m.blind>0||m.heldBy||m.gripTarget||m.repelTime>0||m.chargeTime>0||m.chargeWind>0||hardActive(m)||m.rivalRetreatUntil>sim||m.familyUntil>sim&&m.familyThreat?.hp>0||m.rival?.hp>0||herbHuntDanger(m)||m.intent==='mate'&&m.mateHold>0)return false;
  if(activeCarnivoreHunt(m)&&m.energy>=carnivoreMealRules.critical)return false;
  const meal=mealTarget(m);
  if(!meal){
    if(m.mealRival&&m.target===m.mealRival){m.target=null;m.intent='wander';m.bitePending=false;m.ai=0;}
    m.mealRival=null;
    // Allow a freshly killed prey to turn into edible fragments before choosing another hunt.
    if(m.mealKill?.until>sim+10.8&&dist(m,m.mealKill)<size(m)+8){
      clearHerbHunt(m);clearPack(m);m.target=null;m.intent='food';m.bitePending=false;
      const q=m.mealKill;steer(m,q.x-m.x,q.z-m.z,dt,dist(m,q)<size(m)?0:.65);return true;
    }
    return false;
  }
  const rival=mealCompetitor(m,meal);
  clearHerbHunt(m);clearPack(m);
  m.mateHold=0;m.mateContact=null;
  if(rival){
    if(m.target!==rival)m.bitePending=false;
    m.mealRival=rival;
    // Do not convert a short food dispute into a permanent herbivore hunt.
    return pursueTactical(m,rival,dt,false,1,true);
  }
  m.mealRival=null;m.target=meal;m.intent='food';m.bitePending=false;
  steer(m,meal.x-m.x,meal.z-m.z,dt,dist(m,meal)<size(m)*.75?0:1);
  return true;
}
function rivalPair(a, b){
  return !!a&&!!b&&a!==b&&a.species!==b.species&&carn(a)&&carn(b)&&individualAggression(a)>=.55&&individualAggression(b)>=.55&&!a.abyssEncounter&&!b.abyssEncounter;
}
function rivalCombat(m, dt){
  if(m.stun>0||m.blind>0||m.heldBy||m.gripTarget||m.repelTime>0)return false;
  let v=m.rival;
  if(m.rivalRetreatUntil>sim&&m.rivalRetreatFrom?.hp>0){
    v=m.rivalRetreatFrom;
    steer(m, m.x-v.x, m.z-v.z, dt, 1.42);
    return true;
  }
  if(!v||v.hp<=0||huntAvoided(m,v)||dist(m, v)>26+size(v)||!visibleTo(m, v)||!rivalPair(m, v)){
    m.rival=null;
    return false;
  }
  if(m.hp<=maxHP(m)*.25){
    m.rivalRetreatUntil=sim+14;
    m.rivalRetreatFrom=v;
    m.rival=null;
    if(v.rival===m)v.rival=null;
    steer(m, m.x-v.x, m.z-v.z, dt, 1.42);
    return true;
  }
  if(v!==player&&(v.rivalRetreatUntil>sim&&v.rivalRetreatFrom===m||v.hp<=maxHP(v)*.25)){
    m.rival=null;
    m.target=null;
    m.ai=0;
    return false;
  }
  m.target=v;
  m.intent='counter';
  let dx=v.x-m.x, dz=v.z-m.z, d=Math.hypot(dx, dz)||.001, slot=slotsFor(m.g, 'teeth')[0]||defaultMount.teeth, p=anatomicalAttachment(m,'teeth',slot), aim=Math.atan2(dx, dz)-Math.atan2(p.x, p.z), contact=radiusAlong(m, dx/d, dz/d)+radiusAlong(v, -dx/d, -dz/d)+.18;
  if(d<=contact){
    turnToward(m, aim, dt);
    steer(m, 0, 0, dt);
  }
  else steer(m, dx, dz, dt, 1.1, aim);
  if(prey(m)?.target===v)attack(m);
  return true;
}
function roam(m, dt, pace=1){
  let giant=!!m.abyssEncounter, reach=giant?Math.max(75, size(m)*6): rand(25, 55);
  if(!m.roamGoal||sim>=m.roamUntil||dist(m, m.roamGoal)<Math.max(3, size(m)*.65)){
    let goal=null;
    for(let j=0; j<18; j++){
      let a=giant?rand(0, TAU): m.angle+rand(-1.2, 1.2), r=giant?rand(reach, reach*1.7): reach, x=clamp(m.x+Math.sin(a)*r, -W+8, W-8), z=clamp(m.z+Math.cos(a)*r, -W+8, W-8);
      if(Math.hypot(x-m.x, z-m.z)>reach*.48){
        goal={
          x, z
        };
        break;
      }
    }
    m.roamGoal=goal||{
      x: rand(-W+10, W-10), z: rand(-W+10, W-10)
    };
    m.roamUntil=sim+(giant?rand(35, 75): rand(10, 23));
  }
  steer(m, m.roamGoal.x-m.x, m.roamGoal.z-m.z, dt, pace);
}
function giantBirthPosition(child, a, b){
  let r=Math.max(size(child)*2.3, size(a)*1.8, size(b)*1.8), best=null, score=-Infinity, safeChild={
    ...child, renderSize: size(child)*1.22
  };
  for(let i=0; i<72; i++){
    let q=i*2.39996, d=r*(1+2*i/71), x=(a.x+b.x)/2+Math.sin(q)*d, z=(a.z+b.z)/2+Math.cos(q)*d;
    if(Math.abs(x)>W-3||Math.abs(z)>W-3||!giantPlayerClear(safeChild, x, z))continue;
    let gap=Infinity;
    for(let n of mobs)if(n!==child&&n.hp>0)gap=Math.min(gap, Math.hypot(x-n.x, z-n.z)-size(n)*2-size(safeChild)*2);
    if(gap>score&&gap>2){
      best={
        x, z
      };
      score=gap;
    }
  }
  return best;
}
function giantAI(m, dt){
  if(!m.abyssEncounter)return false;
  if(m.stun>0||m.heldBy){
    steer(m, 0, 0, dt);
    return true;
  }
  if(m.gripTarget?.hp>0){
    steer(m, 0, 0, dt);
    return true;
  }
  if(m.repelTime>0||m.blind>0)return false;
  const attacker=m.lastColossalAttacker;
  const retaliate=m.species===26&&attacker?.hp>0&&m.lastColossalHit&&sim-m.lastColossalHit.time<8&&dist(m,attacker)<size(m)*5.2+size(attacker)&&canHunt(m,attacker);
  if(retaliate){
    m.emergeGoal=null;
    m.giantPrey=attacker;
    m.giantScan=sim+.65;
    if(activeAnger(m)&&m.angerTarget!==attacker)endAnger(m);
  }
  if(m.emergeGoal){
    let goal=m.emergeGoal;
    if(sim<m.emergeUntil&&dist(m, goal)>Math.max(7, size(m)*1.1)&&dist(m, player)>size(m)*2+size(player)){
      m.intent='wander';
      steer(m, goal.x-m.x, goal.z-m.z, dt, 1.04);
      return true;
    }
    m.emergeGoal=null;
  }
  if(!retaliate&&m.energy<25&&m.chargeTime<=0&&m.chargeWind<=0){
    let meal=mealTarget(m);
    if(meal){
      m.target=meal;
      m.intent='food';
      steer(m, meal.x-m.x, meal.z-m.z, dt, .95);
      return true;
    }
  }
  let t=m.giantPrey;
  if(!t||t.hp<=0||!canHunt(m, t)||dist(m, t)>Math.max(110, size(m)*8)||sim>=(m.giantScan||0)){
    m.giantScan=sim+.65;
    t=null;
    let best=Math.max(75, size(m)*6);
    for(let n of mobs){
      if(n===m||n.species===m.species||n.hp<=0||!canHunt(m, n))continue;
      let d=dist(m, n)*(n===player?.72: 1);
      if(d<best){
        t=n;
        best=d;
      }
    }
    m.giantPrey=t;
  }
  if(!t&&['hunt', 'counter'].includes(m.intent))m.target=null;
  if(t){
    m.target=t;
    m.intent='hunt';
    m.mateHold=0;
    m.mateContact=null;
    if(specialAI(m, dt))return true;
    let dx=t.x-m.x, dz=t.z-m.z, d=Math.hypot(dx, dz)||.001, contact=radiusAlong(m, dx/d, dz/d)+radiusAlong(t, -dx/d, -dz/d)+.3;
    turnToward(m, Math.atan2(dx, dz), dt);
    steer(m, dx, dz, dt, d<contact?.28: 1.18);
    if(prey(m))attack(m);
    return true;
  }
  if(specialAI(m, dt))return true;
  if(m.energy<45){
    let meal=mealTarget(m);
    if(meal){
      m.target=meal;
      m.intent='food';
      steer(m, meal.x-m.x, meal.z-m.z, dt, .85);
      return true;
    }
  }
  if(ready(m)&&breedingSpace(m)&&(m.mateRetryUntil||0)<=sim){
    let partner=nearMate(m, Math.max(48, size(m)*4));
    if(partner){
      m.target=partner;
      m.intent='mate';
      return false;
    }
  }
  m.target=null;
  m.intent='wander';
  roam(m, dt, m.species===27?1.12: .90);
  return true;
}
// Ecological tactics: small cooperative hunts, solitary ambushes and competition at food patches.
const socialHunters=new Set([3, 11, 15, 23]);
const solitaryHunters=new Set([10, 18, 19, 20]);
function combatIntent(n){
  return ['hunt', 'counter', 'pack', 'territorial', 'anger'].includes(n.intent);
}
function contactRange(a, b){
  let dx=b.x-a.x, dz=b.z-a.z, d=Math.hypot(dx, dz)||.001;
  return radiusAlong(a, dx/d, dz/d)+radiusAlong(b, -dx/d, -dz/d);
}
function capableHunter(m, n, group=false){
  if(!n||n===m||n.hp<=0||n.species===m.species||!canHunt(m, n)||n.decorative||phasing(n))return false;
  if(m.species===20&&!carn(n)&&m.energy>=herbivorePredation.hammerEnergy&&m.herbHuntTarget!==n)return false;
  if(m.species===3&&size(n)>size(m)*1.15)return false;
  let ratio=size(n)/Math.max(.4, size(m));
  if(ratio>(group?1.42: .88+individualAggression(m)*.55))return false;
  if(hardActive(n)&&!m.g.teeth)return false;
  if(n.g.spikes>=4&&m.energy>45&&ratio>.8)return false;
  return true;
}
// Pressão predatória: herbívoros são presas naturais, inclusive o jogador.
const herbivorePredation = Object.freeze({
  score: .76, extraRange: 5, extraPursuitRange: 6,
  maxEnergy: 94, minAggression: .20, pace: 1.09,
  hammerEnergy: 76,
  commitmentEnergy: 12, commitmentHP: .30,
  searchEnergy: 18, abandonDelay: 4, pursuitRange: 34
});
// Persistência da caça: não trocar uma presa herbívora por uma alternativa mais próxima.
function herbHuntValid(m, t, acquiring=false){
  if(!t||t.hp<=0||t===m||carn(t)||t.species===m.species||!carn(m)||m.species===16||m.abyssEncounter)return false;
  if(m.energy<=(acquiring?herbivorePredation.searchEnergy:herbivorePredation.commitmentEnergy)||m.hp<=maxHP(m)*herbivorePredation.commitmentHP)return false;
  if(m.species===20&&m.energy>=herbivorePredation.hammerEnergy&&acquiring)return false;
  if(!canHunt(m,t)||hardActive(t)&&!m.g.teeth)return false;
  let ratio=size(t)/Math.max(.4,size(m));
  if(ratio>.88+individualAggression(m)*.55||m.species===3&&ratio>1.15)return false;
  if(acquiring&&t.g.spikes>=4&&m.energy>45&&ratio>.8)return false;
  let range=acquiring?18+size(m)*2+individualAggression(m)*7+herbivorePredation.extraRange:herbivorePredation.pursuitRange+size(m)*2;
  return dist(m,t)<=range;
}
function clearHerbHunt(m, cooldown=false){
  let t=m.herbHuntTarget;
  m.herbHuntTarget=null;
  if(cooldown&&t){m.herbHuntAvoid=t;m.herbHuntRetry=sim+herbivorePredation.abandonDelay;}
  if(t&&m.packTarget===t)clearPack(m);
  if(t&&m.target===t){m.target=null;m.intent='wander';m.bitePending=false;m.ai=0;}
}
function herbHuntDanger(m){
  if(m.rivalRetreatUntil>sim&&m.rivalRetreatFrom?.hp>0)return true;
  return mobs.some(n=>{
    if(n===m||n.hp<=0||!carn(n)||n.species===m.species||!visibleTo(m,n)||phasing(n))return false;
    let gap=dist(m,n)-contactRange(m,n);
    let attacking=n.target===m&&combatIntent(n)||n.giantPrey===m||m.aggressor===n&&m.alert>0;
    return gap<7&&(attacking||size(n)>size(m)*1.35);
  });
}
function committedHerbHunt(m,dt){
  if(!carn(m)||m.species===16||m.abyssEncounter)return false;
  if(omn(m)&&!opportunisticHunt(m)){clearHerbHunt(m);return false;}
  let t=m.herbHuntTarget;
  if(t&&!herbHuntValid(m,t)){clearHerbHunt(m,true);t=null;}
  if(herbHuntDanger(m)){clearHerbHunt(m,true);return false;}
  if(!t){
    // Não interromper uma luta real, alimentação em contato ou um acasalamento em curso.
    if(m.rival?.hp>0||m.predatorContact?.hp>0&&m.predatorContactUntil>sim&&m.predatorDuel||m.familyUntil>sim&&m.familyThreat?.hp>0||m.intent==='mate'&&m.target?.hp>0&&dist(m,m.target)<contactRange(m,m.target)+1)return false;
    let meal=mealTarget(m);
    if(meal&&(m.energy<25||dist(m,meal)<size(m)+.5))return false;
    let eligible=n=>herbHuntValid(m,n,true)&&!(m.herbHuntAvoid===n&&m.herbHuntRetry>sim)&&m.energy<herbivorePredation.maxEnergy&&(individualAggression(m)>=herbivorePredation.minAggression||m.energy<65);
    // Preservar a presa já escolhida. O martelo mantém sua preferência por carnívoros.
    if(m.intent==='hunt'&&eligible(m.target))t=m.target;
    else{
      if(m.species===20&&mobs.some(n=>n!==m&&carn(n)&&capableHunter(m,n,false)&&dist(m,n)<hammerRange(m)))return false;
      if((m.herbHuntScanAt||0)>sim)return false;
      m.herbHuntScanAt=sim+rand(.65,1.0);
      let best=Infinity;
      for(let n of mobs)if(eligible(n)){
        let score=huntScore(m,n);
        if(score<best){best=score;t=n;}
      }
    }
    if(!t)return false;
    m.herbHuntTarget=t;
  }
  // Uma presa viva e alcançável tem prioridade sobre novos alimentos, parceiros e presas.
  if(packValid(m)&&m.packTarget===t)return pursueTactical(m,t,dt,true);
  if(m.packTarget&&m.packTarget!==t)clearPack(m);
  if(socialHunters.has(m.species)&&(m.packRecruitAt||0)<=sim){
    m.packRecruitAt=sim+4;
    if(recruitPack(m,t))return pursueTactical(m,t,dt,true);
  }
  return pursueTactical(m,t,dt,false);
}
function huntScore(m, n){
  let d=dist(m, n), ratio=size(n)/Math.max(.4, size(m));
  return d*(m.species===20&&carn(n)?.52: 1)*(n.bloodScent>0&&m.species===10?.68: 1)*(n.hp<maxHP(n)*.45?.74: 1)*(ratio<.30?1.16: 1)*(carn(n)?1:herbivorePredation.score);
}
function scanEcology(m){
  if((m.ecoScanAt||0)>sim)return;
  m.ecoScanAt=sim+rand(.48, .82);
  let danger=null, score=Infinity, preyTarget=null, ps=Infinity;
  let pred=carn(m), social=socialHunters.has(m.species), canSearch=pred&&opportunisticHunt(m)&&m.species!==16&&m.hp>maxHP(m)*.32&&m.energy>13;
  for(let n of mobs){
    if(n===m||n.hp<=0||n.species===m.species||n.decorative||!visibleTo(m, n)||phasing(n))continue;
    let d=dist(m, n);
    if((carn(n)||activeAnger(n,m))&&canHunt(n, m)){
      let focused=n.target===m&&combatIntent(n)||n.giantPrey===m||n.rival===m;
      let plausible=n.species!==16&&size(n)>=size(m)*.76&&(individualAggression(n)>=(!pred?herbivorePredation.minAggression:.32)||n.energy<(!pred?65:45));
      let range=(focused?13: 8)+Math.min(12, size(n)*1.5);
      if(d<range&&(focused||plausible)&&(!pred||size(n)>size(m)*1.30||m.hp<maxHP(m)*.37||n.abyssEncounter)){
        let v=d-(focused?4: 0);
        if(v<score){
          score=v;
          danger=n;
        }
      }
    }
    if(canSearch&&d<18+size(m)*2+individualAggression(m)*7+(carn(n)?0:herbivorePredation.extraRange)&&capableHunter(m, n, social)){
      let v=huntScore(m, n);
      if(v<ps){
        ps=v;
        preyTarget=n;
      }
    }
  }
  m.ecoThreat=danger;
  m.ecoPrey=preyTarget;
  m.schoolPeer=social?bestBy(mobs,n=>n!==m&&n!==player&&n.species===m.species&&n.hp>0&&dist(n, m)<25&&n.id<m.id&&!hostilePair(m, n),n=>dist(m,n)): null;
}
function tacticalSkill(m, t, defensive=false){
  if(m===player||!t||t.hp<=0||m.stun>0||m.blind>0||m.repelTime>0||m.energy<10||phasing(m)||!visibleTo(m, t))return;
  let d=dist(m, t), reach=contactRange(m, t), sp=m.species, near=d<reach+1.5*size(m)+.6;
  if(defensive){
    if(sp===35)releaseFleeToxin(m,t);
    if(m.g.repelGene&&near)useRepulsion(m);
    if([6, 14, 17, 36, 11].includes(sp)&&d<reach+4)activateDefense(m, t);
    if(sp===15&&near&&m.inkCD<=0&&releaseInk(m)){
      m.wander=Math.atan2(m.x-t.x, m.z-t.z);
      m.inkEscape=sim+1.6;
    }
    if(m.g.hardShell&&near&&!hardActive(m))npcShellDefense(m);
    if(sp===12&&near){
      useRight(m);
      useMovement(m);
    }
    if(sp===5&&near){
      electricMutation(m);
      if(m.hp<maxHP(m)*.75||size(t)>size(m)*1.15)useMovement(m);
    }
    if([0, 3, 4].includes(sp)&&d<reach+3&&!hardActive(m))useMovement(m);
  }
  if(hardActive(m))return;
  if(m.g.shockGene&&near&&t.species!==20&&m.shockCD<=0)electricMutation(m);
  if(m.heldBy){
    if(m.heldBy.hp>0&&m.g.hardShell)npcShellDefense(m);
    else if([0, 3, 4, 5].includes(sp))useMovement(m);
    return;
  }
  if(!defensive){
    if([7, 18].includes(sp)&&near&&m.grabCD<=0&&m.hp>maxHP(m)*.25&&attachTentacle(m, t))fxSkill(m, 'claw', size(m)*2, .7);
    if(sp===11&&near)activateDefense(m, t);
    if(sp===23)startRibbonTongue(m,t);
    if(sp===12&&near)useRight(m);
    if([3, 10, 19, 20].includes(sp)&&d>reach+.6&&d<reach+size(m)*2.5+2&&m.abilityCD<=0){
      if(sp===3)useMovement(m);
      else useAbility(m);
    }
    if(m.g.glow&&m.sonarCD<=0&&socialHunters.has(sp)&&d<12&&m.energy>40&&mobs.some(n=>n!==m&&n!==player&&n.species===sp&&n.hp>0&&dist(m, n)<sonarRange(m)&&dist(m, n)>7))useSonar(m);
  }
}
function clearPack(m){
  m.packLeader=null;
  m.packTarget=null;
  m.packUntil=0;
}
function packValid(m){
  let l=m.packLeader, t=m.packTarget;
  return l&&l.hp>0&&l.packLeader===l&&l.packTarget===t&&m.packUntil>sim&&l.packUntil>sim&&dist(m, l)<22+size(l)*2&&capableHunter(m, t, true)&&m.energy>20&&m.hp>maxHP(m)*.36;
}
function recruitPack(m, t){
  if(packValid(m)||!socialHunters.has(m.species)||!capableHunter(m, t, true)||m.energy<28||m.hp<maxHP(m)*.5)return false;
  let kin=mobs.filter(n=>n!==m&&n!==player&&n.hp>0&&n.species===m.species&&n.energy>30&&n.hp>maxHP(n)*.5&&!hostilePair(m, n)&&!n.heldBy&&!n.gripTarget&&n.stun<=0&&n.blind<=0&&n.intent!=='mate'&&!packValid(n)&&!(hungryCarnivore(n)&&!activeCarnivoreHunt(n)&&mealTarget(n))&&(!n.herbHuntTarget||n.herbHuntTarget===t)&&dist(m, n)<12&&capableHunter(n, t, true)).sort((a, b)=>dist(m, a)-dist(m, b)).slice(0, 2);
  if(!kin.length)return false;
  let group=[m, ...kin];
  for(let i=0; i<group.length; i++){
    let n=group[i];
    n.packLeader=m;
    n.packTarget=t;
    n.packUntil=sim+12;
    n.packSlot=i;
    n.rival=null;
    n.target=t;
    n.intent='pack';
    n.mateHold=0;
    n.mateContact=null;
  }
  return true;
}

