// ── 17 · IA principal e rotinas de apoio ─────────────────────────────────────────
function ai(m, dt){
  if(m===player)return;
  if(m.species===14&&m.heldBy)shrinkEscape(m, m.heldBy);
  if(m.huntRecovering&&m.energy>=huntRecoveryRules.recovered){
    clearHuntRecovery(m);
  }
  monitorCostlyHunt(m);
  if(specialMotion(m, dt))return;
  if(m.species===10)forgetSilentTargets(m, sharkSense);
  if(m.species===20){
    forgetSilentTargets(m);
    if((m.hammerPulseAt||0)<=sim){
      m.hammerPulseAt=sim+rand(3.8, 5.2);
      const warningRange=hammerRange(m)*1.25;
      if(dist(m,player)<warningRange+Math.max(18,cam.zoom*2))fxSkill(m,"hammerSonar",warningRange,3.6);
    }
  }
  if(m.stun>0||m.blind>0||m.repelTime>0||m.gripTarget||m.heldBy){
    if(m.heldBy)tacticalSkill(m, m.heldBy, true);
    return legacyAI(m, dt);
  }
  if(m.inkEscape>sim){
    steer(m, Math.sin(m.wander), Math.cos(m.wander), dt, 1.2);
    return;
  }
  if(m.abyssEncounter&&(m.chargeTime>0||m.chargeWind>0))return legacyAI(m, dt);
  if(m.abyssEncounter&&m.species===26&&giantAI(m,dt))return;
  if(!m.huntRecovering&&!m.spaceRetreat&&!activeAnger(m)&&m.g.bloodGene&&opportunisticHunt(m)&&m.bloodFaroCD<=0&&m.hp>maxHP(m)*.35&&m.energy>10&&!mealTarget(m)&&(m.bloodFaroScan||0)<=sim){
    m.bloodFaroScan=sim+1.4;
    let t=bloodTarget(m);
    if(t&&size(t)<size(m)*1.35&&(m.species!==20||carn(t)||m.energy<herbivorePredation.hammerEnergy))useBloodFaro(m);
  }
  if(proximityRetreatAI(m,dt))return;
  if(hungerRecoveryAI(m,dt))return;
  if(squidCoalition(m, dt)){clearHerbHunt(m);return;}
  if(personalityCombat(m, dt))return;
  if(hungryMealAI(m,dt))return;
  if(committedHerbHunt(m,dt))return;
  if(closePredatorEncounter(m, dt))return;
  if(scentActive(m)&&opportunisticHunt(m)&&!mealTarget(m)&&m.hp>maxHP(m)*.35&&m.energy>10&&m.species!==10&&m.species!==20&&!m.abyssEncounter){
    let t=m.bloodFaroTarget;
    if(canHunt(m, t)&&size(t)<size(m)*1.35)return pursueTactical(m, t, dt, false);
  }
  // Blood tracking is evaluated before ordinary hunting and courtship, but not before immediate rival danger or feeding on available meat.
  if(m.species===10&&m.hp>maxHP(m)*.30&&m.energy>10&&!mealTarget(m)){
    let victim=null, best=Infinity;
    for(let n of mobs){
      if(n===m||n.species===10||n.hp<=0||!sharkBlood(n)||!sharkSense(m, n)||!canHunt(m, n)||size(n)>size(m)*1.3)continue;
      let score=dist(m, n)*(n.bleedTime>0?.83: 1);
      if(score<best){
        best=score;
        victim=n;
      }
    }
    if(victim)return pursueTactical(m, victim, dt, false, 1.06/1.13);
  }
  if(m.species===20&&m.hp>maxHP(m)*.25&&m.energy>10){
    let sensed=bestBy(mobs,n=>n!==m&&n.species!==20&&n.hp>0&&canHunt(m, n)&&hammerSense(m, n)&&size(n)<size(m)*1.45&&(carn(n)||m.energy<herbivorePredation.hammerEnergy),n=>dist(m,n)*(carn(n)?.62:1));
    if(sensed&&(carn(sensed)||!mealTarget(m)))return pursueTactical(m, sensed, dt, false);
  }
  if(m.abyssEncounter)return legacyAI(m, dt);
  scanEcology(m);
  if(herbPredatorDefense(m, dt))return;
  let threat=m.ecoThreat;
  if(threat?.hp>0&&visibleTo(m, threat)&&dist(m, threat)<15+size(threat)*2){
    clearPack(m);
      m.target=threat;
    m.intent='flee';
    m.mateHold=0;
    m.mateContact=null;
    tacticalSkill(m, threat, true);
    if(m.species===31&&m.scatterUntil>sim){
      steer(m, Math.sin(m.scatterAngle), Math.cos(m.scatterAngle), dt, 1.48);
      return;
    }
    steer(m, m.x-threat.x, m.z-threat.z, dt, m.energy>12?1.36: 1.0);
    return;
  }
  let enemy=m.familyUntil>sim&&m.familyThreat?.hp>0?m.familyThreat: m.rival?.hp>0?m.rival: m.aggressor?.hp>0&&m.alert>0?m.aggressor: null;
  if(enemy)tacticalSkill(m, enemy, !carn(m)||m.hp<maxHP(m)*.40);
  if(m.rivalRetreatUntil>sim||m.familyUntil>sim&&m.familyThreat?.hp>0||m.sonarCaller?.hp>0&&m.sonarUntil>sim||wildHostile(m, player)&&dist(m, player)<7.5)return legacyAI(m, dt);
  let meal=mealTarget(m);
  if(meal&&(m.energy<80||m.mealKill?.until>sim)){
    clearPack(m);
    m.target=meal;
    m.intent='food';
    m.bitePending=false;
    steer(m, meal.x-m.x, meal.z-m.z, dt, dist(m, meal)<size(m)*.75?0: 1.0);
    return;
  }
  if(m.intent==='mate'&&m.target?.hp>0&&ready(m)&&compatible(m, m.target)&&wildCourtSafe(m))return legacyAI(m, dt);
  // Reproduzir é uma decisão de vida: nunca interrompe combate ativo, fuga ou alimentação.
  if(!combatIntent(m)&&m.energy>=65&&ready(m)&&wildCourtSafe(m)&&!m.heldBy&&!m.gripTarget&&(m.mateSearchAt||0)<=sim){
    m.mateSearchAt=sim+1.5;
    const mate=nearMate(m,32+m.g.sense*2+m.g.glow*2);
    if(mate&&wildCourtSafe(mate)){
      clearPack(m);m.target=mate;m.intent='mate';m.ai=.35;
      return legacyAI(m,dt);
    }
  }
  if(packValid(m))return pursueTactical(m, m.packTarget, dt, true);
  clearPack(m);
  if(m.rival?.hp>0)return legacyAI(m, dt);
  if(carn(m)&&opportunisticHunt(m)&&m.species!==16&&m.hp>maxHP(m)*.38&&m.energy>18){
    let t=m.ecoPrey, social=socialHunters.has(m.species), ag=individualAggression(m);
    let herb=!!t&&!carn(t);
    let active=herb
      ? m.energy<herbivorePredation.maxEnergy&&(ag>=herbivorePredation.minAggression||m.energy<65)
      : m.energy<70+ag*22&&(ag>=.32||m.energy<48);
    if(t?.hp>0&&dist(m, t)<24+size(m)*2+(herb?herbivorePredation.extraPursuitRange:0)&&active&&capableHunter(m, t, social)){
      if(social&&(m.packRecruitAt||0)<=sim){
        m.packRecruitAt=sim+4;
        if(recruitPack(m, t))return pursueTactical(m, t, dt, true);
      }
      if(capableHunter(m, t, false)){
        if(specialAI(m, dt))return;
        return pursueTactical(m, t, dt, false);
      }
    }
  }
  if(socialHunters.has(m.species)&&m.schoolPeer?.hp>0&&m.energy>60&&(!m.target||m.intent==='wander'||m.intent==='school')&&dist(m, m.schoolPeer)>7&&dist(m, m.schoolPeer)<25){
    steer(m, m.schoolPeer.x-m.x, m.schoolPeer.z-m.z, dt, .9);
    m.intent='school';
    return;
  }
  if(m.species===0&&m.energy<85&&m.rightCD<=0&&food.some(f=>edible(m, f)&&dist(m, f)<size(m)*4+1))useRight(m);
  if(m.target?.hp>0&&combatIntent(m))tacticalSkill(m, m.target, false);
  return legacyAI(m, dt);
}
function legacyAI(m, dt){
  if(giantAI(m, dt))return;
  if(rivalCombat(m, dt))return;
  if(territorialStarterAI(m, dt))return;
  if(carn(m)?familyDefense(m, dt): herbPredatorDefense(m, dt))return;
  if(!m.abyssEncounter&&m.stun<=0&&m.blind<=0&&!m.heldBy&&!m.gripTarget){
    let meal=mealTarget(m);
    if(meal){
      m.target=meal;
      m.intent='food';
      m.bitePending=false;
      steer(m, meal.x-m.x, meal.z-m.z, dt, dist(m, meal)<size(m)*.75?0: .88);
      return;
    }
    if(m.mealKill&&m.mealKill.until>sim+11&&m.energy<86&&!m.alert&&(omn(m)||hungryCarnivore(m)&&!activeCarnivoreHunt(m))){
      let q=m.mealKill;
      steer(m, q.x-m.x, q.z-m.z, dt, dist(m, q)<size(m)?0: .65);
      return;
    }
  }
  if(m.intent==='mate'&&m.target!==player&&(!breedingSpace(m)||!ready(m)||!ready(m.target||{
    hp: 0
  }
))){
    m.target=null;
    m.intent='wander';
    m.mateHold=0;
    m.mateContact=null;
    m.mateRetryUntil=sim+rand(12, 24);
    m.ai=0;
  }
  let courting=m.intent==='mate'&&m.target!==player&&compatible(m, m.target)&&ready(m)&&ready(m.target)&&wildCourtSafe(m)&&wildCourtSafe(m.target);
  if(!courting&&m.stun<=0&&(m.blind<=0||m.repelTime>0)&&specialAI(m, dt))return;
  if(m.inkEscape>sim&&m.blind<=0){
    steer(m, Math.sin(m.wander), Math.cos(m.wander), dt, 1.2);
    return;
  }
  if(m.blind>0){
    m.target=null;
    m.intent="blind";
    m.blindTurn-=dt;
    if(m.blindTurn<=0){
      m.wander=rand(0, TAU);
      m.blindTurn=rand(.35, .85);
    }
    steer(m, Math.sin(m.wander), Math.cos(m.wander), dt, .85);
    return;
  }
  if(m.gripTime>0&&m.gripTarget?.hp>0){
    let v=m.gripTarget;
    steer(m, v.x-m.x, v.z-m.z, dt, dist(m, v)>size(m)*.7?.95: .15);
    return;
  }
  if(followSonar(m, dt))return;
  m.ai-=dt;
  if(m.ai<=0){
    m.ai=rand(.20, .48);
    let best=null, bd=Infinity;
    for(let n of mobs){
      if(n===m||n.hp<=0||n.species===m.species||!carn(n)||!visibleTo(m, n)|| (n.hidden>0&&n.species!==6&&m.species!==20&&!(m.species===10&&sharkBlood(n)))||phasing(n)||(n.species===20&&!carn(m)))continue;
      let d=dist(m, n), threat=size(n)*(1+n.g.teeth*.23)>size(m)*(1+m.g.shell*.13);
      if(d<7+size(n)*1.5&&d<bd&&threat){
        best=n;
        bd=d;
      }
    }
    if(m.alert>0&&m.aggressor&&m.aggressor.hp>0&&visibleTo(m, m.aggressor)&&dist(m, m.aggressor)<13){
      best=m.aggressor;
      bd=dist(m, best);
    }
    if(!best&&carn(m)&&individualAggression(m)>=.55&&m.energy>35&&m.hp>maxHP(m)*.35){
      let rival=bestBy(mobs,n=>rivalPair(m, n)&&n.hp>maxHP(n)*.30&&canHunt(m, n)&&dist(m, n)<(m.species===20&&n.species===10?20: 7+size(m))&&size(n)<size(m)*1.65&&size(n)>size(m)*.60,n=>m.species===20&&n.species===10?-100:dist(m,n));
      if(rival){
        m.rival=rival;
        if(rival!==player)rival.rival=m;
        if(rivalCombat(m, dt))return;
      }
    }
    if(best){
      if(!carn(m)&&carn(best)){
        m.ecoThreat=best;
        if(herbPredatorDefense(m, dt))return;
      }
      if(rivalPair(m, best)&&m.hp>maxHP(m)*.30&&best.hp>maxHP(best)*.30&&canHunt(m, best)&&size(best)<size(m)*1.65&&size(best)>size(m)*.60){
        m.rival=best;
        if(best!==player)best.rival=m;
        if(rivalCombat(m, dt))return;
      }
      m.target=best;
      let counter=carn(m)&&canHunt(m, best)&&size(m)*(1+m.g.teeth*.15)>size(best)*(1.12-individualAggression(m)*.48)&&m.hp>maxHP(m)*.33&&m.energy>25;
      m.intent=counter?'counter': 'flee';
      if(!counter&&bd<3.8&&m.guardCD<=0&&(m.g.armor||m.g.inflate)){
        m.guard=.8;
        m.guardCD=4;
      }
    }
    else if(!m.abyssEncounter&&m.energy>45&&ready(player)&&compatible(player, m)&&dist(m, player)<12&&!mobs.some(n=>n!==m&&n!==player&&n.hp>0&&n.intent==='mate'&&n.target===player&&dist(n, player)<15)){
      m.target=player;
      m.intent='mate';
    }
    else if(ready(m)&&breedingSpace(m)&&(m.energy>45)&&(m.mateRetryUntil||0)<=sim){
      best=m.intent==='mate'&&m.target!==player&&compatible(m, m.target)&&ready(m.target)&&dist(m, m.target)<(m.abyssEncounter?Math.max(65, size(m)*5): 36)?m.target: nearMate(m, m.abyssEncounter?Math.max(65, size(m)*5): 32+m.g.sense*2+m.g.glow*2);
      m.target=best;
      m.intent=best?'mate': 'food';
    }
    else if(carn(m)&&opportunisticHunt(m)&&m.species!==16&&(m.energy<45+individualAggression(m)*45||m.nut<need(m)&&individualAggression(m)>.20)){
      bd=9+individualAggression(m)*15+size(m)*2+m.g.sense*2+(m.energy<35?10: 0);
      if(profile(m).tactic==='scavenge'&&carcasses.some(f=>edibleCorpse(m, f)&&dist(m, f)<bd))bd=0;
      for(let n of mobs){
        if(n===m||n.species===m.species||n.hp<=0||!visibleTo(m, n)||(n.hidden>0&&n.species!==6&&m.species!==20&&!(m.species===10&&sharkBlood(n)))||!canHunt(m, n)||size(n)>size(m)*(.82+individualAggression(m)*.55)||(n.g.spikes>=2||n.g.electric>=2||n.g.inflate>=2)&&m.energy>30)continue;
        let d=dist(m, n)*(1+n.g.camouflage*.25)*(m.species===20&&carn(n)?.45: 1);
        if(d<bd){
          best=n;
          bd=d;
        }
      }
      m.target=best;
      m.intent=best?'hunt': 'food';
    }
    else{
      m.target=null;
      m.intent='food';
    }
    if(m.intent==='food'&&m.energy>86&&m.nut>=need(m)*.65){
      m.target=null;
      m.intent='wander';
    }
    if(m.intent==='food'){
      best=null;
      bd=22+m.g.sense*4+(m.energy<35?15: 0);
      if(canScavenge(m))for(let f of carcasses){
        if(!edibleCorpse(m, f))continue;
        let d=dist(m, f);
        if(d<bd){
          best=f;
          bd=d;
        }
      }
      if(!best)for(let f of food){
        if(!edible(m, f))continue;
        let d=dist(m, f);
        if(d<bd){
          best=f;
          bd=d;
        }
      }
      m.target=best;
      if(!best){
        let kin=bestBy(mobs,n=>n!==m&&n.species===m.species&&n.hp>0&&dist(m, n)<18,n=>dist(m,n));
        if(m.energy>40&&kin&&profile(m).tactic==='school'&&dist(m, kin)>3){
          m.target=kin;
          m.intent='school';
        }
        else{
          m.intent='wander';
          m.wander+=rand(-.8, .8);
        }
      }
    }
  }
  let t=m.target, opening=m.openingMigration;
  if(opening){
    if(sim>=opening.end||dist(m, opening)<7)m.openingMigration=null;
    else if(sim>=opening.start&&m.energy>48&&m.alert<=0&&m.stun<=0&&(m.intent==='wander'||m.intent==='food'&&(!t||dist(m, t)>5))){
      steer(m, opening.x-m.x, opening.z-m.z, dt, .82);
      return;
    }
  }
  if(t&&['hunt', 'counter'].includes(m.intent)&&!canHunt(m, t)){
    m.target=null;
    m.intent='wander';
    m.ai=0;
    t=null;
  }
  if(t&&(t.hp===undefined?(food.includes(t)||carcasses.includes(t)): t.hp>0)){
    let dx=t.x-m.x, dz=t.z-m.z, d=Math.hypot(dx, dz);
    if(m.intent==='flee'){
      if(d<4+size(m)*.7&&Math.random()<dt*2.4){
        if(m.species===4){
          if(!hardActive(m))useRight(m);
        }
        else if(m.species===12){
          useRight(m);
          useMovement(m);
        }
        else if(m.species===5){
          useRight(m);
          useMovement(m);
        }
        else useAbility(m);
      }
      if(m.species!==14&&m.g.jet&&m.boostCD<=0&&m.energy>16&&d<7){
        m.boost=.8;
        m.boostCD=5;
        m.energy-=6;
      }
      steer(m, -dx, -dz, dt, m.energy>12?1.52: 1.03);
      m.energy=Math.max(0, m.energy-dt*.275);
    }
    else if(m.intent==='mate'){
      let ux=d>.001?dx/d: Math.sin(m.angle), uz=d>.001?dz/d: Math.cos(m.angle), contact=radiusAlong(m, ux, uz)+radiusAlong(t, -ux, -uz)+.35;
      if(t!==player&&d<=contact+.20&&ready(m)&&ready(t)&&wildCourtSafe(m)&&wildCourtSafe(t)&&t.intent==='mate'&&t.target===m){
        if(m.mateContact!==t.id||sim-(m.mateLast||0)>dt*1.6+.001){
          m.mateContact=t.id;
          m.mateHold=0;
        }
        m.mateLast=sim;
        m.mateHold=(m.mateHold||0)+dt;
        steer(m, 0, 0, dt);
        if(m.mateHold>=wildCourtDuration(m, t)){
          let success=reproduce(m, t, false);
          for(let q of [m, t]){
            q.mateHold=0;
            q.mateContact=null;
            q.target=null;
            q.intent='wander';
            q.ai=0;
            q.mateRetryUntil=sim+(success?18: rand(16, 28));
            q.roamGoal=null;
            q.roamUntil=0;
            q.wander=Math.atan2(q.x-(q===m?t: m).x, q.z-(q===m?t: m).z);
          }
        }
      }
      else{
        m.mateHold=0;
        m.mateContact=null;
        if(d<contact&&t!==player&&(t.target!==m||t.intent!=='mate')){
          if(ready(t)&&wildCourtSafe(t)&&breedingSpace(t)&&(t.mateRetryUntil||0)<=sim&&(!t.target||t.intent!=='mate'||t.target===m)){
            t.target=m;
            t.intent='mate';
            t.ai=0;
            steer(m, 0, 0, dt);
          }
          else{
            m.target=null;
            m.intent='wander';
            m.mateRetryUntil=sim+rand(12, 22);
            roam(m, dt, .92);
          }
        }
        else if(t===player&&d<contact){
          steer(m, dz, -dx, dt, .52);
        }
        else steer(m, dx, dz, dt, .92);
      }
    }
    else if(m.intent==='school'){
      if(d<3)roam(m, dt, .78);
      else steer(m, dx, dz, dt, .92);
    }
    else{
      if(m.intent==='food'&&profile(m).tactic==='filter'&&d<size(m)*4.5&&Math.random()<dt*1.5)useAbility(m);
      let hunting=['hunt', 'counter'].includes(m.intent), tactic=profile(m).tactic;
      if(hunting&&d<5+size(m)*1.7&&m.abilityCD<=0&&Math.random()<dt*(tactic==='ambush'?2.8: 1.0)&&['dash', 'electric', 'claw'].includes(profile(m).kind))useAbility(m);
      if(tactic==='territory'&&dist(m, m.territory)>size(m)*7&&m.alert<=0){
        steer(m, m.territory.x-m.x, m.territory.z-m.z, dt, .75);
        return;
      }
      let close=hunting&&d<2.1*size(m)+1.6*size(t), aim=null;
      if(t.kind===4&&m.g.beak){
        let mo=slotsFor(m.g, 'beak')[0], mp=mountPoint(m, mo.t, mo.phi);
        aim=Math.atan2(dx, dz)-Math.atan2(mp.x, mp.z);
      }
      if(close){
        aim=biteAim(m,t);
      }
      let contact=hunting&&d<biteApproachRange(m,t)+.08;
      if(contact){
        turnToward(m, aim??Math.atan2(dx, dz), dt);
        steer(m, 0, 0, dt);
      }
      else steer(m, dx, dz, dt, hunting?(tactic==='ambush'&&d>5+size(m)?.65: 1.04+individualAggression(m)*.23): .82, aim);
      if(close){
        if(prey(m)){
          if(profile(m).kind==='claw'&&m.abilityCD<=0)useAbility(m);
          attack(m);
        }
      }
    }
  }
  else{
    roam(m, dt, profile(m).tactic==='territory'?.72: .98);
  }
}
function playerCameraZoom(s){
  const base=5.7+s*.92+.55*Math.sqrt(s);
  return base+Math.max(0,s-3)*.28;
}
function update(dt){
  if(court){
    resetMobileInput();syncMobileMode();
    updateCourt(dt);
    return;
  }
  sim+=dt;
  updateSpecial(dt);
  const m=player;
  if(!dead&&m.hp>0){
    let dx=0, dz=0, mousePace=1;
    if(controlMode==='pc'&&pointer.active){
      let aspect=canvas.width/canvas.height;
      dx=(pointer.x*2-1)*cam.zoom*aspect+cam.x-m.x;
      dz=(pointer.y*2-1)*cam.zoom/.91+cam.z-m.z;
      const cursorDistance=Math.hypot(dx,dz), screenDistance=Math.hypot(pointer.x-.5,pointer.y-.5);
      if(cursorDistance<.48||screenDistance<.035)dx=dz=0;
      else mousePace=mix(.25,1,smooth01((screenDistance-.035)/.105));
    }
    let kx=(keys.has('d')||keys.has('arrowright')?1: 0)-(keys.has('a')||keys.has('arrowleft')?1: 0), kz=(keys.has('s')||keys.has('arrowdown')?1: 0)-(keys.has('w')||keys.has('arrowup')?1: 0);
    if(kx||kz){
      dx=kx;
      dz=kz;
      mousePace=1;
    }
    if(controlMode==='mobile'){
      dx=mobileInput.amount>.13?mobileInput.x:0;
      dz=mobileInput.amount>.13?mobileInput.z:0;
    }
    if(boostRequest){
      boostRequest=false;
      const launched=useMovement(m);
      if(launched&&m.boost>0){
        const wake=abilityFX[abilityFX.length-1];
        if(wake?.kind==='dash'&&wake.id===m.id&&Math.hypot(dx,dz)>.02)wake.angle=Math.atan2(dx,dz);
        playerFeedback('dash');
      }
    }
    steer(m, dx, dz, dt,controlMode==='mobile'?Math.max(.25,mobileInput.amount):(m.boost>0?1:mousePace));
    if(attackRequest||keys.has(' ')||(controlMode==='mobile'&&mobileInput.attackId!==null)){
      attack(m, attackRequest);
      attackRequest=false;
    }
    if(mateRequest){
      mateRequest=false;
      if(requestReproduction(m))return;
    }
  }
  for(let n of [...mobs]){
    if(n.hp<=0)continue;
    let charge=n.chargeWind||0, sprint=n.sprintTime||0;
    nativeTick(n, dt);
    if(charge>0&&n.chargeWind<=0){
      n.chargeTime=1.8;
    }
    if(sprint>0&&n.sprintTime<=0)n.fatigueTime=3;
    updateBleed(n, dt);
    if(n.hp>0)updateSpikeVenom(n, dt);
    if(n.hp<=0)continue;
    n.sonarCD=Math.max(0, (n.sonarCD||0)-dt);
    n.age+=dt;
    if(n.energy>20&&!needsMeat(n))n.nut=Math.min(need(n), n.nut+dt*(n===player?.035: .19));
    n.cool=Math.max(0, n.cool-dt);
    n.bite=Math.max(0, n.bite-dt);
    let prior=n.biteAnim||0;
    n.biteAnim=Math.max(0, prior-dt);
    if(n.bitePending&&n.biteAnim<=.15)finishBite(n);
    n.flash=Math.max(0, n.flash-dt);
    n.feedCD=Math.max(0, n.feedCD-dt);
    n.guard=Math.max(0, n.guard-dt);
    n.shockCD=Math.max(0, n.shockCD-dt);
    n.shellAnim=mix(n.shellAnim||0, hardActive(n)?1: 0, Math.min(1, dt*6));
    updateNpcShell(n);
    if(n.suction>0){
      n.suction=Math.max(0, n.suction-dt);
      for(let f of food)if(edible(n, f)&&dist(n, f)<size(n)*5.5){
        f.x=mix(f.x, n.x, Math.min(1, dt*6));
        f.z=mix(f.z, n.z, Math.min(1, dt*6));
      }
    }
    if(n.pendingShock){
      n.pendingShock=false;
      electricMutation(n);
    }
    n.guardCD=Math.max(0, n.guardCD-dt);
    n.alert=Math.max(0, n.alert-dt);
    n.signal=Math.max(0, n.signal-dt);
    for(let k of ["stun", "shock", "boost", "boostCD", "scan", "abilityCD", "abilityTime", "hidden", "rightCD", "phaseTime", "lightTime"])n[k]=Math.max(0, n[k]-dt);
    metabolism(n, dt);
    if(n.hp<=0)continue;
    if(n!==player){
      updatePersonality(n, dt);
      ai(n, dt);
    }
    if(n.hp>0)eat(n);
  }
  resolveCollisions();
  settleGrips(dt);
  contactSpikes();
  nativeContacts();
  updateToxinOrbs(dt);
  for(let f of abilityFX){
    if(f.kind!=='sonar'||!f.called)continue;
    let owner=mobs.find(n=>n.id===f.id&&n.hp>0);
    if(!owner)continue;
    let r=f.r*clamp((f.t+dt)/f.life, 0, 1);
    for(let n of mobs){
      if(n===owner||n===player||n.hp<=0||n.species!==owner.species||hostilePair(owner, n)||solitaryShark(n.species)||f.called.has(n.id)||dist(n, owner)>r)continue;
      f.called.add(n.id);
      n.sonarCaller=owner;
      n.sonarUntil=sim+sonarResponse(owner, n);
      n.ai=0;
    }
  }
  updateWaterRipples(dt);
  abilityFX=abilityFX.filter(f=>(f.t+=dt)<f.life);
  if(particles.length>950)particles.splice(0, particles.length-950);
  for(let i=mobs.length-1; i>=0; i--){
    let n=mobs[i];
    if(n.hp<=0){
      queueDeath(n);
      registerColossalDefeat(n);
      if(n.deathCause==='starvation')eco.starved++;
      else eco.killed++;
      if(n===player)beginDeathScene(n);
      mobs.splice(i, 1);
    }
  }
  updateDying(dt);
  if(!dead){
    replenishFood(dt);
    replenishPopulation(dt);
    updateAbyss(dt);
  }
  abyssSound(sim);
  for(let i=carcasses.length-1; i>=0; i--){
    let f=carcasses[i];
    f.x+=f.vx*dt;
    f.z+=f.vz*dt;
    f.vx*=Math.pow(.09, dt);
    f.vz*=Math.pow(.09, dt);
    f.age=(f.age||0)+dt;
    f.y=Math.max(.12, (f.y??.12)+(f.vy||0)*dt);
    f.vy=((f.vy||0)-dt*2.8)*Math.pow(.40, dt);
    if(f.y<=.12)f.vy=0;
    f.angle+=(f.spin||0)*dt;
    f.tilt=(f.tilt||0)+(f.roll||0)*dt;
    f.spin=(f.spin||0)*Math.pow(.11, dt);
    f.roll=(f.roll||0)*Math.pow(.11, dt);
    if((f.life-=dt)<=0)carcasses.splice(i, 1);
  }
  for(let i=pulses.length-1; i>=0; i--)if((pulses[i].life-=dt)<=0)pulses.splice(i, 1);
  updateFood(dt);
  for(let i=particles.length-1; i>=0; i--){
    let p=particles[i];
    p.life-=dt;
    p.x+=p.vx*dt;
    p.z+=p.vz*dt;
    p.y+=dt*.4;
    if(p.deathBlood){
      p.vx*=Math.pow(.25, dt);
      p.vz*=Math.pow(.25, dt);
    }
    if(p.life<=0)particles.splice(i, 1);
  }
  damageText=damageText.filter(d=>(d.life-=dt)>0);
  if(dead){
    updateDeathScene(dt);
  }
  else{
    cam.x=damp(cam.x,player.x,7,dt);
    cam.z=damp(cam.z,player.z,7,dt);
    let revealZoom=updateOceanReveal(dt);
    cam.zoom=damp(cam.zoom,playerCameraZoom(size(player))*(player.scan>0?1.85:1)*revealZoom,oceanReveal?5:3,dt);
  }
}
function color(m){
  let c=palettes[m.species].map(v=>mix(v, v*.62, m.g.camouflage/3));
  if(m.hidden>0)c=c.map(v=>v*.55);
  return c.map((v, i)=>clamp(v+m.g.hue*(i===0?.55: i===1?-.3: .4), .12, .98));
}
// Original species with a native pair of fins. Acquired fin levels strengthen that pair.
const nativeFinSpecies=new Set([2, 3, 10, 11, 12, 13, 14, 15, 16, 19, 20, 21, 22, 26, 27, 28, 31, 32, 33, 34]);
// ===== Barbatanas: um par lateral, uma cauda traseira =====
const sharedNativeFinSpecies=new Set([2,8,10,11,13,14,15,16,19,20,21,22,26,27,28,31,32,33,34]);
function usesNativeFin(m,k){
  return (k==='caudal'||k==='fins')&&sharedNativeFinSpecies.has(m.species);
}
function replacesOriginalFin(m,side){
  return ['caudal','fins'].some(k=>slotsFor(m.g,k).some(p=>Math.sin(p.phi)*side>0));
}
function nativeFinScale(m, side){
  let f=0;
  for(let k of ['caudal', 'fins'])if(usesNativeFin(m, k))for(let p of slotsFor(m.g, k))if((Math.sin(p.phi)>=0?1: -1)===side)f++;
  return 1+.26*(1-Math.exp(-f*.65));
}
function trilobiteLeg(m, t, slot, y, c){
  let ss=size(m), a=m.angle, side=Math.sin(slot.phi)>=0?1: -1, l=.94*ss*m.g.length, w=.67*ss*m.g.width, z=clamp(slot.t*surfaceSpan(m), -l*.90, l*.90), edge=0;
  for(let j=0; j<6; j++){
    let zz=(j-2.5)*l*.36, q=(z-zz)/(.39*ss);
    if(Math.abs(q)<1)edge=Math.max(edge, w*(1-Math.abs(j-2.5)*.11)*Math.sqrt(1-q*q));
  }
  edge=Math.max(edge, .15*ss);
  let phase=(t*(m.boost>0?13: 5.6)+m.id*.73)-z/ss*2.8, lk=1-clamp((m.shellAnim||0)/.3, 0, 1), stroke=Math.sin(phase), lift=(.5+.5*Math.cos(phase))*.11*ss*lk, reach=(.47+.07*Math.cos(phase))*ss*lk, root=[side*(edge-.055*ss), -.10*ss, z], joint=[side*(edge+reach*.49), -.12*ss+lift, z+stroke*.17*ss], tip=[side*(edge+reach), -.13*ss+lift*.65, z+stroke*.35*ss-.10*ss];
  let tint=c.map(v=>Math.min(1, v*.75+.24));
  function seg(p, q, r){
    let d=q.map((v, i)=>v-p[i]), mid=p.map((v, i)=>(v+q[i])/2), p0=localWorld(m, mid[0], mid[2]), ang=Math.atan2(d[0], d[2]), ll=Math.hypot(...d);
    draw(meshes.small, p0.x, y+mid[1], p0.z, r, .085*ss, ll*.67, tint, a+ang, 0, Math.atan2(-d[1], Math.hypot(d[0], d[2])));
  }
  seg(root, joint, .105*ss);
  seg(joint, tip, .095*ss);
}
// Barbatana lateral original do peixe de recife e do baiacu.
// O modelo, cor, dimensões e remada são compartilhados com a adaptação instalável.
function drawOriginalFishFin(m, t, side, y, c, slot=null, scale=1){
  const s=size(m), a=m.angle, inflate=inflateAmount(m);
  const w=s*.67*m.g.width*(1+.55*inflate), l=s*.94*m.g.length*(1+.45*inflate);
  let x=side*w*.42, z=-l*.12;
  if(slot){
    const span=surfaceSpan(m);
    const ref=sectionAt(m, -l*.12/span, slot.phi, t);
    const p=spikeMountPoint(m, slot, t);
    // Mantém a mesma inserção no corpo que a barbatana original.
    x=side*Math.min(w*.75,Math.abs(p.x)*w*.42/Math.max(.001, Math.abs(ref.x)));
    z=p.z;
  }
  const pos=localWorld(m,x,z);
  draw(meshes.fin,pos.x,y-.04*s,pos.z,side*w*1.55*scale,.17*s,l*.95,c.map(v=>v*.53),a+side*Math.sin(t*3+m.id)*.18);
}
function renderBaseCreature(m, t, toothSlot=null, toothLevel=0){
  const s=size(m), a=m.angle, g=m.g, c=m.flash>0?[1, .72, .62]: color(m), w=s*.67*g.width*(g.inflate&&m.guard>0?1+.55*Math.min(1, m.guard*3, Math.max(0, (2.8-m.guard)*7)): 1), l=s*.94*g.length*(g.inflate&&m.guard>0?1+.45*Math.min(1, m.guard*3, Math.max(0, (2.8-m.guard)*7)): 1), y=(m.depth||0)+.65*s+Math.sin(t*2+m.id)*.065*s;
  const F=(x, z)=>[m.x+Math.cos(a)*x+Math.sin(a)*z, m.z-Math.sin(a)*x+Math.cos(a)*z];
  function part(x, h, z, sx, sy, sz, col, ang=0, md=0, which=meshes.ball, tilt=0){
    let p=F(x, z);
    draw(which, p[0], y+h, p[1], sx, sy, sz, col, a+ang, md, tilt);
  }
  function nativeTail(rear, h, stemLen, stemW, stemH, tailW, tailH, tailLen, sway, skin, fin, meshType=meshes.tail){
    // Sem pedúnculo/bolinha: a cauda nasce direto no corpo e balança a partir da raiz (dentro do corpo).
    if(meshType===meshes.sharkTail){
      part(0, h, rear+stemLen*.25, tailW*1.14, tailH, tailLen*1.13+stemLen*.55, fin, sway, 0, meshType);
      return;
    }
    part(0, h, rear+stemLen*.33, tailW*1.14, tailH, tailLen*1.13+stemLen*.80, fin, sway, 0, meshType);
  }
  function finScale(side){
    return side<0?(m.nativeFinLeft||1): (m.nativeFinRight||1);
  }
  function mouthPart(...args){
    const spec=mouthMeshSpec(m,t);
    if(spec){
      const [cy,cz,rx,ry,rz,kind]=spec;
      args[0]=0; args[1]=cy*s; args[2]=cz*s;
      args[3]=rx*s; args[4]=ry*s; args[5]=rz*s; args[9]=meshes[kind];
    }
    if(toothSlot)setToothPaint(m, t, toothSlot, toothLevel);
    part(...args);
    if(toothSlot)gl.uniform1f(loc.uToothCount, 0);
  }
  const darker=c.map(x=>x*.53), lighter=c.map(x=>Math.min(1, x*.75+.24));
  if(m===player&&mode==='play'){
    if(m.scan>0)draw(meshes.ring, m.x, .02, m.z, s*2.2+Math.sin(t*3)*.3, .025, s*2.2+Math.sin(t*3)*.3, [.30, .65, .72], 0, 1);
  }
  if(m.shock>0||m.stun>0){
    for(let i=0; i<8; i++){
      let q=i*TAU/8+t*9;
      part(Math.sin(q)*w*1.15, .3*s, Math.cos(q)*l*1.1, .035*s, .04*s, .30*s, [.27, .8, 1], q, 1, meshes.small);
    }
  }
  /* 1.2.3: o dash não solta mais partículas azuis do corpo; a água do mar é que vibra (shader de pós-processamento). */
  /* Jet genes modify thrust without adding artificial exhaust appendages. */
  if(g.electric){
    for(let i=0; i<5; i++)part(Math.sin(i*2.4)*w*.62, .42*s, Math.cos(i*2.4)*l*.52, .09*s, .07*s, .14*s, [.18, .64, .92], 0, 1, meshes.small);
  }
  if(g.sonar){
    for(let sign of [-1, 1])part(sign*w*.68, .36*s, l*.65, .18*s, .13*s, .27*s, [.29, .82, .73], sign*.4, 0, meshes.fish);
  }
  if(g.vision){
    for(let sign of [-1, 1])part(sign*w*.5, .37*s, l*.62, .22*s, .13*s, .19*s, [.20, .33, .42]);
  }
  if(g.armor){
    for(let i=0; i<3+g.armor; i++)part(0, .48*s, l*(.65-i*.28), w*.83, .12*s, l*.18, m.guard>0?[.73, .82, .78]: [.32, .43, .42], 0, 0, meshes.organic);
  }
  if(g.inflate&&m.species!==12){
    let p=m.guard>0?1.65: 1;
    part(0, .04*s, 0, w*p, .50*s*p, l*.86*p, c, 0, 0, meshes.puffer);
  }
  if(m.species===26){
    // Giant squid: one mantle, 8 arms and exactly 2 long feeding tentacles.
    let dark=[.18, .055, .09], mantle=[.39, .15, .19], edge=[.25, .09, .12], jc=mix(Math.sin(t*2.1+m.id), -1, clamp((m.boost||0)*1.6, 0, 1)), pulse=1+.06*jc, arm=1-.22*jc, sprd=1-.38*Math.max(0, -jc)+.18*Math.max(0, jc);
    part(0, .05*s, -.62*s, .48*s*pulse, .49*s, 1.55*s, mantle, 0, 0, meshes.organic);
    mouthPart(0, -.015*s, .50*s, .43*s, .38*s, .55*s, dark, 0, 0, meshes.puffer);
    for(let side of [-1, 1]){
      part(side*.29*s, -.01*s, -1.28*s, side*.55*s*finScale(side), .10*s, .75*s, edge, side*Math.sin(t*2.1+m.id-.9)*.30, 0, meshes.fin);
      part(side*.34*s, .13*s, .65*s, .19*s, .18*s, .19*s, [.13, .07, .07]);
      part(side*.39*s, .16*s, .69*s, .147*s, .15*s, .15*s, [.005, .008, .011]);
      part(side*.42*s, .20*s, .73*s, .028*s, .028*s, .028*s, [.36, .41, .38], 0, 1, meshes.small);
    }
    for(let i=0; i<10; i++){
      let long=i===0||i===9, spread=(i-4.5)/4.5, len=long?2.85: 1.4+(1-Math.abs(spread))*.32, px=spread*.31*s, pz=.78*s, py=-.12*s;
      for(let j=1; j<=12; j++){
        let f=j/12, xx=s*(spread*(.31+.77*f)*sprd+.25*Math.sin(t*1.65-j*.56+i*.74)*f), zz=s*(.78+len*arm*f), yy=s*(-.12-.18*f+.19*Math.sin(t*1.3-j*.45+i)*f);
        if(long&&m.gripTarget?.hp>0){
          let v=m.gripTarget, dx=v.x-m.x, dz=v.z-m.z, ca=Math.cos(m.angle), sa=Math.sin(m.angle), tx=ca*dx-sa*dz, tz=sa*dx+ca*dz;
          xx=mix(xx, tx+spread*size(v)*.38, f);
          zz=mix(zz, tz, f);
        }
        let r=s*(long?.075: .115)*(1-.84*f), ll=Math.hypot(xx-px, zz-pz, yy-py);
        part((xx+px)/2, (yy+py)/2, (zz+pz)/2, r, r*.83, ll*.68, edge, Math.atan2(xx-px, zz-pz), 0, meshes.small, Math.atan2(py-yy, Math.hypot(xx-px, zz-pz)));
        if(j>2&&j<10&&j%2===0&&!long)part(xx, -.02*s+yy, zz, r*.56, r*.27, r*.56, [.44, .22, .23], 0, 0, meshes.small);
        px=xx;
        pz=zz;
        py=yy;
      }
      if(long)part(px, py, pz, .105*s, .065*s, .22*s, mantle, spread*.3, 0, meshes.organic);
    }
    return;
  }
  if(m.species===27){
    // Megalodon: massive dark fusiform body, broad scarred head, bloody eyes.
    let skin=[.135, .19, .21], back=[.065, .10, .13], belly=[.33, .34, .31], flap=Math.sin(t*(m.chargeTime>0?8: 4.3)+m.id);
    part(0, .02*s, -.20*s, .67*s, .68*s, 1.78*s, skin, 0, 3, meshes.shark);
    part(0, -.23*s, .08*s, .47*s, .23*s, 1.15*s, belly, 0, 0, meshes.organic);
    mouthPart(0, .005*s, .85*s, .56*s, .43*s, .79*s, skin, 0, 3, meshes.puffer);
    part(0, -.31*s, .76*s, .38*s, .105*s, .53*s, belly, 0, 0, meshes.organic);
    for(let side of [-1, 1]){
      part(side*.455*s, .215*s, .97*s, .115*s, .105*s, .12*s, [.014, .008, .012], 0, 0, meshes.ball);
      part(side*.505*s, .248*s, 1.008*s, .064*s, .067*s, .077*s, [.76, .065, .06], 0, 1, meshes.ball);
      part(side*.531*s, .270*s, 1.031*s, .025*s, .041*s, .028*s, [.007, .004, .007], 0, 0, meshes.small);
      part(side*.428*s, .307*s, .95*s, .14*s, .057*s, .18*s, back, side*.23, 0, meshes.organic);
      for(let i=0; i<5; i++)part(side*(.50-.016*i)*s, -.065*s, (.54-i*.135)*s, .018*s, .19*s, .031*s, back, side*.10, 0, meshes.small, .20);
      part(side*.47*s, -.10*s, -.12*s, side*1.03*s*finScale(side), .13*s, .91*s, back, side*.28, 0, meshes.fin);
    }
    part(0, .51*s, -.27*s, .14*s, .87*s, .60*s, back, 0, 0, meshes.fin, 1.2);
    nativeTail(-1.98*s, .04*s, .49*s, .23*s, .24*s, .20*s, .93*s, .94*s, flap*.36, skin, back, meshes.sharkTail);
    return;
  }
  if(m.species===28){
    // Goblin shark: thin blade-like rostrum, black eyes and low protrusible natural jaw.
    let skin=[.46, .32, .32], shade=[.28, .16, .19], fin=[.26, .20, .24], sw=Math.sin(t*2.6+m.id);
    part(0, .02*s, -.22*s, .37*s, .40*s, 1.38*s, skin, 0, 0, meshes.shark);
    part(0, .02*s, -1.29*s, .165*s, .17*s, .43*s, skin, 0, 0, meshes.organic);
    part(0, .08*s, .71*s, .30*s, .27*s, .55*s, skin, 0, 0, meshes.organic);
    part(0, .14*s, 1.15*s, .17*s, .085*s, .67*s, skin, 0, 0, meshes.organic, -.06);
    let jaw=(m.jawAnim>0?Math.sin(PI*clamp(m.jawAnim/.7, 0, 1))*.72: 0)*s;
    mouthPart(0, -.19*s, .89*s+jaw, .26*s, .095*s, .34*s, [.032, .012, .021], 0, 0, meshes.ball);
    part(0, -.29*s, .83*s+jaw, .25*s, .075*s, .31*s, shade, 0, 0, meshes.organic);
    if(jaw>.01)part(0, -.19*s, .74*s+jaw*.5, .19*s, .10*s, .30*s+jaw*.50, shade, 0, 0, meshes.organic);
    for(let side of [-1, 1]){
      part(side*.265*s, .14*s, .73*s, .096*s, .090*s, .096*s, [.004, .004, .007], 0, 0, meshes.small);
      for(let j=0; j<5; j++)part(side*.32*s, -.035*s, (.45-j*.105)*s, .018*s, .12*s, .023*s, shade, 0, 0, meshes.small);
      part(side*.30*s, -.08*s, -.20*s, side*.67*s*finScale(side), .09*s, .69*s, fin, side*.24, 0, meshes.fin);
    }
    part(0, .30*s, -.52*s, .075*s, .35*s, .37*s, fin, 0, 0, meshes.fin, 1.2);
    nativeTail(-1.60*s, .02*s, .32*s, .15*s, .16*s, .10*s, .54*s, .77*s, sw*.27, skin, fin, meshes.sharkTail);
    return;
  }
  if(m.species===29){
    const cry=m.krCry||0, jaw=clamp(m.krJaw||0,0,1), grips=m.krGrips||[], ca=Math.cos(m.angle), sa=Math.sin(m.angle);
    const breathe=1+.018*Math.sin(t*1.3), flare=1+.07*cry+.018*cry*Math.sin(t*15);
    mouthPart(0, .12*s, -.35*s, .67*s*breathe*flare, .60*s*breathe*flare, 1.08*s*(1+.03*cry), c, 0, 0, meshes.puffer);
    // Boca na ponta da cabeça: abre no grito e ao mastigar.
    part(0, -.02*s, .69*s, .17*s*(1+.55*jaw), .045*s+.10*s*jaw, .15*s*(1+.35*jaw), [.035, .012, .02], 0, 0, meshes.ball);
    part(0, .01*s, .77*s+.04*s*jaw, .075*s, .04*s, .09*s, [.66, .56, .38], 0, 0, meshes.small);
    const N=14, PI2=Math.PI;
    for(let i=0; i<8; i++){
      const a=i*TAU/8, g=grips.find(q=>q.slot===i&&q.v&&q.v.hp>0);
      const rx=Math.sin(a)*.48*s, rz=Math.cos(a)*.48*s, ry=-.08*s;
      let T=null, e=0;
      if(g){
        const dx=g.v.x-m.x, dz=g.v.z-m.z;
        T=[ca*dx-sa*dz, (.65*size(g.v)-.65*s)*.85, sa*dx+ca*dz];
        e=Math.min(1, g.ext||0);
        e=e*e*(3-2*e);
      }
      const pts=[[rx, ry, rz]];
      for(let j=1; j<=N; j++){
        const f=j/N;
        // Pose de repouso: onda lenta + onda rápida viajando pela ponta; no grito abre e vibra.
        const q=a+.24*Math.sin(t*.9+f*4.4+i)*(.6+f)*(1-.4*cry)+.10*f*Math.sin(t*2.1-f*5+i*1.3)+cry*.05*f*Math.sin(t*16-f*9+i);
        const rr=(.48+2.31*f)*s*(1+.10*cry)*(1-.10*f*f*Math.sin(t*.6+i));
        let px=Math.sin(q)*rr, pz=Math.cos(q)*rr, py=-.08*s+.13*s*Math.sin(f*7.7+t+i)*(1-.5*cry)+.22*s*cry*f*f;
        if(T){
          // O tentáculo estica a partir da raiz (a ponta chega por último) e contorna até a presa.
          const ef=clamp(e*1.5-f*.5, 0, 1), sm=ef*ef*(3-2*ef);
          const dl=Math.hypot(T[0]-rx, T[2]-rz)||1, nx=-(T[2]-rz)/dl, nz=(T[0]-rx)/dl;
          const bend=s*.42*Math.sin(t*1.7+i*1.1)*clamp(dl/(2.2*s), .25, 1);
          const cx=(rx+T[0])/2+nx*bend, cz=(rz+T[2])/2+nz*bend, cy=(ry+T[1])/2+.30*s, u=1-f;
          let bx=u*u*rx+2*u*f*cx+f*f*T[0], bz=u*u*rz+2*u*f*cz+f*f*T[2], by=u*u*ry+2*u*f*cy+f*f*T[1];
          const wv=s*.09*Math.sin(t*5-f*9+i)*Math.sin(PI2*f)*(g.state==='chew'?.4:1);
          bx+=nx*wv;
          bz+=nz*wv;
          px=mix(px, bx, sm);
          pz=mix(pz, bz, sm);
          py=mix(py, by, sm);
        }
        pts.push([px, py, pz]);
      }
      const squeeze=g&&g.state!=='reel'?1:0;
      for(let j=1; j<=N; j++){
        const f=j/N, p0=pts[j-1], p1=pts[j], dx=p1[0]-p0[0], dz=p1[2]-p0[2];
        const w=s*(.165*Math.pow(1-f, .9)+.03)*(1+.18*squeeze*Math.sin(t*10+i-f*4));
        const len=Math.max(Math.hypot(dx, dz)*.72, w*.9);
        const col=c.map((v, k)=>mix(v, darker[k], f*.55));
        part((p0[0]+p1[0])/2, (p0[1]+p1[1])/2, (p0[2]+p1[2])/2, w, w*.7, len, col, Math.atan2(dx, dz), 0, meshes.small);
        if(j%3===1&&f>.18&&f<.9)part(p1[0], p1[1]-w*.35, p1[2], w*.34, w*.2, w*.34, [.80, .68, .62], 0, 0, meshes.small);
      }
    }
    for(let side of [-1, 1]){
      part(side*.40*s, .20*s, .47*s, .12*s, .10*s, .12*s, [.62, .22, .15], 0, 1, meshes.small);
      part(side*.40*s, .22*s, .53*s, .054*s, .054*s, .054*s, [.02, .005, .009], 0, 0, meshes.small);
    }
    return;
  }
  if(m.species>=30){
    let sp=m.species, sw=Math.sin(t*5+m.id), p=palettes[sp], eye=(x, h, z)=>{
      part(x, h, z, .055*s, .05*s, .06*s, [.025, .055, .07], 0, 0, meshes.small);
    };
    if(sp===30){
      for(let j=0; j<5; j++){
        let z=(j-2)*.30*s;
        (j===4?mouthPart: part)(sw*.06*s, .02*s, z, .34*s, .30*s, .25*s, p, 0, 1, meshes.bell);
        part(0, .02*s, z, .22*s, .20*s, .18*s, [.13, .33, .39]);
        part(0, .18*s, z, .08*s, .055*s, .12*s, [.34, .76, .76], 0, 1, meshes.small);
      }
    }
    else if(sp===31||sp===33||sp===34){
      let tall=sp===34?.73: sp===31?.64: .48;
      part(0, 0, 0, (sp===33?.49: .30)*s, tall*s, .98*s, c, 0, 0, meshes.puffer);
      if(sp!==33)(mouthPart)(0, -.05*s, .74*s, .16*s, .14*s, .27*s, lighter);
      else (mouthPart)(0, -.05*s, .78*s, .20*s, .19*s, .21*s, lighter);
      for(let side of [-1, 1]){
        eye(side*.24*s, .27*s, .50*s);
        part(side*.26*s, -.04*s, .03*s, side*.42*s*finScale(side), .11*s, .42*s, lighter, side*sw*.4, 0, meshes.fin);
        for(let j=0; j<4; j++)part(side*.25*s, .15*s, (j-1.5)*.28*s, .025*s, .23*s, .08*s, sp===34?[.69, .66, .22]: darker, 0, 0, meshes.small);
      }
      part(0, .30*s, -.17*s, .09*s, .47*s, .68*s, lighter, 0, 0, meshes.fin, 1.15);
      nativeTail(-.98*s, 0, .17*s, .105*s, .14*s, (sp===33?.39: sp===34?.38: .43)*s, .16*s, (sp===34?.40: .47)*s, sw*.28, c, darker);
    }
    else if(sp===32){
      mouthPart(0, 0, 0, .19*s, .25*s, .61*s, c, 0, 0, meshes.organic);
      for(let side of [-1, 1]){
        part(side*.18*s, sw*.13*s, 0, side*.92*s*finScale(side), .17*s, .66*s, lighter, side*(.45+sw*.65), 0, meshes.fin);
        eye(side*.12*s, .13*s, .40*s);
      }
    }
    else if(sp===35){
      mouthPart(0, .10*s, 0, .66*s*(1+.12*sw), .43*s, .66*s*(1+.12*sw), c, 0, 0, meshes.bell);
      for(let j=0; j<9; j++){
        let a=j*TAU/9;
        for(let k=0; k<4; k++)part(Math.sin(a)*(.32+k*.045)*s, -(.04+k*.14)*s, Math.cos(a)*(.32+k*.045)*s, .04*s, .11*s, .045*s, lighter, sw*.2, 0, meshes.small);
      }
    }
    else if(sp===36){
      mouthPart(0, 0, 0, .49*s, .40*s, .75*s, c, 0, 0, meshes.puffer);
      for(let j=0; j<8; j++){
        let a=j*TAU/8;
        for(let k=0; k<6; k++){
          let z=(k-2.5)*.20*s, r=Math.sqrt(1-(z/.8/s)**2);
          part(Math.sin(a)*.43*s*r, Math.cos(a)*.36*s*r, z, .035*s, .035*s, .07*s, [.37+.23*Math.sin(t*2-k), .58, .78], 0, 1, meshes.small);
        }
      }
    }
    else{
      mouthPart(0, 0, 0, .32*s, .20*s, .32*s, c);
      for(let j=0; j<5; j++){
        let a=j*TAU/5;
        for(let k=1; k<=4; k++){
          let r=(.19+k*.13)*s;
          part(Math.sin(a)*r, Math.sin(t*5+k)*.06*s, Math.cos(a)*r, .105*s*(1-k*.14), .065*s, .15*s, lighter, a, 0, meshes.organic);
        }
      }
    }
    return;
  }
  if(m.species>=16){
    let sp=m.species, flap=Math.sin(t*5+m.id);
    const eye=(x, h, z, r=.085)=>{
      part(x, h, z, r*s, r*s, r*s, [.53, .66, .53], 0, 0, meshes.small);
      part(x*1.03, h+.025*s, z+.018*s, r*s*.57, r*s*.57, r*s*.57, [.008, .014, .022], 0, 0, meshes.small);
    };
    if(sp===16){
      // upright seahorse, curled tail and horse-like snout
      part(0, 0, -.10*s, .23*s, .59*s, .36*s, c, 0, 0, meshes.organic, .9);
      part(0, .47*s, .18*s, .22*s, .24*s, .35*s, c, .0);
      mouthPart(0, .40*s, .51*s, .095*s, .095*s, .29*s, lighter, 0, 0, meshes.organic);
      for(let side of [-1, 1]){
        eye(side*.17*s, .50*s, .23*s);
        part(side*.20*s, .13*s, -.03*s, side*.33*s*finScale(side), .065*s, .35*s, lighter, side*flap*.5, 0, meshes.fin);
      }
      for(let i=0; i<10; i++){
        let a=i*.48, rr=s*(.31-i*.018);
        part(Math.sin(a)*rr, -.18*s-i*.045*s, -.34*s-Math.cos(a)*rr, .09*s, .085*s, .16*s, c, a, 0, meshes.ball);
      }
    }
    else if(sp===17){
      // coiled nautilus with exposed head and tendrils
      part(0, .02*s, -.12*s, .60*s, .48*s, .68*s, c);
      for(let i=0; i<13; i++){
        let a=i*.52, rr=s*(.47-i*.028);
        part(Math.sin(a)*rr, .28*s, -.12*s+Math.cos(a)*rr, .11*s, .10*s, .20*s, i%2?darker: lighter, a, 0, meshes.small);
      }
      mouthPart(0, -.12*s, .53*s, .32*s, .22*s, .29*s, darker);
      for(let i=0; i<7; i++){
        let a=(i-3)*.25;
        part(Math.sin(a)*.35*s, -.17*s, .68*s, .047*s, .045*s, .43*s, lighter, a+flap*.10, 0, meshes.organic);
      }
      eye(.24*s, .04*s, .54*s);
      eye(-.24*s, .04*s, .54*s);
    }
    else if(sp===18||sp===25){
      // octopus and flower-like anemone
      mouthPart(0, .11*s, 0, (sp===18?.47: .55)*s, .46*s, .54*s, c);
      let arms=sp===18?(m.octopusSlots?.length||8): 12;
      for(let i=0; i<arms; i++){
        let slot=m.octopusSlots?.[i], a=slot?Math.atan2(Math.sin(slot.phi)*Math.sqrt(Math.max(.02, 1-slot.t*slot.t)), slot.t): i*TAU/arms, px=Math.sin(a)*.34*s, pz=Math.cos(a)*.34*s;
        let segments=sp===18?7: 5;
        for(let j=1; j<=segments; j++){
          let f=j/segments, r=(.35+f*(sp===18?1.10: .90))*s, bend=(sp===18?.17: .10)*Math.sin(t*2.7-j*.67+i*.8)*f, xx=Math.sin(a+bend)*r, zz=Math.cos(a+bend)*r;
          if(sp===18&&m.gripTarget?.hp>0){
            let v=m.gripTarget, dx=v.x-m.x, dz=v.z-m.z, ca=Math.cos(m.angle), sa=Math.sin(m.angle), cx=ca*dx-sa*dz, cz=sa*dx+ca*dz, q=i*TAU/arms+j*.35, rad=size(v)*(.5+.3*f);
            xx=mix(px, cx+Math.sin(q)*rad, f);
            zz=mix(pz, cz+Math.cos(q)*rad, f);
          }
          part((px+xx)/2, (sp===25?.20: .0)*s+Math.sin(j*.7+t*2+i)*.08*s, (pz+zz)/2, (.12-.09*f)*s, (.10-.063*f)*s, Math.hypot(xx-px, zz-pz)*.72, i%2?c: lighter, Math.atan2(xx-px, zz-pz), 0, meshes.small);
          px=xx;
          pz=zz;
        }
      }
      if(sp===18){
        eye(-.28*s, .23*s, .30*s, .13);
        eye(.28*s, .23*s, .30*s, .13);
      }
      else part(0, .45*s, 0, .20*s, .10*s, .20*s, darker);
    }
    else if(sp===19){
      // squat anglerfish: broad jaw and glowing lure
      part(0, .03*s, 0, .53*s, .58*s, .96*s, c, 0, 0, meshes.puffer);
      part(0, -.18*s, .70*s, .43*s, .23*s, .34*s, darker);
      mouthPart(0, -.08*s, .88*s, .39*s, .12*s, .19*s, [.035, .009, .016]);
      if(!toothSlot)for(let j=-3; j<=3; j++)part(j*.09*s, .02*s, .91*s, .035*s, .15*s, .035*s, [.78, .73, .53], 0, 0, meshes.cone, PI);
      for(let side of [-1, 1]){
        eye(side*.40*s, .35*s, .43*s, .105);
        part(side*.42*s, -.1*s, -.15*s, side*.56*s*finScale(side), .12*s, .50*s, lighter, side*flap*.28, 0, meshes.fin);
      }
      nativeTail(-.96*s, 0, .16*s, .12*s, .13*s, .48*s, .10*s, .62*s, flap*.25, c, darker);
      /* The natural lure is rendered by the same single-organ system. */
    }
    else if(sp===20){
      // hammerhead with distinct cephalofoil
      part(0, 0, -.12*s, .39*s, .40*s, 1.40*s, c, 0, 0, meshes.shark);
      mouthPart(0, .01*s, .93*s, .93*s, .22*s, .35*s, c);
      for(let side of [-1, 1]){
        eye(side*.86*s, .12*s, .97*s, .10);
        part(side*.28*s, -.06*s, -.12*s, side*.88*s*finScale(side), .10*s, .87*s, darker, side*flap*.12, 0, meshes.fin);
      }
      part(0, .25*s, -.22*s, .12*s, .66*s, .54*s, darker, 0, 0, meshes.fin, 1.0);
      nativeTail(-1.52*s, 0, .30*s, .14*s, .19*s, .40*s, .17*s, .75*s, flap*.27, c, darker);
    }
    else if(sp===21){
      // flatfish, both eyes on top, ribbon fins
      part(0, -.08*s, 0, .75*s, .19*s, 1.10*s, c, 0, 0, meshes.puffer);
      for(let side of [-1, 1])for(let j=0; j<7; j++)part(side*.62*s, -.10*s, (j-3)*.24*s, side*.27*s*finScale(side), .065*s, .23*s, lighter, side*(.2+Math.sin(t*8+j)*.34), 0, meshes.fin);
      eye(.18*s, .13*s, .42*s);
      eye(.34*s, .12*s, .31*s);
      nativeTail(-1.10*s, -.08*s, .14*s, .13*s, .07*s, .42*s, .07*s, .47*s, flap*.2, c, darker);
    }
    else if(sp===22){
      // lionfish: fan-shaped striped fins and long dorsal rays
      part(0, 0, 0, .41*s, .52*s, .93*s, c, 0, 0, meshes.organic);
      for(let side of [-1, 1]){
        eye(side*.33*s, .22*s, .54*s);
        for(let j=0; j<7; j++)part(side*.36*s, .02*s, -.20*s+j*.04*s, side*(.68+j*.07)*s*finScale(side), .08*s, .48*s, j%2?darker: lighter, side*(j*.16-.5+flap*.13), 0, meshes.fin);
      }
      for(let j=0; j<8; j++)part(0, .38*s, (j-3.5)*.17*s, .035*s, .33*s, .035*s, lighter, 0, 0, meshes.cone, .55);
      nativeTail(-.93*s, 0, .16*s, .12*s, .13*s, .56*s, .15*s, .56*s, flap*.24, c, darker);
    }
    else if(sp===23){
      // ribbonfish: sinuous elongated spine, red crest
      for(let i=0; i<14; i++){
        let f=i/13, x=Math.sin(t*(m.tailAnim>0?13: 3.8)-i*.51)*(m.tailAnim>0?.48: .18)*s*f, z=(.70-i*.17)*s;
        (i===0?mouthPart: part)(x, 0, z, .19*s*(1-.60*f), .27*s*(1-.56*f), .24*s, c, 0, 0, meshes.small);
        part(x, .25*s*(1-f), z, .055*s, .16*s*(1-f)+.02, .17*s, [.54, .20, .20], 0, 0, meshes.small);
      }
      eye(.15*s, .11*s, .72*s);
      eye(-.15*s, .11*s, .72*s);
    }
    else if(sp===24){
      // isopod: overlapping armored segments and many legs
      for(let j=0; j<8; j++){
        let z=(j-3.5)*.25*s, r=(1-Math.abs(j-3.5)*.095);
        (j===7?mouthPart: part)(0, 0, z, .57*s*r, .32*s*r, .25*s, j%2?c: lighter);
        for(let side of [-1, 1])part(side*.54*s*r, -.14*s, z, side*.30*s, .08*s, .12*s, darker, side*Math.sin(t*8+j)*.6, 0, meshes.organic);
      }
      for(let side of [-1, 1]){
        eye(side*.30*s, .17*s, .85*s);
        part(side*.23*s, .10*s, 1.0*s, .035*s, .035*s, .44*s, lighter, side*.33, 0, meshes.organic);
      }
    }
    return;
  }
  if(m.species===11){
    let flap=Math.sin(t*3.5+m.id);
    mouthPart(0, -.02*s, 0, .67*s, .19*s, .90*s, c, 0, 0, meshes.puffer);
    for(let side of [-1, 1]){
      part(side*.38*s, flap*.08*s, -.06*s, side*1.35*s*finScale(side), .14*s, 1.02*s, lighter, side*flap*.18, 0, meshes.fin);
      part(side*.25*s, .14*s, .49*s, .09*s, .07*s, .09*s, [.05, .08, .10], 0, 0, meshes.small);
    }
    let px=0, pz=-.72*s;
    for(let j=1; j<=9; j++){
      let f=j/9, xx=Math.sin(t*(m.tailAnim>0?14: 3)-j*.45)*(m.tailAnim>0?.70: .20)*s*f, zz=(-.72-1.40*f)*s;
      part((xx+px)/2, -.04*s, (zz+pz)/2, .095*s*(1-.82*f), .063*s*(1-.65*f), Math.hypot(xx-px, zz-pz)*.68, darker, Math.atan2(xx-px, zz-pz), 0, meshes.small);
      px=xx;
      pz=zz;
    }
    return;
  }
  if([2, 3, 10, 11, 12, 13, 14].includes(m.species)){
    let ray=m.species===11||m.species===13, shark=m.species===10, puffer=m.species===12;
    mouthPart(0, 0, 0, w*(ray?1.2: puffer?1.0: .70), s*(ray?.19: puffer?.57: .42)*g.body*(puffer&&m.guard>0?1.5: 1), l*(puffer?.94: 1.42), c, 0, 0, puffer?meshes.puffer: shark?meshes.shark: meshes.organic);
    if(m.species===3){
      for(let j=0; j<4; j++)for(let sd of [-1, 1])part(sd*w*.48, .13*s, (j-1.5)*l*.32, .035*s, .24*s, .095*s, [.68, .57, .22], 0, 0, meshes.small);
    }
    part(0, -.21*s, l*.06, w*.57, .105*s, l*.88, lighter, 0, 0, meshes.fish);
    for(let side of [-1, 1]){
      if([3,12].includes(m.species)){
        if(!m.lineage&&!m.replacementFinSides?.includes(side))drawOriginalFishFin(m,t,side,y,c,null,finScale(side));
      }else part(side*w*.42, -.04*s, -l*.12, side*w*(ray?2.6: 1.55)*finScale(side), .17*s, l*.95, darker, side*Math.sin(t*3+m.id)*.18, 0, meshes.fin);
      part(side*w*.49, .20*s, l*.84, .115*s*g.eye, .10*s*g.eye, .12*s*g.eye, [.54, .48, .29], 0, 0, meshes.ball);
      part(side*w*.52, .23*s, l*.88, .071*s*g.eye, .072*s*g.eye, .074*s*g.eye, [.009, .019, .025], 0, 0, meshes.ball);
      for(let i=0; i<4; i++)part(side*w*.65, .04*s, l*(.4-i*.105), .025*s, .16*s, .035*s, darker, 0, 0, meshes.small);
    }
    let sway=Math.sin(t*4+m.id)*.25;
    nativeTail(-l*(puffer?.94: 1.42), 0, l*(puffer?.22: .30), w*(puffer?.20: .25), .16*s, w*(puffer?.68: 1.03), .15*s, l*(puffer?.51: .74)*g.tail, sway, c, darker);
    part(0, .25*s, -l*.12, w*.10, .64*s*(.85+g.crest*.5), l*.58, darker, 0, 0, meshes.fin, 1.0);
    if(!toothSlot)part(0, .10*s, l*.87, w*.22, .05*s, .08*s, darker);
    if(g.shell)for(let i=0; i<g.shell+2; i++)part(0, .34*s, l*(.5-i*.3), w*.65, .10*s, l*.16, lighter);
    return;
  }
  if(m.species===15){
    let jc=mix(Math.sin(t*2.4+m.id), -1, clamp((m.boost||0)*1.6, 0, 1)), arm=1-.2*jc, sprd=1-.4*Math.max(0, -jc)+.2*Math.max(0, jc);
    mouthPart(0, 0, -l*.25, w*.72*(1+.06*jc), .44*s, l*1.25, c, 0, 0, meshes.organic);
    for(let sign of [-1, 1]){
      part(sign*w*.52, .02*s, -l*.72, sign*w*.9*finScale(sign), .13*s, l*.65, lighter, sign*Math.sin(t*2.4+m.id-.9)*.28, 0, meshes.fin);
      part(sign*w*.55, .24*s, l*.52, .13*s, .13*s, .13*s, [.05, .12, .16]);
    }
    for(let i=0; i<8; i++){
      let px=(i-3.5)*w*.18, pz=l*.52;
      for(let j=0; j<7; j++){
        let nx=(i-3.5)*w*(.18+j*.037)*sprd+Math.sin(t*3.2+j*.6+i)*.16*s*(.5+.5*Math.min(1, j/4)), nz=l*(.65+j*.19*arm);
        part((px+nx)/2, -.08*s, (pz+nz)/2, .055*s*(1-j*.09), .07*s, Math.hypot(nx-px, nz-pz)*.75, lighter, Math.atan2(nx-px, nz-pz), 0, meshes.ball);
        px=nx;
        pz=nz;
      }
    }
    return;
  }
  if(m.species===5){
    let pulse=jellySwimPulse(m,t);
    mouthPart(0, -.10*s, 0, w*1.45*pulse, .62*s/pulse, w*1.45*pulse, c, 0, 0, meshes.bell);
    part(0, .03*s, 0, w*1.12, .19*s, w*1.12, darker, 0, 0, meshes.ball);
    // Os tentáculos são desenhados exclusivamente pelos encaixes do genoma.
    return;
  }
  else if(m.species===6){
    let prev=null;
    for(let i=0; i<14; i++){
      let f=i/13, z=(.82-1.95*f)*s*g.length, x=Math.sin(t*3.5-i*.48)*s*.19*f, r=s*(.21-.12*f);
      (i===0?mouthPart: part)(x, -.06*s, z, r, r*.70, .15*s*g.length, i%3===0?lighter: c, 0, 0, meshes.ball);
      if(prev)part((x+prev.x)/2, -.06*s, (z+prev.z)/2, r*.94, r*.63, Math.hypot(x-prev.x, z-prev.z)*.64, c, Math.atan2(x-prev.x, z-prev.z), 0, meshes.small);
      prev={
        x, z
      };
    }
    for(let side of [-1, 1])part(side*.115*s, .045*s, .82*s*g.length, .031*s, .03*s, .032*s, [.02, .04, .05], 0, 0, meshes.small);
    return;
  }
  else if(m.species===8){
    for(let i=0; i<10; i++){
      let r=w*.82*(1-i*.052);
      part(Math.sin(t*4-i*.6)*s*.25, -.06*s, -i*.31*s*g.length, r, r*.75, .29*s, c, 0, 0, meshes.small);
    }
  }
  else if(m.species===4||m.species===7){
    for(let j=0; j<6; j++){
      let z=(j-2.5)*l*.36;
      (j===5?mouthPart: part)(0, 0, z, w*(1-Math.abs(j-2.5)*.11), .36*s, .39*s, c);
      // Trilobita: os remos são desenhados pelos encaixes do genoma.
      if(m.species===7)for(let side of [-1, 1]){
        part(side*w*1.12, -.1*s, z, w*.64*g.limbs, .10*s, .11*s, lighter, side*(.3+Math.sin(t*6+j)*.36), 0, meshes.small);
      }
    }
    if(m.species===7)for(let side of [-1, 1]){
      let reach=m.abilityTime>0?.20*s*Math.sin(m.abilityTime*9): 0;
      part(side*w*1.2, 0, l*.95+reach, .25*s, .19*s, .45*s, c, side*.5);
      {
        let hf=m._hf||0, op=(1-(m._cl??.5))*.72+.03, px=side*w*(1.42-.95*hf), pz=l*(1.08+.1*hf)+reach;
        part(px, 0, pz, .19*s, .16*s, .19*s, lighter, side*(.4-1.3*hf));
        for(let q of [-1, 1]){
          let an=side*(.35-1.25*hf)+q*side*op, ln=.31*s;
          part(px+Math.sin(an)*ln*.92, .025*s*q, pz+Math.cos(an)*ln*.92, .08*s, .07*s, ln*.95, q>0?lighter: c.map(v=>v*.8), an, 0, meshes.organic);
        }
      }
    }
  }
  else if(m.species===9){
    part(0, 0, 0, w*1.25, .53*s, w*1.25, c);
  }
  else{
    mouthPart(0, 0, 0, w, .54*s*g.body, l, c, 0, 0, meshes.organic);
  }
  part(0, .39*s, -l*.15, w*.59, .17*s, l*.58, lighter);
  part(0, .46*s, -l*.22, w*.28, .11*s, l*.30, darker);
  if(g.shell){
    for(let i=0; i<3+g.shell; i++){
      let p=(i/(2+g.shell)-.5)*l*1.45;
      part(0, .43*s, p, w*.94, .18*s, l*.24, [.73, .66, .40].map(v=>v*(.87+.05*g.shell)));
    }
  }
  let eye=.15*s*g.eye;
  for(let sign of [-1, 1]){
    part(sign*w*.56, .32*s, l*.55, eye, eye*.85, eye, [.87, .96, .86], 0, 0, meshes.small);
    part(sign*w*.57, .39*s, l*.63, eye*.53, eye*.55, eye*.54, [.025, .05, .08], 0, 0, meshes.small);
  }
  if(g.teeth){
    part(0, .05*s, l*.90, w*.48, .18*s, .25*s, [.19, .06, .09]);
    for(let sign of [-1, 1])for(let i=0; i<Math.min(4, g.teeth+2); i++)part(sign*w*(.12+i*.17), .08*s, l*.98, .065*s, .23*s, .065*s, [.97, .92, .73], 0, 0, meshes.cone, -PI*.55);
  }
  else if(!toothSlot)part(0, .12*s, l*.87, w*.25, .07*s, .10*s, darker);
  if(g.spikes){
    for(let i=0; i<4+g.spikes*2; i++){
      let q=i*TAU/(4+g.spikes*2);
      part(Math.sin(q)*w*.9, .28*s, Math.cos(q)*l*.8, .10*s, .35*s+.07*s*g.spikes, .10*s, lighter, q, 0, meshes.cone, .75);
    }
  }
  if(g.glow){
    for(let i=0; i<3+g.glow; i++)part(Math.sin(i*2.3)*w*.58, .51*s, Math.cos(i*2.3)*l*.55, .08*s, .06*s, .08*s, [.28, 1, .94], 0, 1, meshes.small);
  }
  if(g.sense){
    for(let side of [-1, 1])part(side*w*.6, .35*s, l*.98, .06*s, .09*s, .35*s*g.limbs, lighter, side*.5, 0, meshes.small);
  }
  if(g.gills){
    for(let i=0; i<g.gills; i++)for(let side of [-1, 1])part(side*w*.87, .19*s, l*(.2-i*.18), .06*s, .16*s, .08*s, [.18, .32, .4], 0, 0, meshes.small);
  }
  if(g.filter){
    for(let i=0; i<g.filter+2; i++)part((i-(g.filter+1)/2)*w*.28, .15*s, l*1.0, .04*s, .10*s, .23*s, lighter, 0, 0, meshes.small);
  }
  if(g.venom)part(0, .53*s, l*.52, .16*s, .13*s, .16*s, [.48, .95, .24], 0, 1);
  if(g.muscle)part(0, .23*s, -l*.45, w*(.55+g.muscle*.1), .31*s, l*.48, c);
  if(g.crest>.42)part(0, .49*s, 0, .10*s, .23*s*g.crest, l*.55, lighter);
  for(let i=0; i<Math.floor(g.pattern*5); i++)part(Math.sin(i*2.1)*w*.64, .45*s, Math.cos(i*2.1)*l*.65, .085*s, .035*s, .11*s, darker, 0, 0, meshes.small);
  if(m.species===0||m.species===1){
    drawCellFlagellum(m,t,lighter,y,[0,-.06*s,-l*.85],[0,0,-1]);
  }
}

