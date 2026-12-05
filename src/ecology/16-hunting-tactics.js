// ── 16 · Caça, combate e IA tática ─────────────────────────────────────────
function pursueTactical(m, t, dt, pack=false, pace=1, foodContest=false){
  if(!foodContest&&!carn(t)&&herbHuntValid(m,t))m.herbHuntTarget=t;
  m.target=t;
  m.intent=pack?'pack': 'hunt';
  m.mateHold=0;
  m.mateContact=null;
  let dx=t.x-m.x, dz=t.z-m.z, d=Math.hypot(dx, dz)||.001, contact=biteApproachRange(m,t), aim=biteAim(m,t);
  tacticalSkill(m, t);
  if(m.gripTarget){
    steer(m, 0, 0, dt);
    return true;
  }
  if(d<=contact+.08){
    turnToward(m, aim, dt);
    steer(m, 0, 0, dt);
  }
  else{
    let vx=dx+(t.vx||0)*.35, vz=dz+(t.vz||0)*.35;
    if(pack&&m.packSlot>0&&d>contact+1){
      let side=m.packSlot===1?1: -1, offset=Math.min(d*.38, contact+1.5);
      vx+=dz/d*offset*side;
      vz-=dx/d*offset*side;
    }
    steer(m, vx, vz, dt, (pack?1.17: solitaryHunters.has(m.species)?1.13: 1.08)*pace*(carn(t)?1:herbivorePredation.pace), d<contact+2?aim: null);
  }
  if(prey(m)?.target===t)attack(m);
  return true;
}
// Food contests are local and temporary. Herbivores never gain predatory bites or meat feeding.
function grazerPower(n){
  return Math.pow(size(n), 1.12)*(.65+.35*Math.sqrt(maxHP(n)/82))*(1+.12*(n.g.spikes||0)+.18*(n.g.beak||0)+.13*(n.g.hardShell||0)+.16*(n.g.shockGene||0))*(.45+.55*clamp(n.hp/maxHP(n), 0, 1))*(.65+.35*clamp(n.energy/50, 0, 1));
}
// Close predator encounters override hunger, feeding and courting, but never force a tiny animal into a suicidal duel.
function closePredatorEncounter(m, dt){
  if(!carn(m))return false;
  if(m.rivalRetreatUntil>sim&&m.rivalRetreatFrom?.hp>0){
    let t=m.rivalRetreatFrom;
    m.target=t;
    m.intent='flee';
    tacticalSkill(m, t, true);
    steer(m, m.x-t.x, m.z-t.z, dt, 1.42);
    return true;
  }
  let best=null, score=Infinity;
  for(let n of mobs){
    if(n===m||n.hp<=0||!carn(n)||n.species===m.species||n.decorative||phasing(n)||!visibleTo(m, n))continue;
    if((calmAvoidsFight(m,n)||huntAvoided(m,n))&&!directlyThreatened(m,n))continue;
    if((omn(m)||omn(n))&&!(m.aggressor===n&&m.alert>0||n.aggressor===m&&n.alert>0||n.target===m&&combatIntent(n)||m.target===n&&combatIntent(m)||m.predatorContact===n&&m.predatorContactUntil>sim||(!omn(m)&&opportunisticHunt(m)&&m.energy<65)||omn(m)&&opportunisticHunt(m)))continue;
    if(n!==player&&n.rivalRetreatUntil>sim&&n.rivalRetreatFrom===m)continue;
    let gap=dist(m, n)-contactRange(m, n), locked=m.predatorContact===n&&m.predatorContactUntil>sim;
    if(gap>(locked?10: 4.8))continue;
    let v=gap-(locked?2.5: 0)-(n.target===m&&combatIntent(n)?1.5: 0);
    if(v<score){
      score=v;
      best=n;
    }
  }
  if(!best){
    m.predatorContact=null;
    return false;
  }
  let t=best, ratio=size(t)/Math.max(.4, size(m)), hp=m.hp/maxHP(m), ag=individualAggression(m), wasDuel=m.predatorContact===t&&m.predatorDuel===true;
  let group=packValid(m)&&m.packTarget===t, canFight=canHunt(m, t)&&m.species!==16&&(ratio<=1.05+ag*.30||group&&ratio<=1.42||m.abyssEncounter&&ratio<=1.55)&&hp>.25&&m.energy>=10&&!(hardActive(t)&&!m.g.teeth&&m.shellAvoid?.id===t.id&&m.shellAvoid.until>sim);
  m.predatorContact=t;
  m.predatorContactUntil=sim+2.5;
  m.mateHold=0;
  m.mateContact=null;
  m.target=t;
  if(!canFight){
    if(wasDuel&&hp<=.25){
      m.rivalRetreatUntil=sim+14;
      m.rivalRetreatFrom=t;
      if(t.rival===m)t.rival=null;
    }
    m.predatorDuel=false;
    m.rival=null;
    clearPack(m);
    m.intent='flee';
    m.bitePending=false;
    tacticalSkill(m, t, true);
    steer(m, m.x-t.x, m.z-t.z, dt, 1.40);
    return true;
  }
  m.predatorDuel=true;
  m.intent='counter';
  if(m.abyssEncounter&&specialAI(m, dt))return true;
  if(!group){
    if(packValid(m))clearPack(m);
    if(socialHunters.has(m.species)&&(m.packRecruitAt||0)<=sim){
      m.packRecruitAt=sim+4;
      group=recruitPack(m, t);
    }
  }
  // Keep the active opponent through the attack animation; no unconditional pursuit of weaker prey.
  if(group)return pursueTactical(m, t, dt, true);
  if(m.rival&&m.rival!==t)m.rival=null;
  return pursueTactical(m, t, dt, false);
}
// Herbivores defend themselves and nearby kin; group strength is assessed before committing.
function herbCombatPower(n, against){
  let g=n.g;
  let shock=against.species===20?0: (g.shockGene||0);
  return grazerPower(n)*(1+.10*(g.teeth||0)+.10*shock+(carn(n)?individualAggression(n)*.25: 0)+(n.abyssEncounter?.75: 0));
}
function herbDefender(m, t){
  return m.hp>maxHP(m)*.25&&m.energy>=12&&!phasing(m)&&m.stun<=0&&(m.g.spikes>0||m.g.beak>0||m.g.shockGene>0&&t.species!==20||m.g.hardShell>0||size(m)>=size(t)*.90);
}
function herbPredatorDefense(m, dt){
  if(carn(m)||m===player)return false;
  let valid=t=>t&&t.hp>0&&carn(t)&&t.species!==m.species&&!t.decorative&&!phasing(t)&&visibleTo(m, t)&&dist(m, t)<contactRange(m, t)+10;
  let t=m.alert>0&&valid(m.aggressor)?m.aggressor: m.familyUntil>sim&&valid(m.familyThreat)?m.familyThreat: valid(m.ecoThreat)?m.ecoThreat: null;
  if(!t&&valid(m.herbEnemy)&&m.herbDefenseUntil>sim)t=m.herbEnemy;
  if(!t){
    if(m.herbEnemy&&m.target===m.herbEnemy){
      m.target=null;
      m.intent='wander';
      m.ai=0;
    }
    m.herbEnemy=null;
    return false;
  }
  let gap=dist(m, t)-contactRange(m, t), direct=t.target===m&&combatIntent(t)||t.giantPrey===m||m.alert>0&&m.aggressor===t, kinThreat=m.familyUntil>sim&&m.familyThreat===t;
  let kin=mobs.filter(n=>n!==m&&n.hp>0&&n.species===m.species&&!hostilePair(m, n)&&dist(m, n)<9+size(m)&&dist(n, t)<contactRange(n, t)+10&&herbDefender(n, t)&&(n!==player||n.target===t||dist(n, t)<contactRange(n, t)+2)).sort((a, b)=>dist(a, t)-dist(b, t)).slice(0, 4);
  let power=herbCombatPower(m, t)+kin.reduce((v, n)=>v+herbCombatPower(n, t)*.72, 0), enemy=herbCombatPower(t, m), capable=herbDefender(m, t), retreating=t.hp<=maxHP(t)*.25&&!(t.target===m&&combatIntent(t));
  if(retreating){
    if(m.target===t){
      m.target=null;
      m.intent='wander';
      m.ai=0;
    }
    if(m.aggressor===t){
      m.alert=0;
      m.aggressor=null;
    }
    if(m.familyThreat===t){
      m.familyThreat=null;
      m.familyUntil=0;
    }
    if(m.ecoThreat===t)m.ecoThreat=null;
    m.herbEnemy=null;
    return false;
  }
  if(!direct&&!kinThreat&&gap>3.5&&!(m.herbEnemy===t&&m.herbDefenseUntil>sim))return false;
  m.mateHold=0;
  m.mateContact=null;
  m.target=t;
  let brave=capable&&power>=enemy*(kin.length?.92: 1.05)&&(!t.abyssEncounter||size(m)>=size(t)*.58)&&!(m.herbRetreatUntil>sim&&m.herbRetreatFrom===t);
  if(!brave){
    if(m.hp<=maxHP(m)*.25){
      m.herbRetreatUntil=sim+12;
      m.herbRetreatFrom=t;
    }
    m.herbEnemy=null;
    m.intent='flee';
    tacticalSkill(m, t, true);
    steer(m, m.x-t.x, m.z-t.z, dt, 1.36);
    return true;
  }
  m.herbEnemy=t;
  m.herbDefenseUntil=sim+3;
  m.intent='counter';
  // Recruit nearby healthy kin, without forcing weak or wounded animals to fight.
  for(let n of kin)if(n!==player&&(!(n.familyUntil>sim)||n.familyThreat===t)){
    n.familyThreat=t;
    n.familyUntil=sim+5;
    n.familyVictim=m;
    n.familyOffense=false;
  }
  tacticalSkill(m, t, false);
  if(m.g.hardShell&&gap<.6&&t.bitePending&&m.hp<maxHP(m)*.70)npcShellDefense(m);
  if(hardActive(m)){
    steer(m, 0, 0, dt);
    return true;
  }
  let dx=t.x-m.x, dz=t.z-m.z, d=Math.hypot(dx, dz);
  if(gap>.25){
    steer(m, dx, dz, dt, 1.09);
    return true;
  }
  turnToward(m, Math.atan2(dx, dz), dt);
  steer(m, 0, 0, dt);
  if((m.herbHitAt||0)<=sim&&m.energy>=12){
    m.herbHitAt=sim+rand(1.2, 1.7);
    let ratio=clamp(size(m)/Math.max(.4, size(t)), .35, 1.8);
    m.energy-=1.8;
    hurt(m, t, (3.5+Math.min(4, (m.g.hardShell||0)*.9))*ratio, 0, false, false, true);
    pushAway(m, t, 2.4*ratio);
  }
  return true;
}
function sharkCoalitionEligible(n, t){
  return n!==player&&solitaryShark(n.species)&&greaterSharkThreat(n, t)&&n.hp>maxHP(n)*.30&&n.energy>=18&&n.stun<=0&&n.blind<=0&&!n.heldBy&&!n.gripTarget&&n.repelTime<=0&&dist(n, t)<Math.min(42, size(t)*3.2+9)&&!(n.rivalRetreatUntil>sim&&n.rivalRetreatFrom===t);
}
function sharkCoalitionGroup(t){
  return mobs.filter(n=>sharkCoalitionEligible(n, t)).sort((a, b)=>dist(a, t)-dist(b, t)||a.id-b.id).slice(0, 3);
}
function squidCoalition(m, dt){
  if(!solitaryShark(m.species)||m===player)return false;
  let target=null, group=null;
  let candidates=mobs.filter(t=>sharkCoalitionEligible(m, t)).sort((a, b)=>dist(m, a)-dist(m, b));
  for(let t of candidates){
    let g=sharkCoalitionGroup(t);
    if(g.length<2||!g.includes(m)||!g.some(n=>visibleTo(n, t)||t.gripTarget===n||n.aggressor===t&&n.alert>0))continue;
    target=t;
    group=g;
    break;
  }
  if(!target){
    if(m.squidHunt){
      if(m.target===m.squidHunt){
        m.target=null;
        m.intent='wander';
        m.ai=0;
      }
      if(m.predatorContact===m.squidHunt){
        m.predatorContact=null;
        m.predatorDuel=false;
      }
      m.squidHunt=null;
    }
    return false;
  }
  m.squidHunt=target;
  m.predatorContact=target;
  m.predatorDuel=true;
  m.predatorContactUntil=sim+3;
  m.packSlot=group.indexOf(m);
  m.rival=null;
  return pursueTactical(m, target, dt, true, 1.04);
}

