// ── 05 · Genética e anatomia das origens ─────────────────────────────────────────
function starterGenome(sp){
  let g=genome(sp);
  for(let [k] of upgrades)g[k]=0;
  g.mounts={
  };
  for(let [k] of mutationDefs)g[k]=0;
  for(const k of swimAnatomy[sp]||[]){
    g[k]=starterSwimCount(sp,k);
    g.mounts[k]=slotsFor(g,k);
  }
  g=innateGenome(sp, Object.assign(g, {
    size: rand(.96, 1.04)*({
      0: 1, 3: 1.06, 4: 1.12, 12: 1.08, 5: 1.02, 18: 1.12
    }
    [sp]||1), length: rand(.93, 1.07), width: rand(.93, 1.07), hue: rand(-.07, .07)
  }
));
  return normalizeGenomeMounts(sp,g);
}
function innateGenome(sp, g){
  g.speciesId=sp;
  g.repelGene=g.repelGene||0;
  g.venomGene=g.venomGene||0;
  g.bloodGene=meatEaterSpecies(sp)?clamp(g.bloodGene||0, 0, geneLimit): 0;
  if(sp===18&&g.tentacle<4){
    g.tentacle=4;
    g.mounts={
      ...(g.mounts||{
      }
), tentacle: octopusMounts(4)
    };
  }
  let base=({
    0: ['flagellum', 1], 4: ['paddle', 4], 5: ['tentacle', JELLY_START_TENTACLES]
  }
)[sp];
  if(base&&!(g[base[0]]>=base[1])){g[base[0]]=base[1];g.mounts=g.mounts||{};g.mounts[base[0]]=slotsFor(g,base[0]);}
  for(let k of mobility){
    g[k]=upgradeAllowed(k, sp)?clamp(g[k]||0, 0, upgradeLimit(k,sp)): 0;
    if(g.mounts)g.mounts[k]=slotsFor(g, k);
  }
  if(meatEaterSpecies(sp)){
    g.repelGene=0;
    g.beak=0;
    if(g.mounts)g.mounts={
      ...g.mounts, beak: []
    };
  }
  if(!meatEaterSpecies(sp)){
    g.teeth=0;
    if(g.mounts)g.mounts.teeth=[];
  }
  if(sp===3)g.teeth=Math.max(1, g.teeth||0);
  if([4, 17, 24].includes(sp))g.hardShell=Math.max(1, g.hardShell||0);
  if(sp===5)g.shockGene=Math.max(1, g.shockGene||0);
  if(sp===12){
    g.inflate=1;
    g.spikes=Math.max(6, g.spikes||0);
    let a=g.mounts?.spikes||[], natural=[-.48, 0, .48].flatMap(t=>[{
      t, phi: PI/2
    },
    {
      t, phi: 3*PI/2
    }
]);
    g.mounts={
      ...(g.mounts||{
      }
), spikes: Array.from({
        length: g.spikes
      },
      (_, i)=>i<6&&!a[i]?natural[i]: cleanMount('spikes', a[i]||natural[i%6]))
    };
  }
  return normalizeGenomeMounts(sp,g);
}
const starterMoves={
  0: ['dash', 'Sucção alimentar'], 3: ['reefDash', '—'], 4: ['triloDash', 'Carapaça dura'], 12: ['dash', 'Inflar'], 5: ['phase', 'Choque elétrico'], 18: ['reefDash', 'Constrição']
};
const leftNames={
  dash: 'Impulso', reefDash: 'Nado rápido', triloDash: 'Remada rápida', light: 'Corpo leve', phase: 'Intangibilidade'
};
function leftName(m){
  return leftNames[starterMoves[m.species]?.[0]]||'Impulso';
}
function rightName(m){
  return starterMoves[m.species]?.[1]||abilityName(m);
}
function phasing(m){
  return (m?.phaseTime||0)>0;
}
function canHunt(m, n, mealContest=false){
  if(!n || n===m || !(n.hp>0) || (!mealContest&&m.mealRival!==n&&calmAvoidsFight(m, n))) return false;
  if(m!==player&&n.rivalRetreatUntil>sim&&n.rivalRetreatFrom===m)return false;
  if(m!==player&&m.herbHuntAvoid===n&&m.herbHuntRetry>sim)return false;
  if(n.decorative||(!visibleTo(m, n))||(m.species===20&&!carn(n)&&m.energy>=herbivorePredation.hammerEnergy&&m.herbHuntTarget!==n)||phasing(n)||(m.species===3&&size(n)>size(m)*1.15&&!(m.familyOffense&&m.familyThreat===n&&m.familyUntil>sim)))return false;
  return !(m!==player&&(huntAvoided(m,n)||hardActive(n)&&!m.g.teeth&&m.shellAvoid?.id===n.id&&m.shellAvoid.until>sim));
}
function upgradeAllowed(k, sp){
  return (k!=='beak'||!meatEaterSpecies(sp))&&(k!=='teeth'||meatEaterSpecies(sp))&&(!mobility.includes(k)||(swimAnatomy[sp]||[]).includes(k));
}

