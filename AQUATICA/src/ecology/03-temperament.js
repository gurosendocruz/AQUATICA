// ── 03 · Temperamento e relações entre criaturas ─────────────────────────────────────────
function initPersonality(m){
  m.temperament = rollTemperament(m.species);
  m.stress = 0;
  m.stressSensitivity = rand(.86, 1.14);
  m.stressScanAt = sim + rand(...stressSettings.scanInterval);
  m.impulseAt = sim + rand(...stressSettings.impulseInterval);
  m.angerTarget = null;
  m.angerUntil = 0;
  m.angerCooldown = 0;
  m.angerReason = '';
  m.angerHitAt = 0;
  m.spacePressure = 0;
  m.spaceScanLast = sim;
  m.spaceIntruder = null;
}
function personalityRule(m){
  return temperamentRules[m.temperament ?? 1];
}
function individualAggression(m){
  const base = profile(m).aggression;
  if(m === player || m.temperament === undefined) return base;
  const mood = clamp((m.stress || 0) / 100, 0, 1);
  if(m.temperament === 0) return clamp(base * .27 + mood * .30, 0, 1);
  if(m.temperament === 1) return clamp(base * .55 + .08 + mood * .64, 0, 1);
  return clamp(Math.max(.68, base) + mood * .26, 0, 1);
}
function activeAnger(m, target = m.angerTarget){
  return !!target && m.angerTarget === target && m.angerUntil > sim && target.hp > 0;
}
function directlyThreatened(m, n){
  return !!n && (m.aggressor === n && m.alert > 0 ||
    n.target === m && combatIntent(n) || activeAnger(n, m) ||
    m.familyThreat === n && m.familyUntil > sim || n.giantPrey === m);
}
function calmAvoidsFight(m, n){
  return m !== player && m.temperament === 0 && m.energy > stressSettings.calmHunger &&
    !activeAnger(m, n) && !directlyThreatened(m, n);
}
function angerCandidate(m, n){
  return !!n && n !== m && n.hp > 0 && !n.decorative && !phasing(n) &&
    visibleTo(m, n) && !phasing(m) && m.hp > maxHP(m) * .33 && m.energy > 16 &&
    n.hp > maxHP(n) * .22 && size(n) <= size(m) * (m.temperament === 2 ? 1.35 : 1.12) &&
    !(hardActive(n) && !m.g.teeth) && !huntAvoided(m,n) &&
    !(m.angerAvoid === n && m.angerCooldown > sim);
}
function beginAnger(m, n, reason, persistent=false){
  if(m === player || activeAnger(m) || m.angerCooldown > sim || !angerCandidate(m, n)) return false;
  // Uma discussão não interrompe uma defesa vital ou uma caça já em curso.
  if(m.heldBy || m.gripTarget || m.stun > 0 || m.blind > 0 || m.repelTime > 0 ||
    m.intent === 'mate' && m.mateHold > 0 || m.target?.hp > 0 && combatIntent(m) && m.target !== n && (!persistent || directlyThreatened(m,m.target))) return false;
  if(persistent && m.familyUntil>sim && m.familyThreat?.hp>0 && m.familyThreat!==n)return false;
  if(persistent && m.rivalRetreatUntil>sim)return false;
  clearHerbHunt(m);
  clearPack(m);
  m.rival = null;
  m.predatorContact = null;
  m.angerTarget = n;
  m.angerUntil = sim + rand(...personalityRule(m).duration);
  m.angerReason = reason;
  m.angerHitAt = sim;
  m.mateHold = 0;
  m.mateContact = null;
  m.target = n;
  m.intent = 'anger';
  m.bitePending = false;
  return true;
}
function addStress(m, n, amount, reason){
  if(m === player || m.hp <= 0 || m.temperament === undefined || !n || n === m) return;
  const rule = personalityRule(m);
  m.stress = clamp(m.stress + amount * rule.sensitivity * m.stressSensitivity, 0, 100);
  if(activeAnger(m) || m.angerCooldown > sim) return;
  // Limiar variável a cada provocação: moderados podem ignorar ou explodir.
  const spread = m.temperament === 1 ? 24 : 8;
  const limit = rule.threshold + rand(-spread, spread);
  if(m.stress >= limit) beginAnger(m, n, reason);
}
function foodCompetition(eater, item, meat){
  for(const n of mobs){
    if(n === eater || n === player || n.hp <= 0 || !visibleTo(n, eater)) continue;
    if(!(meat ? edibleCorpse(n, item) : edible(n, item))) continue;
    const wanted = n.target === item || n.energy < 76 || n.nut < need(n) * .55;
    if(!wanted || dist(n, item) > size(n) * 2 + 2.5) continue;
    // Perder a comida desejada pesa mais que apenas observar outro comer.
    addStress(n, eater, stressSettings.foodLoss * (n.target === item ? 1.15 : .64), 'Disputa por alimento');
  }
}
// Proximidade é independente dos gatilhos de ferimentos, defesa familiar e alimento.
function proximityProtected(m){
  return m.abyssEncounter || m.heldBy || m.gripTarget || m.stun>0 || m.blind>0 || m.repelTime>0 || phasing(m) ||
    m.rivalRetreatUntil>sim || m.herbRetreatUntil>sim ||
    m.familyUntil>sim && m.familyThreat?.hp>0 ||
    m.aggressor?.hp>0 && m.alert>0 ||
    m.target?.hp>0 && combatIntent(m) && directlyThreatened(m,m.target) ||
    m.herbEnemy?.hp>0 && m.herbDefenseUntil>sim;
}
function proximityAnger(m){
  return ['Proximidade insistente','Espaço invadido','Impulso de temperamento'].includes(m.angerReason);
}
function proximityPressureRate(m, gap, crowd){
  const closeness=clamp(1-gap/stressSettings.personalGap,0,1.25);
  const mood=clamp((m.stress||0)/100,0,1);
  const fatigue=clamp(1-m.energy/100,0,1);
  const injury=clamp(1-m.hp/maxHP(m),0,1);
  return (.20+1.15*closeness) * (1+.38*Math.max(0,crowd-closeness)) *
    (1+.60*mood+.28*fatigue+.40*injury) * (m.stressSensitivity||1);
}
function updatePersonality(m, dt){
  if(m === player || m.temperament === undefined) return;
  const rule = personalityRule(m);
  m.stress = Math.max(0, m.stress - rule.recovery * dt * (activeAnger(m) ? .35 : m.spaceIntruder ? .45 : 1));
  if(m.stressScanAt > sim) return;
  const elapsed=clamp(sim-(m.spaceScanLast??sim),0,1.5);
  m.spaceScanLast=sim;
  m.stressScanAt = sim + rand(...stressSettings.scanInterval);
  let nearby=null, nearest=Infinity, nearestGap=Infinity, pressure=0;
  for(const n of mobs){
    if(n===m||n.hp<=0||n.decorative||phasing(n)||!visibleTo(m,n))continue;
    const gap=dist(m,n)-contactRange(m,n);
    if(gap>stressSettings.personalGap)continue;
    if(n.species===m.species&&!solitaryShark(m.species)&&!directlyThreatened(m,n))continue;
    const weight=clamp(1-gap/stressSettings.personalGap,.18,1);
    pressure+=weight;
    // Favor the same intruder: brief encounters do not combine into a grievance.
    const score=gap-(n===m.spaceIntruder?1.1:0);
    if(score<nearest){nearest=score;nearestGap=gap;nearby=n;}
  }
  if(nearby){
    // Um novo invasor começa uma nova queixa, sem herdar o tempo do anterior.
    if(m.spaceIntruder!==nearby){m.spaceIntruder=nearby;m.spacePressure=0;}
    const protectedNow=proximityProtected(m);
    if(protectedNow||activeAnger(m)||m.angerCooldown>sim){
      m.spacePressure=Math.max(0,(m.spacePressure||0)-elapsed*stressSettings.proximityDecay);
    }else{
      const rate=proximityPressureRate(m,nearestGap,Math.min(3,pressure));
      const tolerance=stressSettings.proximityTolerance[m.temperament??1];
      m.spacePressure=Math.min(tolerance,(m.spacePressure||0)+elapsed*rate);
      // A pressão aumenta o humor geral, mas só o orçamento de proximidade dispara esta reação.
      m.stress=clamp(m.stress+stressSettings.crowding*elapsed*Math.min(1.7,pressure)*rule.sensitivity*m.stressSensitivity,0,100);
      if(m.spacePressure>=tolerance){
        if(!m.huntRecovering&&beginAnger(m,nearby,'Proximidade insistente',true))m.spacePressure=0;
        else if(!angerCandidate(m,nearby)&&!m.huntRecovering&&m.energy>18&&!(m.intent==='mate'&&m.mateHold>0)){
          m.spaceRetreat=nearby;m.spaceRetreatUntil=sim+3.5;
          m.angerCooldown=sim+6;m.spacePressure=0;
        }
      }
    }
  }else{
    m.spacePressure=Math.max(0,(m.spacePressure||0)-elapsed*stressSettings.proximityDecay);
    if(m.spacePressure<=0)m.spaceIntruder=null;
  }
  if(m.impulseAt <= sim){
    m.impulseAt = sim + rand(...stressSettings.impulseInterval);
    if(nearby && !proximityProtected(m) && !m.huntRecovering && Math.random() < rule.impulse + m.stress / 100 * rule.impulse){
      beginAnger(m, nearby, 'Impulso de temperamento');
    }
  }
}
function proximityRetreatAI(m,dt){
  const n=m.spaceRetreat;
  if(!n)return false;
  if(proximityProtected(m)||m.huntRecovering||n.hp<=0||m.spaceRetreatUntil<=sim||!visibleTo(m,n)||dist(m,n)>contactRange(m,n)+6){
    m.spaceRetreat=null;
    if(m.target===n&&m.intent==='flee'){m.target=null;m.intent='wander';m.ai=0;}
    return false;
  }
  clearHerbHunt(m);clearPack(m);m.bitePending=false;
  m.target=n;m.intent='flee';m.mateHold=0;m.mateContact=null;
  tacticalSkill(m,n,true);
  steer(m,m.x-n.x,m.z-n.z,dt,1.12);
  return true;
}
function endAnger(m){
  const old = m.angerTarget;
  m.angerAvoid = old;
  m.angerTarget = null;
  m.angerUntil = 0;
  m.angerReason = '';
  m.angerCooldown = sim + rand(...stressSettings.cooldown);
  m.stress *= .38;
  if(m.target === old && m.intent === 'anger'){
    m.target = null;
    m.intent = 'wander';
    m.bitePending = false;
    m.ai = 0;
  }
}
function personalityCombat(m, dt){
  const n = m.angerTarget;
  if(!n) return false;
  if(proximityAnger(m)&&(proximityProtected(m)||m.huntRecovering)){endAnger(m);return false;}
  if(!activeAnger(m) || !angerCandidate(m, n) || dist(m, n) > contactRange(m, n) + 9 ||
    m.rivalRetreatUntil > sim || m.energy < 16 || m.hp <= maxHP(m) * .33 ||
    (m.aggressor?.hp > 0 && m.aggressor !== n && m.alert > 0 && size(m.aggressor) > size(m) * 1.25)){
    endAnger(m);
    return false;
  }
  m.target = n;
  m.intent = 'anger';
  const dx = n.x - m.x, dz = n.z - m.z, d = Math.hypot(dx, dz);
  const reach = carn(m)?biteApproachRange(m,n):contactRange(m,n);
  tacticalSkill(m, n, false);
  if(m.gripTarget || hardActive(m)){ steer(m, 0, 0, dt); return true; }
  if(d > reach + .22){ steer(m, dx, dz, dt, 1.05); return true; }
  turnToward(m, carn(m)?biteAim(m,n):Math.atan2(dx, dz), dt);
  steer(m, 0, 0, dt);
  if(carn(m)){
    if(prey(m)?.target === n) attack(m);
  }else if(m.angerHitAt <= sim){
    // Herbívoros brigam com encontrões, espinhos e bicos; não ganham mordida.
    m.angerHitAt = sim + rand(1.1, 1.7);
    const force = clamp(size(m) / Math.max(.4, size(n)), .35, 1.7);
    const damage = (3.5 + Math.min(5, (m.g.beak || 0) * 1.2 + (m.g.spikes || 0) * .55)) * force;
    m.energy = Math.max(0, m.energy - 1.5);
    hurt(m, n, damage, 0, false, false, true);
    pushAway(m, n, 2.5 * force);
  }
  return true;
}
// ============================================================================
// FIM — personalidade individual
// ============================================================================