// Teeth are pigment only.
// Per-species mouth anatomy: angular span, vertical center, aperture, corner curve,
// tooth count, curvature exponent, upper/lower fang depth, pointiness, ivory tone, projection origin.
const mouthAnatomy={
  0: [.83, -.20, .105, .025, 5, .65, .62, .40, 1.2, .75, .22], 
  2: [1.02, -.25, .16, .035, 7, .58, .74, .47, 1.5, .80, .22], 
  3: [.95, -.29, .125, .028, 7, .66, .66, .43, 1.35, .88, .22], 
  4: [.76, -.22, .115, .015, 5, .72, .56, .41, 1.1, .72, .05], 
  5: [.66, -.12, .052, .012, 5, .85, .50, .32, 1.15, .72, 0], 
  6: [.67, -.26, .14, .02, 4, .65, .59, .43, 1.15, .65, 0], 
  7: [.75, -.24, .14, .012, 5, .75, .58, .44, 1.35, .60, 0], 
  10: [1.21, -.36, .14, .055, 9, .58, .73, .48, 1.65, .79, .22], 
  11: [.93, -.29, .14, .025, 7, .70, .56, .32, 1.2, .68, .18], 
  12: [.88, -.25, .105, .032, 6, .85, .61, .42, 1.3, .90, .17], 
  14: [.83, -.25, .115, .021, 6, .72, .60, .40, 1.2, .84, .22], 
  15: [.59, -.30, .105, .01, 4, .90, .62, .46, 1.5, .60, .23], 
  16: [.62, -.05, .15, .008, 4, .88, .48, .32, 1.1, .82, .12], 
  17: [.71, -.20, .14, .01, 5, .80, .58, .42, 1.4, .65, 0], 
  18: [.80, -.36, .12, .022, 5, .75, .66, .44, 1.5, .63, 0], 
  19: [1.22, -.04, .37, .045, 7, .66, .85, .64, 2.0, .65, 0], 
  20: [.87, -.37, .19, .04, 10, .67, .72, .50, 1.55, .79, 0], 
  23: [.78, -.34, .13, .022, 6, .68, .63, .42, 1.45, .86, 0], 
  24: [.65, -.25, .12, .014, 5, .82, .60, .39, 1.35, .60, 0], 
  25: [.67, -.21, .11, .01, 5, .82, .66, .48, 1.45, .60, 0], 
  26: [.73, -.30, .14, .02, 6, .76, .72, .50, 1.7, .65, .10], 
  27: [1.62, -.29, .24, .065, 10, .51, .94, .70, 1.4, .93, .12], 
  28: [1.04, -.02, .33, .045, 8, .67, .86, .62, 2.2, .70, 0], 
  29: [.87, -.29, .19, .03, 8, .60, .86, .62, 1.85, .59, .08], 
  30: [.58, -.10, .058, .008, 4, .88, .46, .30, 1.0, .75, 0], 
  31: [.79, -.24, .11, .026, 5, .78, .56, .39, 1.2, .86, 0], 
  32: [.59, -.20, .13, .018, 4, .85, .52, .36, 1.1, .81, .12], 
  33: [.73, -.20, .10, .022, 5, .82, .52, .36, 1.15, .87, 0], 
  34: [.72, -.24, .11, .018, 5, .78, .55, .37, 1.2, .88, 0], 
  35: [.64, -.12, .052, .01, 4, .85, .46, .30, 1.0, .72, 0], 
  36: [.62, -.24, .09, .015, 4, .83, .52, .36, 1.15, .74, .12], 
  37: [.56, -.26, .11, .01, 4, .83, .48, .33, 1.1, .82, 0]
};
function setToothPaint(m, t, slot, lv){
  let [span, center, aperture, curve, count, taper, upper, lower, point, tone, origin]=mouthAnatomy[m.species]||mouthAnatomy[0];
  let side=slot.t<.75, angle=side?Math.sign(Math.sin(slot.phi)||1)*mix(.64, 1.69, clamp((.75-slot.t)/1.33, 0, 1)): 0;
  let level=clamp(lv, 1, 8), idle=.5+.5*Math.sin(t*2.65+m.id*.71), bite=Math.sin(PI*clamp((m.biteAnim||0)/.36, 0, 1));
  let open=aperture*(.62+.30*idle+.52*bite)*(1+.025*(level-1));
  let data=new Float32Array(32);
  data.set([angle, span*(side?.79: 1)*(1+.014*(level-1)), center, origin], 0);
  data.set([open, count+Math.floor((level-1)/2), curve, taper], 4);
  data.set([point, upper, lower, tone], 8);
  gl.uniform4fv(loc.uToothPaint, data);
  gl.uniform1f(loc.uToothCount, 1);
}
function lanternPath(m, t, slot=organMount('glow', m.g)){
  let s=size(m), p=anatomicalAttachment(m,'glow',slot,t), base=localWorld(m, p.x, p.z), y=(m.depth||0)+.65*s+Math.sin(t*2+m.id)*.065*s+p.y, lv=clamp(m.g.glow||1, 1, 8), a=m.angle, forward=[Math.sin(a), 0, Math.cos(a)], side=[Math.cos(a), 0, -Math.sin(a)], bend=Math.sin(t*2.8+m.id)*.055*s, reach=.53+.018*lv, height=.52+.018*lv;
  return f=>[base.x+forward[0]*s*reach*f*f+side[0]*bend*f*f, y+s*(height*Math.sin(f*PI*.70)+.08*f), base.z+forward[2]*s*reach*f*f+side[2]*bend*f*f];
}
function drawLantern(m, t, slot, c){
  let s=size(m), lv=clamp(m.g.glow, 1, 8), path=lanternPath(m, t, slot), prev=path(0), skin=c.map(v=>v*.72+.035), dark=m.darkTime>0;
  for(let i=1; i<=8; i++){
    let f=i/8, p=path(f), delta=p.map((x, k)=>x-prev[k]), axis=norm(delta), u=norm(cross(Math.abs(axis[1])>.94?[1, 0, 0]: [0, 1, 0], axis)), v=norm(cross(axis, u)), mid=p.map((x, k)=>(x+prev[k])/2), r=s*(.059-.032*f), l=Math.hypot(...delta)*.72, mat=new Float32Array([...u.map(x=>x*r), 0, ...v.map(x=>x*r), 0, ...axis.map(x=>x*l), 0, ...mid, 1]);
    draw(meshes.small, ...mid, r, r, l, skin, 0, 0, 0, mat);
    prev=p;
  }
  let p=path(1), r=s*(.095+.009*lv), pulse=.88+.12*Math.sin(t*2.2+m.id);
  draw(meshes.ball, ...p, r*.92, r*1.22, r, [.07, .27, .32], m.angle);
  draw(meshes.small, p[0], p[1]-.014*s, p[2], r*.80, r*.98, r*.82, dark?[.07, .12, .13]: [.20*pulse, .83*pulse, 1], 0, dark?0: 1);
}
function drawNativeFin(m, slot, base, y, dir, tangent, bitan, t, light){
  let s=size(m), sp=m.species, phase=t*(m.boost>0?15: 7)+m.id+slot.t*5+slot.phi, root=[base.x-dir[0]*.025*s, y-dir[1]*.025*s, base.z-dir[2]*.025*s], forward=[Math.sin(m.angle), 0, Math.cos(m.angle)], side=norm(cross([0, 1, 0], forward));
  // Stable orthonormal mount frame. No world-space roll jumps when rotating the editor.
  let project=(v, n)=>v.map((x, i)=>x-dot(v, n)*n[i]), axis=norm(project(forward, dir));
  if(Math.hypot(...axis)<.1)axis=norm(project(side, dir));
  if(Math.hypot(...axis)<.1)axis=norm(project([0, 1, 0], dir));
  let hinge=norm(cross(dir, axis));
  if([0, 1, 5, 35, 36].includes(sp)){
    let jelly=sp===5||sp===35||sp===36, prev=root;
    let trail=norm(dir.map((x, i)=>x*.9-forward[i]*(jelly?.12: .55)+(jelly&&i===1?-.58: 0)));
    if(dot(trail, dir)<.2)trail=dir;
    for(let i=1; i<=7; i++){
      let f=i/7, len=s*(jelly?1.02: .95), bend=Math.sin(phase-i*.65)*s*(jelly?.13: .19)*f*f, p=root.map((x, k)=>x+trail[k]*f*len+hinge[k]*bend), delta=p.map((x, k)=>x-prev[k]), d=norm(delta), u=norm(cross(Math.abs(d[1])>.95?forward: [0, 1, 0], d)), v=norm(cross(d, u)), mid=p.map((x, k)=>(x+prev[k])/2), r=s*(jelly?.039: .085)*(1-f*.65), l=Math.hypot(...delta)*.68;
      let mat=new Float32Array([...u.map(x=>x*r), 0, ...v.map(x=>x*r), 0, ...d.map(x=>x*l), 0, ...mid, 1]);
      draw(meshes.small, ...mid, r, r, l, light, 0, 0, 0, mat);
      prev=p;
    }
    return;
  }
  let trilo=sp===4||sp===7||sp===24, flap=Math.sin(phase)*(trilo?.38: .27), d=norm(dir.map((x, i)=>x*Math.cos(flap)+axis[i]*Math.sin(flap))), z=norm(project(axis, d)), up=norm(cross(z, d));
  if(trilo){
    let length=.51*s, mid=root.map((x, i)=>x+d[i]*length*.46), mat=new Float32Array([...d.map(x=>x*length*.55), 0, ...up.map(x=>x*.085*s), 0, ...z.map(x=>x*.115*s), 0, ...mid, 1]);
    draw(meshes.small, ...mid, length*.55, .085*s, .115*s, light, 0, 0, 0, mat);
  }
  else{
    let len=(sp===12?.51: .78)*s, wide=(sp===12?.37: .57)*s, mat=new Float32Array([...d.map(x=>x*len), 0, ...up.map(x=>x*.12*s), 0, ...z.map(x=>x*wide), 0, ...root, 1]);
    draw(meshes.fin, ...root, len, .12*s, wide, light, 0, 0, 0, mat);
  }
}
function swimMountPoint(m,k,slot,t){
  const s=size(m);
  if(isModularSwim(m.species,k)){
    const p=mountPoint(m,slot.t,slot.phi,t);
    return {...p,spikeNormal:surfaceNormal(m,p)};
  }
  if((k==='caudal'||k==='fins')&&[3,12].includes(m.species)){
    const side=Math.sin(slot.phi)>0?1:-1, f=inflateAmount(m);
    return {x:side*.67*s*m.g.width*(1+.55*f)*.42,y:-.04*s,z:-.94*s*m.g.length*(1+.45*f)*.12,t:slot.t,phi:slot.phi,clock:t,spikeNormal:[side,0,0]};
  }
  if(m.species===5&&k==='tentacle'){
    const a=jellyTentacleAngle(slot),pulse=jellySwimPulse(m,t);
    // Raiz na borda real da malha bell (ângulo final de bellMesh).
    const edge=PI*.57, r=.67*m.g.width*1.45*pulse*s*Math.sin(edge)*.985;
    const rootY=-.10*s+.62*s/pulse*Math.cos(edge);
    return {x:Math.sin(a)*r,y:rootY,z:Math.cos(a)*r,t:slot.t,phi:slot.phi,clock:t,spikeNormal:[Math.sin(a),0,Math.cos(a)]};
  }
  if(m.species===18&&k==='tentacle'){
    // O mesmo anel de origem usado pela malha dos braços do polvo.
    const a=Math.atan2(Math.sin(slot.phi)*Math.sqrt(Math.max(.02,1-slot.t*slot.t)),slot.t);
    return {x:Math.sin(a)*.34*s,y:0,z:Math.cos(a)*.34*s,t:slot.t,phi:slot.phi,clock:t,spikeNormal:[Math.sin(a),0,Math.cos(a)]};
  }
  const p=spikeMountPoint(m,slot,t);
  // Membros de sino e cefalópodes emergem da borda inferior do corpo.
  if(k==='tentacle'&&[5,17,18,25,26,29,35].includes(m.species))p.y-=s*.08;
  return p;
}
function anatomicalAttachment(m,k,slot,t=sim){
  if(mobility.includes(k))return swimMountPoint(m,k,slot,t);
  if(k==='spikes')return freeSpikePoint(m,slot,t);
  const s=size(m), shapes=coreShapes(m,t);
  if(k==='glow'){
    const lo=Math.min(...shapes.map(a=>a.cz-a.rz)),hi=Math.max(...shapes.map(a=>a.cz+a.rz));
    const z=mix(lo,hi,(slot.t+1)/2);
    let best=null;
    for(const a of shapes){
      const u=(z-a.cz)/a.rz;
      if(Math.abs(u)>=1)continue;
      const y=a.cy+a.ry*Math.sqrt(1-u*u);
      if(!best||y>best.y)best={x:a.cx,y,z};
    }
    if(!best){const a=shapes.reduce((a,b)=>a.cy+a.ry>b.cy+b.ry?a:b);best={x:a.cx,y:a.cy+a.ry,z:a.cz};}
    return {...best,x:best.x*s,y:best.y*s,z:best.z*s,t:slot.t,phi:slot.phi,clock:t,spikeNormal:[0,1,0]};
  }
  if(k==='teeth'||k==='beak'){
    if(m.species===33&&k==='beak')return mountPoint(m,.985,0,t);
    const p=spikeMountPoint(m,slot.t>=.88?{t:.985,phi:0}:slot,t);
    return {...p,frontCenter:slot.t>=.88};
  }
  return mountPoint(m,slot.t,slot.phi,t);
}
// ============================================================================
// ÁGUA-VIVA — geometria e animação selvagem recuperadas de 0.0.93.
// As raízes seguem a pulsação do sino. A partir delas, cada tentáculo mantém
// as duas ondas independentes, o comprimento e os sete segmentos do original.
// ============================================================================
function jellySwimPulse(m,t){
  return 1+.10*Math.sin(t*2.6+m.id);
}
function jellyTentaclePoint(m,t,slot,j){
  const s=size(m),w=s*.67*m.g.width,p=swimMountPoint(m,'tentacle',slot,t);
  if(j===0)return [p.x,p.y,p.z];
  const a=jellyTentacleAngle(slot),ang=PI/2-a;
  const n=slotsFor(m.g,'tentacle').length;
  const i=Math.round(((ang%TAU+TAU)%TAU)*n/TAU)%n;
  // Equações da 0.0.93; transição suave somente junto à raiz, para não descolar.
  const blend=Math.max(0,1-j/3), wave=Math.min(1,j/2);
  const rr=w*(1.27+j*.16)*m.g.limbs;
  const r=rr+(Math.hypot(p.x,p.z)-w*1.28)*blend;
  return [Math.cos(ang)*r+Math.sin(t*1.8+j*.7+i)*.20*s*wave,
          -.18*s-j*.11*s+(p.y+.18*s)*blend,
          Math.sin(ang)*r+Math.cos(t*1.3+j*.6+i)*.15*s*wave];
}
function drawJellyTentacle(m,slot,t,c,y){
  const s=size(m), light=(m.flash>0?[1,.72,.62]:c).map(v=>Math.min(1,v*.75+.24));
  let prev=jellyTentaclePoint(m,t,slot,0);
  for(let j=1;j<=7;j++){
    const pt=jellyTentaclePoint(m,t,slot,j), dx=pt[0]-prev[0],dy=pt[1]-prev[1],dz=pt[2]-prev[2];
    const mid=localWorld(m,(pt[0]+prev[0])/2,(pt[2]+prev[2])/2);
    draw(meshes.small,mid.x,y+(pt[1]+prev[1])/2,mid.z,.035*s,.045*s,
      Math.hypot(dx,dy,dz)*.65,light,m.angle+Math.atan2(dx,dz),0,Math.atan2(-dy,Math.hypot(dx,dz)));
    prev=pt;
  }
}
// ===== CÉLULA ANCESTRAL — flagelo original, reutilizado em todos os encaixes =====
// A mesma malha de sete segmentos, cor, espessura e onda do flagelo de nascimento.
// A única diferença entre peças é o referencial local da raiz na superfície.
function cellFlagellumSegments(m,t,root,dir){
  const s=size(m), g=m.g, forward=norm(dir);
  const up=Math.abs(forward[1])>.95?[0,0,1]:[0,1,0];
  const lateral=norm(cross(forward,up));
  const normal=norm(cross(lateral,forward));
  let prev=root;
  const result=[];
  for(let i=0;i<7;i++){
    const wave=Math.sin(t*6+m.id-i*.62)*s*.13*(i+1)*g.limbs;
    const reach=i*.16*s*g.tail;
    const pt=root.map((v,j)=>v+forward[j]*reach+lateral[j]*wave);
    const delta=pt.map((v,j)=>v-prev[j]);
    const len=Math.hypot(...delta);
    if(len>1e-7){
      const axis=norm(delta), across=norm(cross(normal,axis));
      result.push({mid:pt.map((v,j)=>(v+prev[j])/2),axis,across,normal,
        rx:s*(.085-i*.007),ry:.055*s,rz:len*.78});
    }
    prev=pt;
  }
  return result;
}
function drawCellFlagellum(m,t,col,y,root,dir){
  const ca=Math.cos(m.angle),sa=Math.sin(m.angle);
  const rotate=([x,h,z])=>[ca*x+sa*z,h,-sa*x+ca*z];
  for(const seg of cellFlagellumSegments(m,t,root,dir)){
    const [x,h,z]=rotate(seg.mid), mid=[m.x+x,y+h,m.z+z];
    const u=rotate(seg.across),v=rotate(seg.normal),d=rotate(seg.axis);
    const mat=new Float32Array([...u.map(q=>q*seg.rx),0,...v.map(q=>q*seg.ry),0,
      ...d.map(q=>q*seg.rz),0,...mid,1]);
    draw(meshes.small,...mid,seg.rx,seg.ry,seg.rz,col,0,0,0,mat);
  }
}
function drawSwimOrgan(m, k, slot, t, c, y){
  if(m.species===5&&k==='tentacle'){
    drawJellyTentacle(m,slot,t,c,y);
    return;
  }
  if((k==='caudal'||k==='fins')&&[3,12].includes(m.species)){
    const side=Math.sin(slot.phi)>=0?1:-1;
    drawOriginalFishFin(m,t,side,y,m.flash>0?[1,.72,.62]:c);
    return;
  }
  if(m.species===4&&k==='paddle'){
    trilobiteLeg(m, t, slot, y, c);
    return;
  }
  let s=size(m), a=m.angle, phase=t*(m.boost>0?13: 6)+m.id+slot.t*4, skin=c.map(v=>v*.88+.04), light=c.map(v=>Math.min(1, v*.84+.17));
  function world(x, z){
    let p=localWorld(m, x, z);
    return [p.x, y, p.z];
  }
  if(isModularSwim(m.species,k)){
    const p=swimMountPoint(m,k,slot,t), dir=norm(p.spikeNormal);
    const root=[p.x,p.y,p.z].map((v,i)=>v-dir[i]*.035*s);
    const base=m.flash>0?[1,.72,.62]:c;
    drawCellFlagellum(m,t,base.map(v=>Math.min(1,v*.75+.24)),y,root,dir);
    return;
  }
  if(k==='caudal'){
    drawSwimOrgan(m, 'fins', slot, t, c, y);
    return;
  }

  let p=swimMountPoint(m, k, slot, t), sign=Math.sin(slot.phi)>=0?1: -1, side=[Math.cos(a)*sign, 0, -Math.sin(a)*sign], back=[-Math.sin(a), 0, -Math.cos(a)], base=localWorld(m, p.x, p.z), root=[base.x-side[0]*.075*s, y+p.y, base.z-side[2]*.075*s], dir=norm(side.map((v, i)=>v*.85+back[i]*.48)), hinge=norm(cross([0, 1, 0], dir)).map(v=>v*sign);
  if(k==='fins'||k==='paddle'){
    const [finLength,finWidth,finThickness]=attachmentProfile(m.species).fin;
    let flap=Math.sin(phase)*(k==='paddle'?.48: .27), d=norm(dir.map((v, i)=>v*Math.cos(flap)+hinge[i]*Math.sin(flap))), axis=norm(cross(d, [0, 1, 0])).map(v=>v*sign), len=s*finLength, wide=s*finWidth;
    if(k==='paddle'){
      let mid=root.map((v, i)=>v+d[i]*len*.40), mat=new Float32Array([...axis.map(v=>v*wide), 0, 0, finThickness*s, 0, 0, ...d.map(v=>v*len*.61), 0, ...mid, 1]);
      draw(meshes.organic, ...mid, wide, finThickness*s, len*.61, skin, 0, 0, 0, mat);
    }
    else{
      let mat=new Float32Array([...d.map(v=>v*len), 0, 0, finThickness*s, 0, 0, ...axis.map(v=>v*wide), 0, ...root, 1]);
      draw(meshes.fin, ...root, len, finThickness*s, wide, light, 0, 0, 0, mat);
    }
    return;
  }
  let thin=k==='flagellum', len=s*(thin?1.49: 1.18), prev=root;
  for(let j=1; j<=8; j++){
    let f=j/8, bend=Math.sin(phase-f*4.4)*s*(thin?.21: .15)*f*f, pt=root.map((v, i)=>v+dir[i]*len*f+hinge[i]*bend), delta=pt.map((v, i)=>v-prev[i]), d=norm(delta), u=norm(cross([0, 1, 0], d)), v=norm(cross(d, u)), mid=pt.map((q, i)=>(q+prev[i])/2), r=s*(thin?.051: .104)*(1-.84*f), l=Math.hypot(...delta)*.72, mat=new Float32Array([...u.map(q=>q*r), 0, ...v.map(q=>q*r), 0, ...d.map(q=>q*l), 0, ...mid, 1]);
    draw(meshes.small, ...mid, r, r, l, skin, 0, 0, 0, mat);
    prev=pt;
  }
}
let noSpine=false;
const RIGID=new Set([0, 1, 4, 5, 7, 9, 17, 24, 25, 30, 35, 36, 37]), SPINE_AMP={
  8: 2.3, 11: 0, 13: 0, 12: .5, 16: .4, 21: .6, 15: .55, 18: .45, 26: .5, 29: .4, 2: 1, 3: 1, 10: 1, 14: 1.15, 19: .9, 20: 1, 22: .9, 23: 1.4, 27: .85, 28: 1, 31: 1.1, 32: .9, 33: 1, 34: 1, 6: 1.5
};
function creatureAnim(m, t){
  let dt=clamp(t-(m._at??t), 0, .08);
  m._at=t;
  if(dt>0){
    let v=Math.hypot(m.x-(m._px??m.x), m.z-(m._pz??m.z))/dt;
    m._sf=mix(m._sf??0, clamp(v/Math.max(.5, (()=>{
      try{
        return speed(m)
      }
      catch(e){
        return 3
      }
    }
)()), 0, 1.6), 1-Math.exp(-dt*4));
  }
  m._px=m.x;
  m._pz=m.z;
  let sf=m._sf||0, bo=(m.boost||0)>0;
  m._boostVisual=damp(m._boostVisual||0,bo?1:0,bo?12:6,dt);
  m._ph=(m._ph??t)+dt*(1+1.7*sf+.9*m._boostVisual);
  if(m._va===undefined)m._va=m.angle;
  let d=Math.atan2(Math.sin(m.angle-m._va), Math.cos(m.angle-m._va));
  m._va+=d*(1-Math.exp(-dt*5.5));
  let lag=clamp(Math.atan2(Math.sin(m.angle-m._va), Math.cos(m.angle-m._va)), -.8, .8), k=RIGID.has(m.species)||noSpine?0: 1, sp=m.species;
  /* habilidades: arrancada (enrola e solta), chicotada de cauda, bote da mordida, pinça do crustáceo */
  if(bo&&!m._bo){
    m._kt=0;
    m._kd=-(m._kd||1);
  }
  m._bo=bo;
  m._kt=(m._kt??9)+dt;
  let ke=m._kt>1.2?0:m._kt<.12?smooth01(m._kt/.12):Math.exp(-Math.pow((m._kt-.12)*6,1.45)), jet=[15, 18, 26, 29].includes(sp);
  let ta=m.tailAnim||0;
  if(!Number.isFinite(m._sf))m._sf=0;
  if(ta>(m._tp||0)+.001)m._tmax=ta;
  m._tp=ta;
  let lu=ta>0?1-ta/(m._tmax||1): 1, la=ta>0?(sp===23?.75: sp===11?.5: .4)*Math.pow(1-lu, .9)*Math.min(1, lu*14): 0;
  let ba=m.biteAnim||0, surge=ba>0&&!jet?size(m)*.2*Math.sin(PI*clamp(ba/.36, 0, 1)): 0;
  if(sp===7){
    let h=null;
    if(mode!=='bestiary'&&mode!=='evolve'){
      try{
        h=prey(m)
      }
      catch(e){
      }
    }
    if(m.demoPrey)h=m.demoPrey;
    let held=!!m.gripTarget&&m.gripTime>0;
    if(held&&!m._hd)m._sn=.28;
    m._hd=held;
    m._hf=mix(m._hf??0, held?1: 0, 1-Math.exp(-dt*(held?18: 6)));
    m._sn=Math.max(0, (m._sn||0)-dt);
    let tg=held?.97+.03*Math.sin(m._ph*7): h?.06: .5+.14*Math.sin(m._ph*1.7);
    m._cl=mix(m._cl??.5, tg, 1-Math.exp(-dt*(m._sn>0?36: held?20: 9)));
  }
  let amp=k*(SPINE_AMP[sp]??1)*(.05+.11*Math.min(1.5,sf)+.05*m._boostVisual), bend=k*(lag*(sp===11||sp===13?.5: 1)+(jet?0: (m._kd||0)*ke*.8));
  if(![amp, bend, la, surge, m._ph, lu].every(Number.isFinite)){
    amp=bend=la=surge=0;
    if(!Number.isFinite(m._ph))m._ph=t;
    if(!Number.isFinite(m._sf))m._sf=0;
    lu=1;
  }
  m._mouthDeform=k?{amp,bend,phase:m._ph*2.6,tail:la,tailPhase:lu*15}:null;
  if(k&&(amp>0||bend||la>0||surge>0)){
    gl.uniform4f(loc.uSp1, m.x, m.z, m.angle, size(m));
    gl.uniform4f(loc.uSp2, m._ph*2.6, amp, bend, 1);
    gl.uniform4f(loc.uSp3, lu*15, la, surge, 0);
  }
  else gl.uniform4f(loc.uSp2, 0, 0, 0, 0);
  m._sf2=sf;
  return m._ph;
}
/* Shell mutation uses each species' anatomical core, not its collision radius. */
const shellStyles={
  0: 'round', 3: 'fish', 4: 'segmented', 5: 'bell', 6: 'coil', 7: 'segmented', 10: 'long', 11: 'ray', 12: 'round', 14: 'fish', 15: 'mantle', 16: 'coil', 17: 'spiral', 18: 'mantle', 19: 'fish', 20: 'ray', 23: 'coil', 24: 'segmented', 25: 'bell', 26: 'mantle', 27: 'long', 28: 'long', 29: 'mantle', 30: 'segmented', 31: 'fish', 32: 'fish', 33: 'fish', 34: 'fish', 35: 'bell', 36: 'round', 37: 'round'
};
/* ===== Casco realista: malha procedural (trilobita enrolada, escudos, placas, cúpula nervurada) ===== */
const shSstep=(a,b,x)=>{let t=Math.min(1, Math.max(0, (x-a)/(b-a)));return t*t*(3-2*t);};
const shBump=(x,c,w)=>Math.exp(-((x-c)/w)*((x-c)/w));
function shHash3(x,y,z){let h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h);}
function shVoronoi(px,py,pz){
  let ix=Math.floor(px), iy=Math.floor(py), iz=Math.floor(pz), f1=9, f2=9;
  for(let dx=-1; dx<=1; dx++)for(let dy=-1; dy<=1; dy++)for(let dz=-1; dz<=1; dz++){
    let cx=ix+dx, cy=iy+dy, cz=iz+dz;
    let d=Math.hypot(cx+shHash3(cx, cy, cz)-px, cy+shHash3(cx+17.3, cy+5.1, cz+9.7)-py, cz+shHash3(cx+3.7, cy+41.2, cz+19.9)-pz);
    if(d<f1){f2=f1;f1=d;}
    else if(d<f2)f2=d;
  }
  return [f1, f2];
}
/* phi: 0 = frente, 90° = dorso, 180° = traseira (ao redor do eixo lateral x); a = posição lateral normalizada (-1..1). */
const SHELL_CFG={
  trilobite: {kind: 'trilo', head: [-35, 72], thorax: [72, 118], pyg: [118, 215], n: 8, gw0: .46, gw1: .26, glabH: .075, axisH: .05, eye: .075, eyeA: .64, eyeS: .52, ribs: true, pw0: .30, pleuraH: .035, rows: 7},
  isopod: {kind: 'trilo', head: [-35, 20], thorax: [20, 170], pyg: [170, 215], n: 7, gw0: .50, gw1: .50, glabH: .018, axisH: .012, eye: .035, eyeA: .70, eyeS: .50, ribs: false, pw0: .45, pleuraH: .05, rows: 5},
  crustacean: {kind: 'trilo', head: [-35, 64], thorax: [64, 170], pyg: [170, 215], n: 6, gw0: .55, gw1: .55, glabH: .03, axisH: .02, eye: .045, eyeA: .70, eyeS: .62, ribs: false, pw0: .40, pleuraH: .045, rows: 5},
  scutes: {kind: 'scale', rows: 15, cols: 8, amp: .042},
  scutesLong: {kind: 'scale', rows: 19, cols: 6, amp: .038},
  scutesRay: {kind: 'scale', rows: 10, cols: 5, amp: .05},
  chiton: {kind: 'chiton', n: 8},
  annelid: {kind: 'chiton', n: 13},
  dome: {kind: 'bell', ribs: 13},
  turtle: {kind: 'turtle', freq: 2.35, amp: .05},
  turtleFine: {kind: 'turtle', freq: 3.1, amp: .04}
};
const SHELL_SPECIES={4: 'trilobite', 7: 'crustacean', 24: 'isopod', 30: 'crustacean', 3: 'scutes', 14: 'scutes', 19: 'scutes', 31: 'scutes', 32: 'scutes', 33: 'scutes', 34: 'scutes', 10: 'scutesLong', 27: 'scutesLong', 28: 'scutesLong', 11: 'scutesRay', 20: 'scutesRay', 15: 'chiton', 18: 'chiton', 26: 'chiton', 29: 'chiton', 6: 'annelid', 16: 'annelid', 23: 'annelid', 5: 'dome', 25: 'dome', 35: 'dome', 0: 'turtle', 12: 'turtle', 36: 'turtleFine', 37: 'turtleFine'};
function shellRelief(c, a, d, dir){
  const A=Math.abs(a);
  let h=0;
  if(c.kind==='trilo'){
    const [h0, h1]=c.head, [t0, t1]=c.thorax, [p0, p1]=c.pyg;
    if(d>=h0&&d<h1){
      const s=(d-h0)/(h1-h0), gw=c.gw0-(c.gw0-c.gw1)*s;
      const G=(1-shSstep(gw*.82, gw*1.12, A))*shSstep(.03, .14, s);
      h+=c.glabH*G*(1-.22*s)+.014*(1-A*A);
      for(const sf of [.40, .56, .72])h-=.030*shBump(s, sf, .018)*G*shSstep(.08, .18, A);
      h-=.030*shBump(A, gw*1.12, .05)*shSstep(.03, .1, s);
      const ae=(A-c.eyeA)/.15, se=(s-c.eyeS)/.21, e=ae*ae+se*se;
      h+=c.eye*Math.pow(Math.max(0, 1-e), .7)-.02*shBump(Math.sqrt(e), 1.18, .12);
      h+=.025*shBump(s, .035, .03)-.02*shBump(s, .10, .025)+.03*shBump(s, .97, .03)*(1-shSstep(.7, 1, A));
    }
    else if(d>=t0&&d<t1){
      const tt=(d-t0)/(t1-t0)*c.n, fr=tt-Math.floor(tt), ring=Math.sin(Math.PI*fr), aw=.26;
      h+=c.axisH*Math.pow(ring, .6)*(1-shSstep(aw*.8, aw*1.15, A));
      h+=c.pleuraH*Math.pow(ring, .7)*shSstep(aw*.9, aw*1.3, A)*(1-.4*shSstep(.3, 1, A));
      h-=.012*shBump(fr, .5, .09)*shSstep(.35, .5, A)-.05*shSstep(.72, 1, A)*0;
      h-=.04*shSstep(.72, 1, A);
    }
    else if(d>=p0&&d<p1){
      const pp=(d-p0)/(p1-p0), pw=c.pw0*(1-.7*pp);
      const axis=(1-shSstep(pw*.8, pw*1.1, A))*(1-.4*pp)*(1-shSstep(.82, 1, pp));
      h+=.055*axis;
      if(c.ribs){
        const fr=(pp*7)%1;
        h-=.022*shBump(Math.min(fr, 1-fr), 0, .07)*axis;
        const rc=pp*9-(A-pw)*2.4, rf=rc-Math.floor(rc);
        h+=.04*Math.pow(Math.sin(Math.PI*rf), .8)*shSstep(pw, pw*1.3, A)*(1-shSstep(.86, 1, pp))*(1-.5*shSstep(.6, 1, A));
      }
      else h+=.03*Math.pow(Math.sin(Math.PI*Math.min(1, pp*2.2)), .6)*(1-shSstep(.6, 1, A))*(1-shSstep(.7, 1, pp));
      h+=.02*shBump(pp, .96, .03);
      h-=.04*shSstep(.72, 1, A);
    }
    const E=shSstep(h0-25, h0+4, d)*(1-shSstep(p1-4, p1+25, d));
    h*=E;
    h*=1-shSstep(.76, .97, A);
  }
  else if(c.kind==='scale'){
    const rc=(d+90)/360*c.rows, row=Math.floor(rc), fr=rc-row;
    const cc=A*c.cols*.5+(row%2)*.5, cell=cc-Math.floor(cc);
    const sc=Math.sin(Math.PI*cell);
    h+=c.amp*Math.pow(sc, .7)*Math.pow(fr, 1.5);
    h+=.03*(1-shSstep(0, .12, A));
    h*=1-shSstep(.86, 1, A);
  }
  else if(c.kind==='chiton'){
    const rc=(d+90)/360*c.n, fr=rc-Math.floor(rc), plate=Math.pow(Math.sin(Math.PI*fr), .5);
    const girdle=shSstep(.74, .82, A);
    h+=.065*plate*(1-girdle)*(1-.5*shSstep(.4, .74, A));
    h+=.025*(1-shSstep(0, .14, A))*plate;
    h-=.03*girdle;
    h*=1-shSstep(.92, 1, A);
  }
  else if(c.kind==='bell'){
    const az=Math.atan2(dir[0], dir[2]), pol=Math.acos(Math.max(-1, Math.min(1, dir[1])));
    const rib=.5+.5*Math.cos(c.ribs*az);
    h+=.045*Math.pow(rib, 1.6)*shSstep(.05, .5, pol)+.012*(.5+.5*Math.cos(pol*18));
  }
  else if(c.kind==='turtle'){
    const [f1, f2]=shVoronoi(dir[0]*c.freq+7.3, dir[1]*c.freq+3.1, dir[2]*c.freq+5.9);
    h+=c.amp*shSstep(0, .32, f2-f1)*(1-.3*f1)-.012;
  }
  return h;
}
function buildShellMesh(name){
  const c=SHELL_CFG[name], rows=64, cols=96, v=[], n=[], ix=[];
  const surf=(psi, phi)=>{
    const cp=Math.cos(psi), dir=[Math.sin(psi), cp*Math.sin(phi), cp*Math.cos(phi)];
    let d=phi*180/PI;
    if(d>=270)d-=360;
    if(d<-90)d+=360;
    const R=1+1.8*shellRelief(c, psi/(PI/2), d, dir);
    return[dir[0]*R, dir[1]*R, dir[2]*R, dir];
  };
  const eps=.5*PI/rows;
  for(let i=0; i<=rows; i++){
    const psi=-PI/2+PI*i/rows;
    for(let j=0; j<=cols; j++){
      const phi=TAU*j/cols, P=surf(psi, phi);
      const pa=surf(Math.min(PI/2, psi+eps), phi), pb=surf(Math.max(-PI/2, psi-eps), phi), pc=surf(psi, phi+eps), pd=surf(psi, phi-eps);
      const tp=[pa[0]-pb[0], pa[1]-pb[1], pa[2]-pb[2]], tf=[pc[0]-pd[0], pc[1]-pd[1], pc[2]-pd[2]];
      let nn=cross(tf, tp), l=Math.hypot(nn[0], nn[1], nn[2]);
      if(l<1e-7||Math.abs(Math.cos(psi))<.02)nn=P[3];
      else nn=[nn[0]/l, nn[1]/l, nn[2]/l];
      if(nn[0]*P[3][0]+nn[1]*P[3][1]+nn[2]*P[3][2]<0)nn=[-nn[0], -nn[1], -nn[2]];
      v.push(P[0], P[1], P[2]);
      n.push(nn[0], nn[1], nn[2]);
    }
  }
  for(let i=0; i<rows; i++)for(let j=0; j<cols; j++){
    const a=i*(cols+1)+j, b=a+cols+1;
    ix.push(a, b, a+1, b, b+1, a+1, a, a+1, b, b, a+1, b+1);
  }
  return mesh(v, n, ix);
}
const shellMeshCache={};
function shellMeshFor(m){
  const name=SHELL_SPECIES[m.species]||'turtle';
  return shellMeshCache[name]||(shellMeshCache[name]=buildShellMesh(name));
}
function shellFit(m, t){
  let shapes=coreShapes(m, t), s=size(m), style=shellStyles[m.species]||'round', lo=Math.min(...shapes.map(p=>p.cz-p.rz)), hi=Math.max(...shapes.map(p=>p.cz+p.rz)), rx=Math.max(...shapes.map(p=>Math.abs(p.cx)+p.rx)), ry=Math.max(...shapes.map(p=>p.cy+p.ry)), bottom=Math.min(...shapes.map(p=>p.cy-p.ry)), rz=(hi-lo)/2, center=(lo+hi)/2;
  // Head remains exposed with the shell open. Closed shell keeps a compact species-specific silhouette.
  let radius=Math.max(.25, rx*.88, (ry-bottom)*.49, Math.min(rz*.58, rx*1.65));
  let closed={
    x: radius*(style==='ray'?1.16: 1), y: radius*(style==='ray'?.63: style==='bell'?.82: 1), z: radius*(style==='long'?1.32: style==='fish'?1.13: style==='mantle'?1.16: 1)
  };
  return {
    s, style, shapes, lo, hi, rx, ry, bottom, rz, center, closed
  };
}
function shellEase(f){
  f=clamp(f||0, 0, 1);
  return f*f*(3-2*f);
}
let retractDraw=null;
function shellRetraction(m, y, t){
  let f=shellEase(m.shellAnim), fit=shellFit(m, t), a=m.angle;
  if(f<.001)return null;
  let q=fit.style==='coil'?Math.pow(f, .85): f, scale=[mix(1, .035, q), mix(1, .035, f), mix(1, .035, q)];
  return {
    x: m.x, y, z: m.z, a, scale
  };
}
function drawShell(m, y, c, t){
  let f=shellEase(m.shellAnim), fit=shellFit(m, t), {
    s, style, rx, ry, rz, center, closed
  }
  =fit, a=m.angle, lv=clamp(m.g.hardShell||1, 1, 8), th=1+.018*(lv-1), body=c.map(v=>clamp(v*.55+.08, .06, .9)), rim=c.map(v=>clamp(v*.83+.14, .08, .95)), dark=c.map(v=>clamp(v*.33+.035, .03, .7));
  function B(x, h, z, X, Y, Z, col, tilt=0, mesh=meshes.ball, md=0){
    let p=localWorld(m, x*s, z*s);
    draw(mesh, p.x, y+h*s, p.z, Math.max(.001, X*s), Math.max(.001, Y*s), Math.max(.001, Z*s), col, a, md, tilt);
  }
  if(style==='spiral'){
    let cx=mix(-.12, 0, f), h=mix(.02, 0, f), X=.61*th, Y=.50*th, Z=.70*th;
    B(0, h, cx, X, Y, Z, body);
    for(let sd of [-1, 1])for(let j=0; j<25; j++){
      let q=j/24, ang=j*.43, r=.10+.72*q, xx=sd*X*Math.sqrt(Math.max(0, 1-r*r));
      B(xx, h+Math.cos(ang)*Y*r, cx+Math.sin(ang)*Z*r, .045, .035+.022*q, .045+.022*q, j%3===0?rim: dark);
    }
    B(0, h, cx+Z*.9, .31*(1-.2*f), .25*(1-.2*f), .075, rim);
    if(f>.4)B(0, h, cx+Z*.94, .28, .22, .06, body);
    return;
  }
  let rear=style==='fish'||style==='long'||style==='ray', openZ=center-(rear?rz*.20: rz*.08), openX=rx*(style==='ray'?.86: 1.015)*th, openY=Math.max(.10, ry*.69)*th, openLength=rz*(rear?.68: style==='mantle'?.77: .83), openH=Math.max(.025, ry*.42), X=mix(openX, closed.x*th, f), Y=mix(openY, closed.y*th, f), Z=mix(openLength, closed.z*th, f), H=mix(openH, 0, f), C=mix(openZ, 0, f);
  // Casco realista: uma única carapaça que cresce da cobertura dorsal até a bola fechada (sem troca de peças).
  if(m.species===24&&m._shellLast&&f>.3){
    let d=Math.hypot(m.x-m._shellLast.x, m.z-m._shellLast.z);
    m._shellRoll=(m._shellRoll||0)+d/Math.max(.01, closed.z*s);
  }
  m._shellLast={
    x: m.x, z: m.z
  };
  let spin=m.spinTime>0?(sim-m.spinStarted)*7: m.demoRoll?t*7: 0, roll=((m.species===24?(m._shellRoll||0): 0)+spin)*f;
  B(0, H, C, X, Y, Z, body, roll, shellMeshFor(m), 4);
}