// ===== Genética selvagem: espinhos raros, laterais e limitados =====
const wildAdaptationRules={spikeChance:.18, inheritedSpikeChance:.55, spikeLimit:4, pufferSpikes:8};
function wildSpikeLimit(sp){
  return sp===12?wildAdaptationRules.pufferSpikes:wildAdaptationRules.spikeLimit;
}
function wildSpikeSlots(sp){
  if(sp===12)return pairedMounts([-.48,0,.48,-.78,.78]);
  // Evita boca, extremidades e focinhos: apenas flancos do tronco.
  return pairedMounts(attachmentProfile(sp).spikes.filter(t=>t>=-.85&&t<=.70));
}
function normalizeWildGenome(sp,g){
  completeWildLocomotion(sp,g);
  normalizeGenomeMounts(sp,g);
  const limit=wildSpikeLimit(sp);
  const old=slotsFor(g,'spikes').slice(0,limit);
  const result=[];
  if(sp===12)result.push(...wildSpikeSlots(sp).slice(0,6));
  {
    for(const p of old){
      if(result.length>=limit)break;
      if(result.some(q=>sameAttachment(q,p)))continue;
      const free=wildSpikeSlots(sp).filter(q=>!result.some(r=>sameAttachment(r,q)));
      // Um espinho por flanco antes de repetir o mesmo lado.
      const opposite=free.filter(q=>!result.some(r=>Math.sin(r.phi)*Math.sin(q.phi)>0));
      const q=nearestAttachment(opposite.length?opposite:free,p);
      if(q)result.push(q);
    }
  }
  g.spikes=result.length;
  g.mounts.spikes=result;
  return g;
}
function randomPart(g, naturalSpawn=false, sp=player?.species){
  normalizeWildGenome(sp,g);
  const freeSpikes=wildSpikeSlots(sp).filter(p=>!slotsFor(g,'spikes').some(q=>sameAttachment(p,q)));
  const allowSpike=g.spikes<wildSpikeLimit(sp)&&freeSpikes.length>0&&Math.random()<(naturalSpawn?wildAdaptationRules.spikeChance:wildAdaptationRules.inheritedSpikeChance);
  let opts=upgrades.filter(([k])=>upgradeAllowed(k, sp)&&g[k]<upgradeLimit(k,sp)&&(!naturalSpawn||k!=='glow')&&
    (k!=='spikes'||allowSpike)&&(!naturalSpawn||!mobility.includes(k))&&
    (automaticOrgan(k,g)||availableAttachments(sp,k,g).length>0));
  if(!opts.length)return '';
  let move=opts.filter(([k])=>mobility.includes(k)), pool=move.length&&Math.random()<.58?move: opts;
  let [k]=pool[Math.floor(rand(0, pool.length))], label=adaptationName(k, g), before=g[k]||0;
  let free=k==='spikes'?wildSpikeSlots(sp).filter(p=>!slotsFor(g,k).some(q=>sameAttachment(p,q))):availableAttachments(sp,k,g);
  if(k==='spikes'&&g.spikes===1){
    const old=slotsFor(g,k)[0];
    const opposite=free.filter(p=>Math.sin(p.phi)*Math.sin(old.phi)<0);
    if(opposite.length)free=opposite;
  }
  const mount=free.length?free[Math.floor(Math.random()*free.length)]:attachmentSlots(sp,k)[0];
  addPart(g,k,mount);
  normalizeWildGenome(sp,g);
  return (g[k]||0)>before?label:'';
}
function shuffleOffers(g, sp=player?.species){
  let a=upgrades.filter(([k])=>upgradeAllowed(k, sp)&&g[k]<upgradeLimit(k,sp)&&(automaticOrgan(k,g)||availableAttachments(sp,k,g).length>0));
  for(let i=a.length-1; i>0; i--){
    let j=Math.floor(rand(0, i+1));
    [a[i], a[j]]=[a[j], a[i]];
  }
  let result=a.slice(0, 3);
  if(!result.some(([k])=>mobility.includes(k))){
    let m=a.find(([k])=>mobility.includes(k));
    if(m)result[result.length-1]=m;
  }
  return result;
}
const mobility=['caudal', 'fins', 'tentacle', 'flagellum', 'paddle'];
// Locomotion follows each species' actual anatomy. Native weapons and tails remain separate.
const swimAnatomy={
  0: ['flagellum'], 1: ['flagellum'], 2: ['caudal'], 3: ['caudal'], 4: ['paddle'], 5: ['tentacle'], 6: [], 7: ['paddle'], 8: ['fins'], 9: [], 10: ['caudal'], 11: ['fins'], 12: ['caudal'], 13: ['fins'], 14: ['caudal'], 15: ['tentacle', 'fins'], 16: ['fins'], 17: ['tentacle'], 18: ['tentacle'], 19: ['fins'], 20: ['fins'], 21: ['fins'], 22: ['fins'], 23: ['fins'], 24: ['paddle'], 25: ['tentacle'], 26: ['tentacle', 'fins'], 27: ['fins'], 28: ['fins'], 29: ['tentacle'], 30: [], 31: ['caudal'], 32: ['fins'], 33: ['caudal'], 34: ['caudal'], 35: ['tentacle'], 36: [], 37: []
};
// ============================================================================
// ANATOMIA DAS ADAPTAÇÕES — tabela única para editor, nascimento e herança
// t: posição longitudinal no corpo sólido (-1 traseira, +1 frente).
// Pares laterais usam PI/2 e 3PI/2. Medidas de barbatanas em unidades do corpo.
// Cada linha: locomoção, espinhos, dimensões de nadadeira, lanterna, espinho frontal.
// ============================================================================
const attachmentProfiles = {
  0: {move:[-.985,-.72,-.43,-.15], spikes:[-.65,-.32,.22,.57], fin:[.48,.25,.07], glow:0.48, front:true}, // Célula
  3: {move:[-.58,-.38,.38], spikes:[-.66,-.40,.33,.62], fin:[1.02,.54,.10], glow:0.48, front:true}, // Recife
  4: {move:[-.38,.32,-.02,-.62], spikes:[-.79,-.22,.16,.69], fin:[.68,.22,.07], glow:0.48, front:true}, // Trilobita
  5: {move:[-.65,-.20,.26,.65], spikes:[-.83,-.40,.10,.46], fin:[.45,.20,.06], glow:0.35, front:false}, // Água-viva
  6: {move:[], spikes:[-.76,-.36,.22,.63], fin:[.43,.15,.05], glow:0.55, front:true}, // Verme
  7: {move:[-.58,-.24,.10,.42], spikes:[-.78,-.40,.29,.70], fin:[.65,.19,.08], glow:0.4, front:false}, // Crustáceo
  10: {move:[-.28,-.06,.18], spikes:[-.64,-.39,.35,.65], fin:[1.03,.56,.10], glow:0.56, front:true}, // Primitivo
  11: {move:[-.45,-.16,.14], spikes:[-.66,-.30,.32,.64], fin:[.83,.48,.065], glow:0.48, front:false}, // Raia
  12: {move:[-.58,-.34,.38], spikes:[-.48,0,.48,-.78,.78], fin:[1.02,.54,.10], glow:0.4, front:true}, // Baiacu
  14: {move:[-.32,-.12,.12], spikes:[-.66,-.43,.32,.58], fin:[.78,.38,.075], glow:0.5, front:true}, // Veloz
  15: {move:[.08,.32,.55,.72], spikes:[-.68,-.40,-.12,.23], fin:[.65,.42,.075], glow:0.32, front:false}, // Lula
  16: {move:[-.30,-.08,.16], spikes:[-.58,-.28,.18,.46], fin:[.37,.22,.05], glow:0.48, front:false}, // Cavalo-marinho
  17: {move:[.38,.50,.62,.74], spikes:[-.70,-.40,-.12,.20], fin:[.42,.23,.07], glow:0.42, front:false}, // Náutilo
  18: {move:[.58,-.58,.03,-.87], spikes:[-.72,-.29,.29,.72], fin:[.45,.25,.07], glow:0.36, front:false}, // Polvo
  19: {move:[-.30,-.08,.16], spikes:[-.65,-.38,.30,.56], fin:[.63,.40,.08], glow:0.48, front:false}, // Pescador
  20: {move:[-.40,-.18,.05], spikes:[-.66,-.32,.24,.52], fin:[.85,.52,.085], glow:0.38, front:false}, // Martelo
  23: {move:[.18,.37,.57], spikes:[-.68,-.32,.30,.66], fin:[.39,.31,.06], glow:0.55, front:false}, // Fita
  24: {move:[-.63,-.28,.10,.48], spikes:[-.78,-.44,.29,.70], fin:[.49,.17,.07], glow:0.42, front:false}, // Isópode
  25: {move:[-.63,-.20,.22,.63], spikes:[-.76,-.40,.37,.76], fin:[.42,.21,.06], glow:0.34, front:false}, // Anêmona
  26: {move:[.30,.45,.60,.73], spikes:[-.70,-.43,-.15,.16], fin:[.55,.34,.07], glow:0.42, front:false}, // Lula gigante
  27: {move:[-.32,-.09,.17], spikes:[-.68,-.40,.30,.61], fin:[1.06,.53,.10], glow:0.52, front:true}, // Megalodon
  28: {move:[-.34,-.12,.10], spikes:[-.70,-.45,-.10,.32], fin:[.74,.39,.08], glow:0.34, front:false}, // Duende
  29: {move:[-.62,-.28,.08,.42], spikes:[-.70,-.34,.20,.57], fin:[.50,.27,.08], glow:0.36, front:false}, // Kraken
  30: {move:[], spikes:[-.62,-.31,.31,.62], fin:[.38,.20,.05], glow:0.42, front:false}, // Salpa
  31: {move:[-.28,-.08,.14], spikes:[-.62,-.40,.31,.60], fin:[.65,.35,.07], glow:0.5, front:true}, // Coelho
  32: {move:[-.32,-.10,.13], spikes:[-.65,-.32,.32,.60], fin:[.73,.47,.06], glow:0.48, front:true}, // Borboleta
  33: {move:[-.32,-.12,.13], spikes:[-.65,-.40,.26,.52], fin:[.69,.39,.08], glow:0.48, front:false}, // Papagaio
  34: {move:[-.32,-.14,.10], spikes:[-.55,-.28,.27,.57], fin:[.60,.43,.075], glow:0.48, front:false}, // Cirurgião
  35: {move:[-.64,-.22,.22,.64], spikes:[-.79,-.42,.38,.78], fin:[.42,.22,.06], glow:0.35, front:false}, // Medusa
  36: {move:[], spikes:[-.64,-.33,.33,.64], fin:[.40,.23,.06], glow:0.42, front:false}, // Ctenóforo
  37: {move:[], spikes:[-.58,-.25,.25,.58], fin:[.38,.22,.06], glow:0.38, front:false}, // Larva
};
function attachmentProfile(sp){
  return attachmentProfiles[sp]||attachmentProfiles[0];
}
function pairedMounts(rows){
  return rows.flatMap(t=>[{t,phi:PI/2},{t,phi:3*PI/2}]);
}
// ===== Locomoção: encaixes físicos fixos e níveis de propulsão =====
// Barbatanas: um par por espécie. t é a posição longitudinal, igual nos dois lados.
const fixedFinRows={2:-.085,3:-.085,8:-.12,10:-.085,11:-.067,12:-.128,13:-.067,14:-.085,
  15:-.50,16:-.04,19:-.16,20:-.085,21:-.12,22:-.12,23:.30,26:-.60,27:-.067,28:-.13,
  31:-.10,32:0,33:-.10,34:-.10};