// Mild selection by acquired traits; innate anatomy and base attributes do not count.
function adaptationWeight(m){
  let g=m.g, sp=m.species, p=profile(sp), pred=carn(m), hunt=pred&&sp!==16&&p.tactic!=='scavenge';
  let level=(key, base=0)=>Math.min(3, Math.max(0, (g[key]||0)-base));
  let teethBase=({
    3: 1, 10: 2, 19: 2, 20: 2, 26: 1, 27: 4, 28: 3, 29: 2
  }
)[sp]||0;
  let a=mobility.reduce((sum,k)=>sum+level(k,(m.lineage||m===player?starterSwimCount:wildSwimCount)(sp,k)),0)*(pred?.55: .80)+level('spikes', sp===12?6: 0)*(pred?.24: .64)+level('teeth', teethBase)*(hunt?.82: .22)+level('beak', sp===33?1: 0)*(!pred?.90: 0)+level('glow', [19, 26, 28, 29, 36].includes(sp)?1: 0)*.20+level('hardShell', [4, 17, 24].includes(sp)?1: 0)*.38+level('shockGene', sp===5?1: 0)*.69+level('growth')*(hunt?.37: .16)+level('repelGene')*.42+level('venomGene')*(g.spikes?.36: 0)+level('bloodGene')*(hunt?.36: 0);
  return clamp(.94+.12*(1-Math.exp(-a/2.4)), .94, 1.06);
}
function selectionWeights(alive){
  let sums=Array(speciesNames.length).fill(0), counts=Array(speciesNames.length).fill(0);
  for(let n of alive){
    if(n===player||n.abyssEncounter||n.hp<=0)continue;
    sums[n.species]+=adaptationWeight(n);
    counts[n.species]++;
  }
  return sums.map((v, i)=>counts[i]?v/counts[i]: 1);
}
function selectLineage(kin){
  if(!kin.length)return null;
  let weights=kin.map(adaptationWeight), r=rand(0, weights.reduce((a, b)=>a+b, 0));
  for(let i=0; i<kin.length; i++){
    r-=weights[i];
    if(r<=0)return kin[i];
  }
  return kin[kin.length-1];
}
function weightedSpecies(pool, counts=null, selection=null){
  let list=pool.filter(i=>profile(i).rarity<4);
  if(!list.length)return normalSpecies()[0];
  let weights=list.map(i=>rarityWeights[profile(i).rarity]*(i===10?.32: i===20?1.35: 1)*(carn({
    species: i
  }
)?.72: 1.45)/(counts?1+counts[i]*.45: 1)*(selection?selection[i]: 1)), r=rand(0, weights.reduce((a, b)=>a+b, 0));
  for(let i=0; i<list.length; i++){
    r-=weights[i];
    if(r<=0)return list[i];
  }
  return list[list.length-1];
}
const geneLimit=8, mutationChance=.15;
function upgradeLimit(k,sp){
  // Mantém nível 8 para peixes; membros múltiplos ganham quatro níveis após o conjunto completo.
  return mobility.includes(k)&&Number.isInteger(sp)?Math.max(geneLimit,physicalSwimLimit(sp,k)+4):geneLimit;
}
// Generational health follows adult size, excluding the existing additive growth-gene HP bonus.
function grownRatio(m){
  return Math.max(1, adultSize(m)/Math.max(.1, m.g.size));
}
function maxHP(m){
  let lv=m.g.growth||0, genRatio=Math.max(1, grownRatio(m)/(1+.22*lv));
  return Math.round(profile(m).hp*Math.pow(genRatio, .65)+35*lv);
}
// Only native damage components receive this extra size-based multiplier.
function nativeDamageScale(m){
  return Math.min(4.5, Math.sqrt(grownRatio(m)));
}
// Veneno: +3% por geração após a primeira, até +60%. Usa a geração do atacante.
function venomGenerationScale(m){
  return 1+Math.min(.60,.03*Math.max(0,(m.gen||1)-1));
}
function shockDamage(m){
  let lv=m.g.shockGene||0;
  return m.species===5?20*nativeDamageScale(m)+6*Math.max(0, lv-1): 14+6*lv;
}
function nativeGripDamage(m){
  return (m.species===7?9: m.species===18?5: m.species===26?11+Math.min(5, size(m)*.6): 18)*nativeDamageScale(m);
}
function rollMutation(g, wild=false, sp=player?.species){
  if(Math.random()>=mutationChance)return '';
  let pool=mutationDefs.filter(([k])=>(k!=='repelGene'||!meatEaterSpecies(sp))&&(k!=='bloodGene'||meatEaterSpecies(sp))&&(g[k]||0)<geneLimit), weights=pool.map(([k])=>wild?({
    hardShell: 2, shockGene: 4, growth: 4, repelGene: 2, venomGene: 2, bloodGene: 2
  }
  [k]||1): 1);
  if(!pool.length)return '';
  let r=Math.random()*weights.reduce((a, b)=>a+b, 0), i=0;
  while(i<pool.length-1&&r>=weights[i])r-=weights[i++];
  let [k, label]=pool[i];
  g[k]=(g[k]||0)+1;
  return label+' · nível '+g[k]+({
    hardShell: ' (proteção reforçada)', shockGene: ' (descarga mais forte)', growth: ' (+35 vida, corpo maior e mais pesado)', repelGene: ' (R · clarão de repulsão)', venomGene: ' (espinhos envenenam ao ferir; dano cresce por geração)', bloodGene: ' (F · rastrear sangue na água e finalizar presas feridas)'
  }
  [k]||'');
}
function hardActive(m){
  return !!(m.g?.hardShell&&m.shellClosed);
}
function npcShellDefense(m){
  if(m===player||!m.g.hardShell||m.shellClosed||m.hp<=0||m.energy<12||(m.shellRetryAt||0)>sim)return false;
  m.shellClosed=true;
  m.shellOpenedAt=sim+(naturalShellLevel(m.species)?5.5: 3.5);
  escapeGrip(m);
  return true;
}
function updateNpcShell(m){
  if(m===player||!m.shellClosed)return;
  let danger=m.spinTime>0||m.alert>0||mobs.some(v=>v!==m&&v.hp>0&&v.target===m&&['hunt', 'counter'].includes(v.intent)&&dist(v, m)<8);
  if(!danger||m.energy<12||sim>=(m.shellOpenedAt??sim)){
    m.shellClosed=false;
    m.shellRetryAt=sim+(naturalShellLevel(m.species)?3: 6);
    m.ai=0;
  }
}
function toggleShell(m){
  if(!m.g.hardShell)return false;
  if(m!==player){
    if(!m.shellClosed)return npcShellDefense(m);
    return false;
  }
  if(!m.shellClosed&&m.stun>0)return false;
  m.shellClosed=!m.shellClosed;
  if(m.shellClosed)escapeGrip(m);
  if(m===player)say(m.shellClosed?'Carapaça fechada · botão direito para sair': 'Carapaça aberta');
  return true;
}
function electricMutation(m){
  if(!m.g.shockGene||m.shockCD>0||m.stun>0||hardActive(m)||m.energy<8)return false;
  let lv=m.g.shockGene, r=size(m)*(2.5+.28*Math.log2(1+lv));
  m.shockCD=5;
  m.shock=1;
  m.energy-=8;
  abilityFX.push({
    kind: 'electric', x: m.x, z: m.z, r, t: 0, life: 1, angle: m.angle, id: m.id
  }
);
  for(let n of mobs)if(n!==m&&n.hp>0&&(n.species!==m.species||hostilePair(m, n))&&dist(m, n)<r+size(n)*.4)hurt(m, n, shockDamage(m), Math.random()<Math.min(.85, .45+.08*lv)? .8+.35*lv: 0, false, true);
  if(m===player)say('Descarga elétrica');
  return true;
}
function genome(species, allowMutation=true){
  let g={
    speciesId: species,
    size: rand(.85, 1.12), length: rand(.85, 1.2), width: rand(.85, 1.1), eye: 1, hue: rand(-.12, .12), tail: 1, caudal: 0, tentacle: 0, flagellum: 0, paddle: 0, crest: .3, pattern: rand(.1, 1), body: 1, limbs: 1, teeth: 0, shell: 0, fins: 0, spikes: 0, venom: 0, gills: 0, sense: 0, filter: 0, muscle: 0, glow: 0, camouflage: 0, electric: 0, inflate: 0, sonar: 0, vision: 0, armor: 0, jet: 0, beak: 0, hardShell: 0, shockGene: 0, growth: 0, repelGene: 0, venomGene: 0, bloodGene: 0
  };
  let base={
    2: [2.3, 1, 1], 3: [1.6, 1, 1], 4: [1.5, 0, 0], 5: [1.8, 0, 0], 7: [1.8, 0, 0], 8: [2.2, 1, 0], 9: [1.8, 0, 0], 10: [4, 2, 2], 11: [2.1, 0, 1], 12: [2, 0, 0], 13: [2.8, 0, 1], 14: [2, 0, 2], 15: [2, 0, 0], 16: [.95, 0, 0], 17: [1.35, 0, 0], 18: [2.1, 0, 0], 19: [2.4, 2, 0], 20: [3.6, 2, 1], 21: [1.55, 0, 0], 22: [1.5, 0, 0], 23: [2.3, 0, 0], 24: [1.7, 0, 0], 25: [1.25, 0, 0], 26: [5.4, 1, 0], 27: [9.2, 4, 2], 28: [7.4, 3, 1], 29: [13, 2, 0], 30: [.57, 0, 0], 31: [1.05, 0, 0], 32: [.64, 0, 0], 33: [1.23, 0, 0], 34: [.93, 0, 0], 35: [.73, 0, 0], 36: [.62, 0, 0], 37: [.48, 0, 0]
  }
  [species];
  if(base){
    g.size=base[0]*rand(.86, 1.16);
    g.teeth=base[1];
    g.fins=0;
    /* native fins are already part of each model */
  }
  if(species===12||species===9){
    g.inflate=1;
    g.spikes=2;
  }
  if(species===10||species===14)g.length=1.35;
  if(species===11||species===13)g.width=1.4;
  if([19, 23].includes(species))g.length=1.24;
  if(species===22)g.spikes=3;
  if(species===19)g.glow=1;
  if([17, 24].includes(species))g.hardShell=1;
  g.size=profile(species).body*rand(.90, 1.10);
  if(species===33){
    g.beak=1;
    g.mounts={
      beak: [{
        t: .985, phi: 0
      }
]
    };
  }
  if(species===36)g.glow=1;
  if(species===14)g.jet=1;
  if(allowMutation)rollMutation(g, true, species);
  seedLocomotion(species, g, allowMutation);
  innateGenome(species,g);
  // Variantes físicas no nascimento, sem alterar a chance de mutações especiais.
  if(allowMutation&&Math.random()<.40)randomPart(g,true,species);
  if(allowMutation&&Math.random()<.10)randomPart(g,true,species);
  return g;
}
const STARTERS=[0, 3, 4, 12, 5, 18];
// ===== Dietas: herbívoros, carnívoros e onívoros =====
const OMNIVORES=new Set([7, 12, 24]);
const CARNIVORES=new Set([2, 3, 5, 8, 10, 11, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29]);
function meatEaterSpecies(sp){return CARNIVORES.has(sp)||OMNIVORES.has(sp);}
function omn(m){return OMNIVORES.has(m.species);}
function herb(m){return !meatEaterSpecies(m.species);}

