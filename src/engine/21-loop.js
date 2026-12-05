// ── 21 · Ciclo principal ─────────────────────────────────────────
function loop(now){
  const elapsed=now-last, mobile=controlMode==='mobile';
  let dt=Math.min(.05, elapsed/1000||0);
  last=now;
  if(!paused)update(dt);
  syncAmbience();
  if(mobile&&!paused&&mode==='play')tuneMobileQuality(elapsed,now);
  const preview=mode==='evolve'||mode==='bestiary';
  if(preview)previewClock+=dt;
  // Menus e prévias a ~30 FPS; partida em velocidade de exibição disponível.
  if(!mobile||!paused||mode!==previousRenderMode||now-lastMobileRender>=32){
    if(mode==='evolve')renderPreview(previewClock);
    else if(mode==='bestiary')renderCatalog(previewClock);
    else render(sim);
    lastMobileRender=now;previousRenderMode=mode;
  }
  if(now-hudTime>(mobile?160:110)){
    updateHUD();
    hudTime=now;
  }
  if(now>noticeTime)$('notice').classList.remove('on');
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// Read-only diagnostic surface used for local automated verification.
// ===== Debug & diagnostics =====
window.aquatica={
  mobilePerformance:()=>({mode:controlMode,renderDpr:canvas.width/Math.max(1,canvas.clientWidth),width:canvas.width,height:canvas.height,qualityScale:mobileQuality.scale,frameMs:mobileQuality.ema,estimatedFPS:1000/mobileQuality.ema}),
  colossalDefeats:()=>colossalDefeatLog.map(n=>({...n,lastHit:n.lastHit?{...n.lastHit}:null})),
  colossalProgress:()=>abyssZones.map(q=>{
    const n=mobs.find(n=>n.abyssEncounter&&n.hp>0&&n.species===q.species);
    return {species:speciesNames[q.species],defeated:defeatedColossals.has(q.species),unlocked:giantUnlocked(q),active:!!n,id:n?.id??null,hp:n?.hp??null,energy:n?.energy??null,x:n?.x??null,z:n?.z??null};
  }),
  backgroundDetails:()=>abyss.map(b=>({species:speciesNames[b.species],active:b.active,x:b.x,z:b.z,depth:b.depth,size:size(b),visible:b.active&&backgroundVisible(b),encountered:encountered.has(b.species)})),
  temperaments:()=>mobs.filter(n=>n!==player&&n.hp>0).map(n=>({id:n.id,species:speciesNames[n.species],temperament:temperamentLabels[n.temperament],stress:Math.round(n.stress||0),aggression:individualAggression(n),angerTarget:n.angerTarget?.id??null,reason:n.angerReason,energy:n.energy})),
  temperamentWeights:()=>activeSpecies.map(sp=>({species:speciesNames[sp],weights:[...temperamentWeights[sp]]})),
  
  profiles: ()=>activeSpecies.map(i=>({
    ...profile(i), name: speciesNames[i], diet: dietOf({species:i}), swimAdaptations: (swimAnatomy[i]||[]).slice(), turnDegrees: turnDegrees[i]
  }
)), snapshot: ()=>({
    generation, dna, paused, mode, oceanStage, oceanReveal: oceanReveal?{
      ...oceanReveal
    }
: null, worldWidth: W*2, backgroundColossals: abyss.filter(n=>n.active).map(n=>speciesNames[n.species]), nearbyCreatures: mobs.filter(n=>n!==player&&n.hp>0&&dist(n, player)<40).length, ecology: {
      ...eco
    },
    deathScene: deathScene?{
      ...deathScene
    }
: null, dying: dying.length, mutationChance, biome: depthAt(player.x, player.z), blind: player.blind, giants: mobs.filter(n=>n.abyssEncounter).map(n=>speciesNames[n.species]), player: {
      x: player.x, z: player.z, nut: player.nut, age: player.age, requiredNutrients: need(player), adultSize: adultSize(player), currentSize: size(player), nativeDamageMultiplier: nativeDamageScale(player), baseSpeed: speed(player), turnDegrees: turnRate(player)*180/PI, swimSpeed: speed(player)+finSwimBonus(player, 0, 1), diet: dietOf(player), species: speciesNames[player.species], ability: abilityName(player), abilityCD: player.abilityCD, rightCD: player.rightCD, phaseTime: player.phaseTime, lightTime: player.lightTime, shellClosed: player.shellClosed, maxHP: maxHP(player), mature: ready(player), partnerNearby: !!nearMate(player), energy: player.energy, hp: player.hp, g: {
        ...player.g
      }
    },
    food: food.length, foodTypes: foodTypes.map((t, i)=>({
      name: t.name, count: food.filter(f=>f.kind===i).length
    }
)), nearbyFood: food.filter(f=>dist(f, player)<21).length, carcasses: carcasses.length, patches: patches.length, pop: mobs.length, speciesPresent: new Set(mobs.filter(n=>n.hp>0).map(n=>n.species)).size, speciesInWorld: [...new Set(mobs.filter(n=>n.hp>0).map(n=>speciesNames[n.species]))], kin: mobs.filter(n=>n.species===player.species).length
  }
)
};