// Estes membros já são desenhados integralmente pelo modelo natural; não duplicar.
const completeNativeLocomotion={7:['paddle'],15:['tentacle'],17:['tentacle'],24:['paddle'],25:['tentacle'],26:['tentacle'],29:['tentacle'],35:['tentacle']};
// Água-viva: anel radial regular, independente da proporção longitudinal do genoma.
// Água-viva: recupera a anatomia selvagem de 0.0.93 (11 tentáculos naturais).
const JELLY_WILD_TENTACLES=11, JELLY_START_TENTACLES=JELLY_WILD_TENTACLES-4;
function jellyTentacleSlots(count){
  const n=clamp(Math.floor(count||JELLY_START_TENTACLES),JELLY_START_TENTACLES,JELLY_WILD_TENTACLES);
  return Array.from({length:n},(_,i)=>{
    const a=PI/2-i*TAU/n;
    return {t:Math.cos(a),phi:Math.sin(a)>=0?PI/2:3*PI/2};
  });
}
function jellyTentacleAngle(slot){
  return Math.atan2(Math.sign(Math.sin(slot.phi))*Math.sqrt(Math.max(0,1-slot.t*slot.t)),slot.t);
}
function fixedSwimSlots(sp,k){
  if(!upgradeAllowed(k,sp))return [];
  if((completeNativeLocomotion[sp]||[]).includes(k))return [];
  if(k==='caudal'||k==='fins')return pairedMounts([fixedFinRows[sp]??-.12]);
  if(sp===18&&k==='tentacle')return octopusMounts(8);
  if(sp===5&&k==='tentacle')return jellyTentacleSlots(JELLY_WILD_TENTACLES);
  if(isModularSwim(sp,k))return modularSpawnPoints();
  return pairedMounts(attachmentProfile(sp).move);
}
// A Célula Ancestral é modular: somente o flagelo próprio, livre sobre a superfície.
const CELL_FLAGELLA_MAX=8;
function isModularSwim(sp,k){return sp===0&&k==='flagellum';}
function freeCellMount(p){
  return {t:clamp(Number.isFinite(p?.t)?p.t:0,-.985,.985),phi:((Number.isFinite(p?.phi)?p.phi:0)%TAU+TAU)%TAU};
}
// Contorno horizontal completo: flancos e polos frontal/traseiro, nunca dorso/ventre.
// t=±1 é um polo único, com phi=0 apenas como marcador (não é dorso).
function horizontalSpikeMount(p){
  const t=clamp(Number.isFinite(p?.t)?p.t:0,-1,1);
  const phi=Number.isFinite(p?.phi)?p.phi:0;
  if(Math.abs(t)>=1-1e-10)return {t:Math.sign(t),phi:0};
  return {t,phi:Math.sin(phi)<-1e-8?3*PI/2:PI/2};
}
function isHorizontalSpikeMount(p){
  return isMount(p)&&Number.isFinite(p.t)&&Number.isFinite(p.phi)&&Math.abs(p.t)<=1&&
    (Math.abs(p.t)===1?Math.abs(p.phi)<1e-6:Math.abs(Math.cos(p.phi))<1e-6);
}
function horizontalSpikeAtAngle(a){return horizontalSpikeMount({t:Math.cos(a),phi:Math.sin(a)<0?3*PI/2:PI/2});}
function horizontalSpikeAngle(p){return Math.atan2(Math.sign(Math.sin(p.phi))*Math.sqrt(Math.max(0,1-p.t*p.t)),p.t);}
function horizontalSpikePoints(){
  return Array.from({length:160},(_,i)=>horizontalSpikeAtAngle(i*TAU/160));
}
function modularSpawnPoints(){
  const result=[];
  for(const t of [-.90,-.65,-.35,0,.35,.65,.90])for(let j=0;j<12;j++)result.push({t,phi:j*TAU/12});
  return result;
}
function cellMountVector(p){const r=Math.sqrt(Math.max(0,1-p.t*p.t));return [r*Math.sin(p.phi),r*Math.cos(p.phi),p.t];}
function cellMountClear(p,occupied){
  const a=cellMountVector(p);
  return occupied.every(q=>Math.hypot(...cellMountVector(q).map((v,i)=>v-a[i]))>.19);
}
function physicalSwimLimit(sp,k){
  return isModularSwim(sp,k)?CELL_FLAGELLA_MAX:fixedSwimSlots(sp,k).length;
}
function attachmentSlots(sp,k){
  const a=attachmentProfile(sp);
  if(k==='spikes')return [...pairedMounts(a.spikes),{t:1,phi:0},{t:-1,phi:0}];
  if(k==='teeth')return [{t:.91,phi:PI/2}];
  if(k==='beak')return [{t:.985,phi:0}];
  if(k==='glow')return [{t:a.glow,phi:0}];
  return mobility.includes(k)?fixedSwimSlots(sp,k):[];
}
function sameAttachment(a,b){
  return !!a&&!!b&&Math.abs(a.t-b.t)<.002&&Math.abs(Math.sin(a.phi)-Math.sin(b.phi))<.002&&Math.abs(Math.cos(a.phi)-Math.cos(b.phi))<.002;
}
function availableAttachments(sp,k,g,ignore=-1){
  if(sp===5&&k==='tentacle')return []; // anel redistribuído automaticamente a cada novo tentáculo
  const occupied=slotsFor(g,k).filter((_,i)=>i!==ignore);
  if(k==='spikes')return occupied.length>=upgradeLimit(k,sp)?[]:horizontalSpikePoints().filter(p=>cellMountClear(p,occupied));
  if(isModularSwim(sp,k))return occupied.length>=CELL_FLAGELLA_MAX?[]:modularSpawnPoints().filter(p=>cellMountClear(p,occupied));
  return attachmentSlots(sp,k).filter(p=>!occupied.some(q=>sameAttachment(p,q))&&
    (!['caudal','fins'].includes(k)||!occupied.some(q=>Math.sin(q.phi)*Math.sin(p.phi)>0)));
}

