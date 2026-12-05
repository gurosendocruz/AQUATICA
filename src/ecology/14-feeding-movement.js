// ── 14 · Alimentação e movimento ─────────────────────────────────────────
function eat(m){
  if(m.feedCD>0||hardActive(m)||phasing(m))return;
  if(m!==player&&carn(m)&&!omn(m)&&(m.mealRival?.hp>0&&m.target===m.mealRival||m.energy>=25&&activeCarnivoreHunt(m)))return;
  if(canScavenge(m)){
    for(let i=carcasses.length-1; i>=0; i--){
      let f=carcasses[i];
      if((f.age===undefined||f.age>.35)&&dist(f, m)<size(m)*.95+f.r){
        if(!edibleCorpse(m, f)){
          if(m===player&&sim>(m.shellNotice||0)){
            say('Carapaça intacta: evolua dentes para consumir.');
            m.shellNotice=sim+4;
          }
          continue;
        }
        m.feedCD=.65;
        const gain=meatMaturity(f.r), energy=Math.min(40,5+5*gain);
        const before=m.nut, wasReady=ready(m);
        nourish(m, gain, energy);
        const gained=m.nut-before;
        if(m===player&&gained>0&&(wasReady||!ready(m)))say(meatLabel(gain)+' · +'+gained+' maturidade');
        m.lastMeatFeed={sourceId:f.sourceId,x:f.x,z:f.z,until:sim+1.4};
        foodCompetition(m, f, true);
        if(m===player){playerFeedback('feed');feedingFeedback(f,true);}
        carcasses.splice(i, 1);
        return;
      }
    }
  }
  for(let i=food.length-1; i>=0; i--){
    let f=food[i];
    if(!edible(m, f))continue;
    if(f.kind===4&&!slotsFor(m.g, 'beak').some(mo=>{
      let p=partHit(m, 'beak', mo);
      return dist(p, f)<p.r+f.r;
    }
))continue;
    if(dist(f, m)<(f.kind===4?2: .83)*size(m)+f.r){
      foodCompetition(m, f, false);
      food.splice(i, 1);
      let gain=f.nut;
      nourish(m, needsMeat(m)?0: gain, gain*7+m.g.filter*2);
      m.feedCD=.18;
      if(m===player&&needsMeat(m)&&sim>=(m.meatNotice||0)&&!ready(m)){
        say('Microalimento · apenas energia. Coma carne para amadurecer.');
        m.meatNotice=sim+6;
      }
      if(m===player){
        burst(f.x, f.z, f.kind===2||f.kind===3?[.72, .45, .34]: [.42, .72, .53], 3);
        playerFeedback('feed');feedingFeedback(f,false);
      }
      break;
    }
  }
}
const turnDegrees=[205, 190, 155, 190, 120, 155, 175, 115, 180, 110, 142, 130, 180, 120, 235, 185, 215, 100, 168, 112, 170, 155, 150, 130, 100, 75, 85, 88, 112, 52, 90, 190, 225, 155, 210, 100, 140, 90].map((v,i)=>speciesBalance[i]?.turn??v);
function turnRate(m){
  return (turnDegrees[m.species]||150)*PI/180*(m===player?1.20: 1)/Math.min(1.35,Math.pow(Math.max(1,size(m)/Math.max(.4,profile(m).body)),.12));
}
function turnToward(m, aim, dt){
  if(m.turnStep!==sim){
    m.turnStep=sim;
    m.turnBudget=turnRate(m)*dt;
  }
  let d=Math.atan2(Math.sin(aim-m.angle), Math.cos(aim-m.angle));
  if(Math.abs(d)>PI-.035&&m.turnSign)d=Math.abs(d)*m.turnSign;
  // Smooth the last degrees of the player's turn without exceeding the existing turn limit.
  let step=clamp(m===player&&mode==='play'?d*(-Math.expm1(-18*dt)):d, -m.turnBudget, m.turnBudget);
  if(Math.abs(step)>.0001)m.turnSign=Math.sign(step);
  m.angle=Math.atan2(Math.sin(m.angle+step), Math.cos(m.angle+step));
  m.turnBudget=Math.max(0, m.turnBudget-Math.abs(step));
  return Math.abs(d-step);
}
function steer(m, dx, dz, dt, boost=1, aimOverride=null){
  if(m.species===23&&m.tongueActive)aimOverride=m.tongueAngle;
  if(playerLured(m)){
    let v=m.lureBy;
    dx=v.x-m.x;
    dz=v.z-m.z;
    boost=1.05;
    aimOverride=null;
    if(dist(m, v)<contactRange(m, v)+.1)dx=dz=0;
  }
  let l=Math.hypot(dx, dz);
  if(m.repelTime>0){
    dx=m.repelX;
    dz=m.repelZ;
    l=Math.hypot(dx, dz);
  }
  if(m.stun>0||m.heldBy?.species===7||m.krFreeze>0){
    dx=dz=0;
    l=0;
    if(m.heldBy?.species===7){
      m.vx=m.vz=m.knockX=m.knockZ=0;
    }
  }
  if(l>.02){
    dx/=l;
    dz/=l;
    let a=Math.atan2(dx, dz), error=turnToward(m, aimOverride??a, dt);
    if(m.species===10&&m!==player&&m.target?.hp>0&&sharkBlood(m.target))boost=Math.min(boost, 1.10);
    let v=speed(m)*boost*(m===player?1: .35+.65*Math.max(0, Math.cos(error)))*(m.heldBy?(m.heldBy.species===18?.72: .42): 1)*(hardActive(m)?(m.species===24?.36: m.species===17?0: .12): 1)*(m.sprintTime>0?3.1: m.fatigueTime>0?.43: 1)*(m.venomTime>0?.65: 1)*(m.tongueSlow>0?1-ribbonTongueRules.slow:1)*(m.guard>0?.62: 1)*(m.boost>0?(m.species===10&&m!==player&&m.target?.hp>0&&sharkBlood(m.target)?Math.min(1.12, (m.dashFactor||1.45)+m.g.jet*.23): (m.dashFactor||1.45)+m.g.jet*.23): 1);
    const response=(m===player?(m.boost>0?11:8):5)/(1+Math.min(.22,.045*(m.g.growth||0)));
    if(m===player){
      m.vx=damp(m.vx,dx*v,response,dt);
      m.vz=damp(m.vz,dz*v,response,dt);
    }else{
      // Preserve NPC movement and combat balance.
      m.vx=mix(m.vx,dx*v,Math.min(1,dt*response));
      m.vz=mix(m.vz,dz*v,Math.min(1,dt*response));
    }
  }
  else{
    const braking=m===player&&m.stun<=0&&!m.heldBy?Math.exp(-6.5*dt):Math.pow(.045,dt);
    m.vx*=braking;
    m.vz*=braking;
    if(m===player&&Math.hypot(m.vx,m.vz)<.025)m.vx=m.vz=0;
  }
  m.x=clamp(m.x+(m.vx+(m.knockX||0))*dt, -W+1, W-1);
  m.z=clamp(m.z+(m.vz+(m.knockZ||0))*dt, -W+1, W-1);
  m.knockX=(m.knockX||0)*Math.pow(.025, dt);
  m.knockZ=(m.knockZ||0)*Math.pow(.025, dt);
}
function territorialStarterAI(m, dt){
  let p=player;
  if(dead||!wildHostile(m, p)||m.stun>0||m.blind>0||m.repelTime>0||m.heldBy||!visibleTo(m, p)||phasing(p)||m.hp<maxHP(m)*.30||m.energy<22)return false;
  let d=dist(m, p);
  if(d>7.5||dist(m, m.territory)>16)return false;
  m.target=p;
  m.intent='territorial';
  let dx=p.x-m.x, dz=p.z-m.z;
  steer(m, dx, dz, dt, 1.05);
  if(d<size(m)+size(p)+.45&&(m.wildAttackAt||0)<=sim){
    if(m.species===5&&electricMutation(m)){
      m.wildAttackAt=sim+5;
    }
    else if(carn(m)){
      if(attack(m))m.wildAttackAt=sim+1.6;
    }
    else{
      let hit=hurt(m, p, m.species===4?8: 5, .15, false, false, true);
      if(hit>0){
        m.energy=Math.max(0, m.energy-3);
        m.wildAttackAt=sim+2.4;
        let l=Math.max(.01, d);
        p.knockX+=dx/l*2;
        p.knockZ+=dz/l*2;
      }
    }
  }
  return true;
}
function wildCourtDuration(a, b){
  return clamp(5*Math.sqrt((size(a)+size(b))/2/1.25), 3, a.abyssEncounter?18: 10);
}
function wildCourtSafe(n){
  return n.hp>0&&n.stun<=0&&n.blind<=0&&!n.heldBy&&!phasing(n)&&n.alert<=0&&!activeAnger(n);
}
function alertFamily(v, attacker){
  if(solitaryShark(v.species)&&!greaterSharkThreat(v, attacker))return;
  if(!attacker||attacker.hp<=0||attacker.species===v.species||!carn(attacker))return;
  for(let n of mobs){
    if(n===v||n===player||n.hp<=0||n.species!==v.species||dist(n, v)>7+size(v)*2)continue;
    n.familyThreat=attacker;
    n.familyUntil=sim+6;
    n.familyVictim=v;
    n.familyOffense=false;
    n.ai=0;
  }
}
function rallyAttack(v, attacker){
  if(solitaryShark(v.species))return;
  if(!attacker||attacker.hp<=0||attacker.species===v.species)return;
  for(let n of mobs){
    if(n===v||n===player||n.hp<=0||n.species!==v.species||hostilePair(v, n)||dist(n, v)>11+size(v)*2)continue;
    n.familyThreat=attacker;
    n.familyUntil=sim+14;
    n.familyVictim=v;
    n.familyOffense=true;
    if(!(n.rivalRetreatUntil>sim))n.rival=null;
    n.ai=0;
  }
}
function familyDefense(m, dt){
  if(solitaryShark(m.species))return false;
  let a=m.familyThreat;
  if(!a||a.hp<=0||m.familyUntil<sim||dist(m, a)>18+size(a)*2||!visibleTo(m, a)||m.stun>0||m.blind>0||m.heldBy||m.gripTarget)return false;
  let kin=mobs.filter(n=>n!==m&&n.hp>0&&n.species===m.species&&dist(m, n)<9+size(m)), power=(size(m)+kin.reduce((v, n)=>v+size(n)*.65, 0))*(1+(m.g.teeth||0)*.10);
  if(!kin.length&&!m.familyOffense)return false;
  let brave=power>size(a)*(m.familyOffense?.72: 1.12)&&m.hp>maxHP(m)*.30&&m.energy>15;
  let d=dist(m, a);
  if(!brave){
    m.intent='flee';
    m.target=a;
    steer(m, m.x-a.x, m.z-a.z, dt, 1.15);
    if(d<4+size(m))activateDefense(m, a);
    return true;
  }
  m.intent='counter';
  m.target=a;
  if(carn(m)&&canHunt(m, a)){
    steer(m, a.x-m.x, a.z-m.z, dt, 1.12);
    if(prey(m)?.target===a)attack(m);
    return true;
  }
  if(!carn(m)){
    if(m.g.hardShell&&!hardActive(m)&&d<3+size(m))npcShellDefense(m);
    if(m.g.shockGene&&d<3+size(m))electricMutation(m);
    if([6, 14, 32, 36].includes(m.species))activateDefense(m, a);
    if(m.g.spikes||m.g.beak){
      steer(m, a.x-m.x, a.z-m.z, dt, .9);
    }
    else{
      steer(m, m.x-a.x, m.z-a.z, dt, 1.0);
    }
    return true;
  }
  return false;
}
// 1.2.4: hunger hysteresis prevents oscillation between hunting and eating.
const carnivoreMealRules=Object.freeze({hungry:65,satisfied:80,critical:25,contestGap:2.0});

