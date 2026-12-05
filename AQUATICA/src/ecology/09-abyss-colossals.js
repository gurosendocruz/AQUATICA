// ── 09 · Ecossistema abissal e colossais ─────────────────────────────────────────
function startOpeningSquid(){
  const b=abyss.find(q=>q.species===26);
  if(!b||giantUnlocked(b.zone))return;
  b.renderSize=backgroundRenderSize(b);
  b.depth=backgroundLayerDepth(b);
  // Compensa a inclinação da câmera para mostrar parte da cabeça e do corpo.
  b.x=player.x-9;
  b.z=player.z+(b.depth+.65*size(b))*15/35-2;
  b.anchorX=b.x;
  b.anchorZ=b.z;
  b.angle=PI/2;
  b.pass={goal:{x:b.x+15,z:b.z+2},elapsed:0,velocity:backgroundMotion[b.species].speed*.65,pauseUntil:0,pauseAt:rand(7,15),stage:'roam'};
  b._at=undefined; b._px=b.x; b._pz=b.z; b._sf=0;
  b.active=true;
}
// DISTRIBUIÇÃO DOS COLOSSOS DECORATIVOS
// A lula é a presença inicial. Os demais nascem longe do centro e uns dos outros.
// As restrições valem somente no nascimento, nunca durante a navegação.
const backgroundSpawnRules={
  openingRadius:{27:95,28:95,29:140},
  separation:2.3,
  attempts:96
};
const krakenSightings={minDistance:72,maxDistance:125};
function backgroundProjectedPoint(b,x=b.x,z=b.z){
  return {x,z:z-(b.depth+.65*size(b))*15/35};
}
function backgroundSpawnAllowed(b,x,z){
  if(Math.abs(x)>W-4||Math.abs(z)>W-4)return false;
  const point=backgroundProjectedPoint(b,x,z);
  const radius=backgroundSpawnRules.openingRadius[b.species]||0;
  if(Math.hypot(point.x,point.z)<radius)return false;
  for(const other of abyss){
    if(other===b||!other.active)continue;
    const gap=backgroundSpawnRules.separation*(size(b)+size(other));
    if(dist(point,backgroundProjectedPoint(other))<gap)return false;
  }
  b.x=x;b.z=z;
  return !backgroundVisible(b);
}
function krakenBackgroundPosition(b){
  // Prioriza encontros durante a exploração, sem nascer na área da lula inicial.
  const offset=(b.depth+.65*size(b))*15/35;
  let best=null,bestScore=Infinity;
  for(let i=0;i<backgroundSpawnRules.attempts;i++){
    const a=rand(0,TAU),r=rand(krakenSightings.minDistance,krakenSightings.maxDistance);
    const x=i<64?cam.x+Math.sin(a)*r:rand(-W+15,W-15);
    const z=i<64?cam.z+offset+Math.cos(a)*r:rand(-W+15,W-15);
    if(!backgroundSpawnAllowed(b,x,z))continue;
    const q=backgroundProjectedPoint(b,x,z), score=dist(q,cam)+rand(0,30);
    if(score<bestScore){bestScore=score;best={x,z};}
  }
  return best;
}
function startBackground(b){
  b.renderSize=backgroundRenderSize(b);
  b.depth=backgroundLayerDepth(b);
  const krakenPos=b.species===29?krakenBackgroundPosition(b):null;
  if(b.species===29&&!krakenPos)return false;
  for(let i=0;i<backgroundSpawnRules.attempts;i++){
    const x=krakenPos?krakenPos.x:rand(-W+15,W-15);
    const z=krakenPos?krakenPos.z:rand(-W+15,W-15);
    if(!backgroundSpawnAllowed(b,x,z))continue;
    b.x=x;b.z=z;b.anchorX=x;b.anchorZ=z;
    const goal=backgroundGoal(b),spec=backgroundMotion[b.species];
    b.angle=Math.atan2(goal.x-b.x,goal.z-b.z);
    b.pass={goal,elapsed:0,velocity:backgroundNomad(b)?0:spec.speed*.65,pauseUntil:0,pauseAt:rand(4,9),stage:'roam',unseen:0};
    b._at=undefined;b._px=b.x;b._pz=b.z;b._sf=0;
    b.active=true;
    return true;
  }
  return false;
}
function updateBackground(dt){
  for(const b of abyss){
    if(!b.active)continue;
    if(encountered.has(b.species)){
      // A silhueta que estava em quadro sai naturalmente, sem bloquear o encontro real.
      const n=currentColossal();
      if(!backgroundVisible(b)||(n?.species===b.species&&!giantOutsideView(n,n.x,n.z))){
        b.active=false; b.pass=null; continue;
      }
    }
    const p=b.pass, spec=backgroundMotion[b.species], nomad=backgroundNomad(b);
    p.elapsed+=dt;
    // Silhuetas continuam no mundo mesmo fora da câmera. Só saem quando
    // o encontro real da mesma espécie for criado com sucesso.
    if(giantUnlocked(b.zone)&&backgroundVisible(b)&&p.stage!=='leave'){
      const dx=b.x-cam.x, dz=b.z-cam.z, len=Math.hypot(dx,dz);
      const a=len>1?Math.atan2(dx,dz):b.angle;
      p.goal={x:clamp(b.x+Math.sin(a)*250,-W+4,W-4),z:clamp(b.z+Math.cos(a)*250,-W+4,W-4)};
      p.stage='leave';
    }
    const leaving=p.stage==='leave';
    if(leaving&&dist(b,p.goal)<3){
      // Escolhe o canto mais distante para nunca prender a saída na borda.
      const corners=[-W+4,W-4].flatMap(x=>[-W+4,W-4].map(z=>({x,z})));
      p.goal=corners.sort((a,c)=>dist(c,cam)-dist(a,cam))[0];
    }
    if(!leaving){
      if(!nomad && p.elapsed>=p.pauseAt && p.elapsed>=p.pauseUntil){
        p.pauseUntil=p.elapsed+rand(...spec.pause);
        p.pauseAt=p.pauseUntil+rand(7,15);
      }
      if(dist(b,p.goal)<(nomad?18:2))p.goal=backgroundGoal(b);
    }
    const resting=!leaving&&!nomad&&p.elapsed<p.pauseUntil;
    const aim=Math.atan2(p.goal.x-b.x,p.goal.z-b.z);
    const delta=Math.atan2(Math.sin(aim-b.angle),Math.cos(aim-b.angle));
    const turn=spec.turn*dt;
    b.angle+=clamp(delta,-turn,turn)*(resting?.06:1);
    b.angle=Math.atan2(Math.sin(b.angle),Math.cos(b.angle));
    // Cefalópodes não congelam: nos intervalos de repouso, apenas derivam mais devagar.
    const desired=spec.speed*(leaving?1.5:nomad?1:resting?.22:.65)*(!leaving&&!nomad&&Math.abs(delta)>1.2?.25:1);
    p.velocity=mix(p.velocity,desired,Math.min(1,dt*(nomad?2.8:1.15)));
    b.x+=Math.sin(b.angle)*p.velocity*dt;
    b.z+=Math.cos(b.angle)*p.velocity*dt;
    if(leaving){
      b.x=clamp(b.x,-W+4,W-4); b.z=clamp(b.z,-W+4,W-4);
    }else{
      if(nomad||b.species===29){
        b.x=clamp(b.x,-W+4,W-4); b.z=clamp(b.z,-W+4,W-4);
      }else{
        // A âncora é definida uma única vez por aparição, nunca pela câmera.
        const ax=b.anchorX??b.zone.x, az=b.anchorZ??b.zone.z;
        const dx=b.x-ax,dz=b.z-az,r=Math.hypot(dx,dz);
        if(r>b.zone.r){
          b.x=ax+dx*b.zone.r/r; b.z=az+dz*b.zone.r/r;
          p.goal={x:ax,z:az};
        }
        b.x=clamp(b.x,-W+4,W-4); b.z=clamp(b.z,-W+4,W-4);
      }
    }
  }
  if(sim<backgroundClock)return;
  for(let i=0;i<abyss.length;i++){
    const b=abyss[backgroundIndex++%abyss.length];
    if(!b.active&&!encountered.has(b.species)&&!giantUnlocked(b.zone)&&startBackground(b)){
      backgroundClock=sim+rand(4,8);
      return;
    }
  }
  backgroundClock=sim+3;
}
function giantSpawnRadius(n){
  return size(n)*3.8;
}
function giantPlayerClear(n, x, z){
  return Math.hypot(x-player.x, z-player.z)>giantSpawnRadius(n)+Math.max(...bodyRadii(player), size(player)*1.5)+5;
}
function giantOutsideView(n, x, z){
  let aspect=canvas.width/Math.max(1, canvas.height), h=Math.max(35, size(player)*3.5), vp=mul(ortho(cam.zoom*aspect, cam.zoom), view([cam.x, h, cam.z+h*15/35], [cam.x, 0, cam.z])), y=.65*size(n), px=vp[0]*x+vp[4]*y+vp[8]*z+vp[12], py=vp[1]*x+vp[5]*y+vp[9]*z+vp[13], r=giantSpawnRadius(n)+4;
  return Math.abs(px)>1+r/(cam.zoom*aspect)||Math.abs(py)>1+r/cam.zoom;
}
function giantSpawnPosition(q, origin, g){
  let ghost={
    species: q.species, g, gen: 1, nut: need({
      g, gen: 1
    }
), angle: 0
  },
  body=size(ghost), aspect=canvas.width/Math.max(1, canvas.height), edge=Math.max(cam.zoom*aspect, cam.zoom), lo=Math.max(body*2.2+size(origin)+5, origin===player?edge+giantSpawnRadius(ghost)+8: body*2.5), hi=lo+Math.max(35, body*2), best=null, bestScore=-Infinity;
  function consider(x, z){
    if(Math.abs(x)>W-3||Math.abs(z)>W-3||!giantPlayerClear(ghost, x, z)||!giantOutsideView(ghost, x, z))return;
    let gap=Infinity;
    for(let n of mobs)if(n.hp>0)gap=Math.min(gap, Math.hypot(x-n.x, z-n.z)-body*1.8-size(n)*(n.abyssEncounter?1.8: 1.2));
    if(gap<2)return;
    let score=gap*.30-Math.hypot(x-origin.x, z-origin.z)*.18;
    if(score>bestScore){
      bestScore=score;
      best={
        x, z
      };
    }
  }
  for(let i=0; i<144; i++){
    let a=i*2.39996+rand(-.12, .12), r=lo+(hi-lo)*(i%16)/15;
    consider(origin.x+Math.sin(a)*r, origin.z+Math.cos(a)*r);
  }
  if(!best){
    for(let x=-W+5; x<W-4; x+=22)for(let z=-W+5; z<W-4; z+=22)consider(x, z);
  }
  return best;
}
function updateAbyss(dt){
  preserveColossal();
  updateBackground(dt);
  abyssSpawnClock+=dt;
  if(abyssSpawnClock<1)return;
  abyssSpawnClock=0;
  if(dead||sim<roamClock)return; // slot de encontro reservado, mesmo se a população atingir o limite
  let choices=abyssZones.filter(q=>giantUnlocked(q)&&!defeatedColossals.has(q.species)).slice(0,1);
  if(currentColossal())return;
  for(let q of choices){
    let bg=abyss.find(b=>b.species===q.species);
    // Não remover a silhueta antes de validar e criar o encontro de combate.
    let kin=mobs.filter(n=>n.abyssEncounter&&n.species===q.species&&n.hp>0);
    if(kin.length||sim<(giantSpawnAt.get(q.species)||0))continue;
    let first=!encountered.has(q.species), origin=kin[0]||player, g=genome(q.species, false), pos=giantSpawnPosition(q, origin, g);
    if(!pos)continue;
    let n=create(q.species, pos.x, pos.z, g, true);
    n.abyssEncounter=true;
    n.lastColossalPosition={...pos};
    activeColossal=n;
    n.territory={
      ...pos
    };
    n.roamGoal=null;
    n.breedUntil=sim+(solitaryShark(n.species)?180: 120);
    n.angle=Math.atan2(player.x-pos.x, player.z-pos.z);
    if(first){
      n.emergeGoal={
        x: player.x, z: player.z
      };
      n.emergeUntil=sim+42;
    }
    encountered.add(q.species);
    // Transição atômica: se a criação falhar, a silhueta continua ativa.
    if(bg?.active&&!backgroundVisible(bg)){bg.active=false;bg.pass=null;}
    giantSpawnAt.set(q.species, sim+(kin.length?360: 210));
    roamClock=sim+(first?12: 30);
    if(!kin.length)say(speciesNames[q.species]+' emergiu das profundezas...');
    break;
  }
}
function renderGrip(m, t){
  let v=m.gripTarget;
  if(!v||m.species===7||(m.g.hardShell&&(m.shellAnim||0)>.65))return;
  let s=size(m), vs=size(v), dx=v.x-m.x, dz=v.z-m.z, l=Math.hypot(dx, dz)||1;
  let px=m.x+dx/l*s*.34, pz=m.z+dz/l*s*.34, py=s*.57;
  for(let j=1; j<=10; j++){
    let f=j/10, wave=Math.sin(f*PI)*Math.sin(t*5+f*3)*s*.17, x=mix(m.x, v.x, f)+dz/l*wave, z=mix(m.z, v.z, f)-dx/l*wave, y=mix(s*.57, vs*.65, f)+Math.sin(f*PI)*s*.18;
    draw(meshes.small, (px+x)/2, (py+y)/2, (pz+z)/2, s*(.12-f*.06), s*.065, Math.max(.08, Math.hypot(x-px, z-pz)*.75), color(m), Math.atan2(x-px, z-pz));
    px=x;
    pz=z;
    py=y;
  }
}
function create(species, x, z, g=genome(species), adult=false, wildForm=false, preservePlayerGenome=false){
  wildForm=false;
  let m={
    id: ++uid, species, x, z, wildForm, wildTerritorial: STARTERS.includes(species)&&Math.random()<.06, wildRefusalUntil: 0, wildAttackAt: 0, g: innateGenome(species, cloneGenome(g)), angle: rand(0, TAU), vx: 0, vz: 0, hp: 1, energy: rand(70, 100), nut: 0, age: adult?100: rand(0, 15), cool: 0, bite: 0, ai: 0, wander: rand(0, TAU), target: null, flash: 0, feedCD: 0, guard: 0, guardCD: 0, alert: 0, aggressor: null, signal: 0, stun: 0, shock: 0, boost: 0, boostCD: 0, scan: 0, territory: {
      x, z
    },
    starveTime: 0, deathCause: null, gen: 1, lastAdapt: null, abilityCD: 0, abilityTime: 0, hidden: 0, abilityKind: null, shellClosed: false, shellAnim: 0, shockCD: 0, sonarCD: 0, sonarCaller: null, sonarUntil: 0, bleedTime: 0, bleedTick: 0, bleedDamage: 0, rightCD: 0, phaseTime: 0, lightTime: 0, knockX: 0, knockZ: 0, dashFactor: 1, blind: 0, blindTurn: 0, inkCD: 0, grabCD: 0, gripTime: 0, gripTarget: null, heldBy: null, bloodScent: 0, bloodParticle: 0, bloodFaroCD: 0, bloodFaroTime: 0, bloodFaroTarget: null, sprintCD: 0, sprintTime: 0, fatigueTime: 0, flashCD: 0, tailCD: 0, tailAnim: 0, repelTime: 0, venomTime: 0, darkTime: 0, nativeCD: 0, chargeWind: 0, chargeTime: 0, jawAnim: 0, dodgeCD: 0, gripTick: 0, extraGrips: []
  };
  if(!preservePlayerGenome){
    normalizeWildGenome(species,m.g);
  }
  initPersonality(m);
  m.hp=maxHP(m);
  m.nut=adult?need(m): Math.floor(rand(0, 7));
  m.breedUntil=sim+(solitaryShark(species)?rand(65, 115): rand(18, 42));
  m.roamGoal=null;
  m.roamUntil=0;
  mobs.push(m);
  return m;
}
function adultSize(m){
  const gens=Math.max(0,(m.gen||1)-1), lineage=m===player||m.lineage;
  // NPCs crescem entre gerações, com retorno decrescente para evitar dominar todo o mar.
  const genScale=lineage?Math.pow(1.17,Math.min(gens,120)):1+1.65*(1-Math.exp(-gens*.065));
  const raw=m.g.size*genScale*(1+.22*(m.g.growth||0));
  if(lineage)return raw>28?28+17*(1-Math.exp(-(raw-28)/17)):raw;
  return !m.abyssEncounter&&profile(m).rarity!==4&&raw>12?12+4*(1-Math.exp(-(raw-12)/4)):raw;
}
function size(m){
  if(m.renderSize!==undefined)return m.renderSize;
  let juvenile=m.lineage?((m.gen||1)>1?.96: .86): .72;
  // Um adulto selvagem não encolhe depois de reproduzir e gastar nutrientes.
  const maturity=m.lineage||m===player?m.nut/need(m):Math.max(m.nut/need(m),(m.age||0)/18);
  return adultSize(m)*(juvenile+(1-juvenile)*clamp(maturity,0,1))*(1-.43*(m.shrinkBlend||0));
}
function need(m){
  return Math.ceil(24*(1+.15*((m.gen||1)-1)))+Math.floor(upgrades.reduce((n, [k])=>n+m.g[k], 0)/3);
}
function ageNeed(m){
  return 12;
}
function ready(m){
  return !m.abyssEncounter&&m.hp>0&&(m===player?m.nut>=need(m)&&m.age>=ageNeed(m): m.nut>=Math.max(8, Math.ceil(need(m)*.43))&&m.age>=18&&m.energy>45&&(m.breedUntil||0)<=sim);
}
function wildHostile(m, n){
  return !!m&&!!n&&m.temperament!==0&&m.wildTerritorial&&m!==player&&n===player&&m.species===n.species&&n.hp>0;
}
function hostilePair(a, b){
  return wildHostile(a, b)||wildHostile(b, a)||!!a&&!!b&&(activeAnger(a,b)||activeAnger(b,a));
}
function compatible(a, b){
  return !!b&&b!==a&&b.species===a.species&&b.hp>0&&b.age>=(a===player?ageNeed(b): 8)&&!hostilePair(a, b);
}
function mateRange(m){
  return 5.5+m.g.sense*.6+m.g.glow*.5;
}
// ============================================================================
// BALANCEAMENTO DE NADO — referência oficial proposta (0.0.119)
// Origens: velocidade inicial + melhorias acima da anatomia de nascimento.
// Outras espécies: velocidade selvagem completa, sem contar seus membros duas vezes.
// Ganhos efetivos específicos das origens são expressos diretamente em porcentagem
// da base (antes do rendimento decrescente). Anatomias numerosas têm ganhos menores.
// ============================================================================
const swimBalance={
  physical:{caudal:.085,fins:.085,tentacle:.080,flagellum:.055,paddle:.080},
  referenceCount:{caudal:2,fins:2,tentacle:5,flagellum:6,paddle:4},
  extraLevel:.035, softThreshold:.30, diminishing:1.25,
  wildCellBase:4.35,
  // Ganho por peça e por nível sem peça, já incluindo eficiência anatômica.
  starter:{
    0:{physical:.040,extra:.040}, // flagelo: modular, sem multiplicação excessiva
    3:{physical:.085,extra:.040}, // peixe de recife: perseguição
    4:{physical:.036,extra:.033}, // trilobita: resistência
    5:{physical:.040,extra:.035}, // água-viva: controle, evasão
    12:{physical:.060,extra:.032}, // baiacu: defesa; abaixo do peixe de recife
    18:{physical:.041,extra:.035} // polvo: constrição
  },
  // Compensa a distância da câmera no crescimento geracional, não premia
  // automaticamente a mutação de tamanho. Selvagens crescem muito mais devagar.
  playerGrowthRate:.18, playerGrowthCap:.60,
  wildGrowthRate:.10, wildGrowthCap:.12
};
function isWildSwimmer(m){return m!==player&&!m.lineage;}

