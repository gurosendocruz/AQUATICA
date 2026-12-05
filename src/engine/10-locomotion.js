// ── 10 · Atributos e locomoção ─────────────────────────────────────────
function baseSwim(sp,wild=false){
  if(wild&&sp===0)return swimBalance.wildCellBase;
  const p=profile(sp);
  return speciesBalance[sp]?p.swim:p.swim*.60;
}
function initialSwim(sp){return baseSwim(sp);}
function mobilityBonus(m){
  const sp=m.species, wild=isWildSwimmer(m), base=baseSwim(sp,wild);
  const efficiency=profile(m).mobilityEfficiency??1, tuning=swimBalance.starter[sp];
  let bonus=0;
  for(const k of swimAnatomy[sp]||[]){
    const full=physicalSwimLimit(sp,k);
    const reference=STARTERS.includes(sp)?starterSwimCount(sp,k):wildSwimCount(sp,k);
    const level=clamp(m.g[k]||0,0,upgradeLimit(k,sp));
    const physical=Math.min(full,level)-reference, virtual=Math.max(0,level-full);
    const countScale=Math.min(1,swimBalance.referenceCount[k]/Math.max(1,full));
    const perPiece=tuning?tuning.physical:swimBalance.physical[k]*countScale*efficiency;
    // Níveis virtuais em espécies com duas categorias de locomoção dividem o bônus.
    const extra=tuning?tuning.extra:swimBalance.extraLevel*efficiency/Math.max(1,(swimAnatomy[sp]||[]).length);
    bonus+=physical*perPiece+virtual*extra;
  }
  const excess=Math.max(0,bonus-swimBalance.softThreshold);
  if(excess>0)bonus=swimBalance.softThreshold+excess/(1+swimBalance.diminishing*excess);
  return base*bonus;
}
function speed(m){
  const g=m.g, p=profile(m), wild=isWildSwimmer(m);
  const addedSpikes=Math.max(0,(g.spikes||0)-(m.species===12?6:0));
  const drag=1+Math.min(.10,Math.max(0,g.size-p.body)*.045)+addedSpikes*.015+Math.min(.10,.025*(g.growth||0));
  const cruise=(baseSwim(m.species,wild)+mobilityBonus(m))/drag;
  const genRatio=Math.max(1,grownRatio(m)/(1+.22*(g.growth||0)));
  const growthCruise=1+Math.min(wild?swimBalance.wildGrowthCap:swimBalance.playerGrowthCap,
    (wild?swimBalance.wildGrowthRate:swimBalance.playerGrowthRate)*Math.log2(genRatio));
  return cruise*growthCruise*(scentActive(m)?(m.species===10&&m!==player?1.08:1.20):1);
}
const foodTypes=[{
  name: 'Fitoplâncton', nut: 1, r: .12, weight: .36
},
{
  name: 'Colônia de diatomáceas', nut: 2, r: .17, weight: .25
},
{
  name: 'Zooplâncton', nut: 3, r: .21, weight: .18
},
{
  name: 'Copépode', nut: 4, r: .26, weight: .10
},
{
  name: 'Plâncton mineralizado', nut: 6, r: .30, weight: .11
}
];
const FOOD_CAP=580, REGIONAL_CAP=480, LOCAL_FOOD_MIN=12, POP_TARGET=100, NORMAL_CAP=CAP-12;
let foodClock=0, driftClock=0, popClock=0;
const localSeen=new Map(), giantSpawnAt=new Map();
const eco={
  births: 0, mutations: 0, starved: 0, killed: 0, migrants: 0, maxGen: 1
};
function metabolism(n, dt){
  const basal=(.42+n.g.teeth*.09+n.g.shell*.04+mobility.reduce((a, k)=>a+(n.g[k]||0), 0)*.035+n.g.size*.08+n.g.glow*.04+n.g.muscle*.06)/(1+n.g.gills*.2);
  const activity=n===player?0: (Math.hypot(n.vx, n.vz)/Math.max(1, speed(n)))*.12;
  const npc=n!==player;
  n.energy=Math.max(0, n.energy-dt*(basal+activity)*(profile(n).metabolism??1)*(npc?.5: 1));
  // Um colossal de combate é persistente até ser derrotado. A reserva
  // mínima mantém a caça/mordida funcional sem regenerar HP por saciedade.
  if(n.abyssEncounter&&npc&&n.energy<18){
    n.energy=18;
    n.starveTime=0;
    return;
  }
  if(n.energy<=0){
    const previous=n.starveTime;
    n.starveTime+=dt;
    const damageTime=npc?Math.max(0, n.starveTime-9)-Math.max(0, previous-9): dt;
    n.hp-=damageTime*(npc?1.5: 5);
    if(n.hp<=0)n.deathCause='starvation';
  }
  else {
    n.starveTime=0;
    if(n.energy>62)n.hp=Math.min(maxHP(n), n.hp+dt*.65*Math.sqrt(maxHP(n)/profile(n).hp));
  }
}

function canScavenge(m){
  return carn(m);
}
function naturalShellLevel(sp){
  return [4, 17, 24].includes(sp)?1: 0;
}
function inheritWild(a, b, isPlayer=false){
  let g=cloneGenome(a.g), inherited=[];
  if(!isPlayer){
    // Recombinação por gene: preserva os traços compartilhados e favorece
    // a versão mais desenvolvida de cada adaptação, sem clonagem obrigatória.
    for(const [k] of [...upgrades,...mutationDefs]){
      const x=a.g[k]||0,y=b.g[k]||0;
      const donor=x===y?(Math.random()<.5?a:b):((Math.random()<.85)===(x>y)?a:b);
      g[k]=donor.g[k]||0;
      if(spatial.has(k))g.mounts[k]=slotsFor(donor.g,k).map(p=>({...p}));
      if(g[k]>x)inherited.push(adaptationName(k,a.g));
    }
    g.size=mix(a.g.size,b.g.size,.5);
    return {g:normalizeWildGenome(a.species,innateGenome(a.species,g)),inherited};
  }
  let benefit=clamp((adaptationWeight(b)-.94)/.12, 0, 1);
  if(Math.random()>=(isPlayer?.45+.10*benefit: .65+.10*benefit))return {
    g, inherited
  };
  let candidates=[];
  for(let k of Object.keys(a.g)){
    if(k==='mounts'||(!isPlayer&&k==='hardShell'))continue;
    let isPart=upgrades.some(u=>u[0]===k)||mutationDefs.some(u=>u[0]===k), different=isPart?(a.g[k]!==b.g[k]||(spatial.has(k)&&JSON.stringify(slotsFor(a.g, k))!==JSON.stringify(slotsFor(b.g, k)))): Math.abs(a.g[k]-b.g[k])>.035;
    if(different)candidates.push(k);
  }
  for(let i=candidates.length-1; i>0; i--){
    let j=Math.floor(rand(0, i+1));
    [candidates[i], candidates[j]]=[candidates[j], candidates[i]];
  }
  candidates.sort((x, y)=>{
    let useful=k=>((upgrades.some(u=>u[0]===k)||mutationDefs.some(u=>u[0]===k))&&b.g[k]>a.g[k])?1: 0;
    return useful(y)-useful(x);
  }
);
  let count=Math.min(candidates.length, Math.random()<.25?3: Math.random()<.45?2: 1), labels={
    size: 'Tamanho', length: 'Comprimento', width: 'Largura', eye: 'Olhos', hue: 'Pigmentação', tail: 'Cauda', crest: 'Crista dorsal', pattern: 'Marcas corporais', body: 'Espessura', limbs: 'Apêndices'
  };
  for(let k of candidates.slice(0, count)){
    let u=upgrades.find(v=>v[0]===k)||mutationDefs.find(v=>v[0]===k);
    if(u){
      if(b.g[k]<g[k]&&Math.random()<.75)continue;
      if(mutationDefs.some(v=>v[0]===k)&&b.g[k]<=g[k])continue;
      g[k]=b.g[k];
      if(spatial.has(k))g.mounts[k]=slotsFor(b.g, k).slice();
      inherited.push((u[2]||u[1])+' (nível '+g[k]+')');
    }
    else{
      g[k]=mix(a.g[k], b.g[k], rand(.55, 1));
      inherited.push(labels[k]||k);
    }
  }
  return {
    g: innateGenome(a.species, g), inherited
  };
}
function wildAdapt(child, a, b){
  const changes=[];
  const part=randomPart(child.g,false,child.species);
  if(part)changes.push(part);
  if(child.gen>=3&&Math.random()<.22){
    const extra=randomPart(child.g,false,child.species);
    if(extra)changes.push(extra);
  }
  // A chance de mutação especial é independente da disponibilidade de peças.
  const msg=rollMutation(child.g,true,child.species);
  if(msg)changes.push(msg);
  child.lastAdapt=changes.join(' · ')||null;
  child.hp=maxHP(child);
}
function spawnFood(x, z, patch=null, kind=null, drifter=false){
  if(x===undefined){
    patch=patch||patches[Math.floor(rand(0, patches.length))];
    let a=rand(0, TAU), r=Math.sqrt(Math.random())*patch.r;
    x=clamp(patch.x+Math.cos(a)*r, -W+2, W-2);
    z=clamp(patch.z+Math.sin(a)*r, -W+2, W-2);
  }
  if(kind===null){
    let q=Math.random();
    kind=0;
    while(kind<foodTypes.length-1&&q>=foodTypes[kind].weight){
      q-=foodTypes[kind].weight;
      kind++;
    }
  }
  let type=foodTypes[kind];
  let f={
    x, z, y: rand(.18, .55), r: type.r*rand(.88, 1.12), phase: rand(0, TAU), nut: type.nut, kind, angle: rand(0, TAU), vx: 0, vz: 0, flee: 0, rest: 0, drifter, life: drifter?rand(100, 160): Infinity
  };
  food.push(f);
  return f;
}
// Regional regeneration and a separate, local current-driven food supply.
function localPosition(lo, hi, origin=player){
  for(let i=0; i<24; i++){
    let a=rand(0, TAU), r=rand(lo, hi), x=origin.x+Math.cos(a)*r, z=origin.z+Math.sin(a)*r;
    if(Math.abs(x)<W-2&&Math.abs(z)<W-2)return{
      x, z
    };
  }
  return null;
}
function reclaimFood(origin, regionalOnly=false){
  let index=-1, score=0;
  for(let i=0; i<food.length; i++){
    let f=food[i];
    if(regionalOnly&&f.drifter||dist(f, player)<36||dist(f, origin)<32)continue;
    let nearest=Infinity;
    for(let n of mobs){
      if(n.hp<=0)continue;
      nearest=Math.min(nearest, dist(n, f));
      if(nearest<20)break;
    }
    let v=nearest+dist(f, player)*.08;
    if(nearest>25&&v>score){
      index=i;
      score=v;
    }
  }
  if(index<0)return false;
  food.splice(index, 1);
  return true;
}
function replenishFood(dt){
  foodClock+=dt;
  driftClock+=dt;
  if(foodClock>=1){
    foodClock-=1;
    let regional=food.filter(f=>!f.drifter).length;
    let order=patches.map(p=>{
      p.cool-=1;
      let near=Infinity;
      for(let n of mobs)if(n.hp>0)near=Math.min(near, dist(n, p));
      return {
        p, near
      };
    }
).sort((a, b)=>a.near-b.near);
    let budget=12;
    for(let {
      p, near
    }
    of order){
      if(p.cool>0||near>48||budget<=0)continue;
      let items=food.filter(f=>!f.drifter&&dist(f, p)<p.r+3);
      if(items.length>=p.capacity){
        p.cool=rand(3, 5);
        continue;
      }
      if(regional>=REGIONAL_CAP||food.length>=FOOD_CAP){
        if(!reclaimFood(p, true))continue;
        regional--;
      }
      let local=mobs.filter(n=>n.hp>0&&dist(n, p)<p.r+18), hungryCarn=local.filter(n=>carn(n)&&n.energy<75).length, hungryHerb=local.filter(n=>(herb(n)||omn(n))&&n.energy<75).length;
      let animal=items.filter(f=>f.kind===2||f.kind===3).length, plant=items.filter(f=>f.kind<2).length;
      let kind=hungryCarn&&animal<Math.max(2, hungryCarn)?(Math.random()<.7?2: 3): hungryHerb&&plant<Math.max(3, hungryHerb)?(Math.random()<.65?0: 1): null;
      spawnFood(undefined, undefined, p, kind);
      regional++;
      budget--;
      p.cool=rand(2.5, 5);
    }
  }
  if(driftClock>=3){
    driftClock-=3;
    let nearby=food.filter(f=>edible(player, f)&&dist(f, player)<22).length;
    let missing=Math.min(3, Math.max(0, LOCAL_FOOD_MIN-nearby));
    for(let i=0; i<missing; i++){
      let pos=localPosition(9, 19);
      if(!pos)break;
      if(food.length>=FOOD_CAP&&!reclaimFood(player))break;
      spawnFood(pos.x, pos.z, null, foodKindFor(player), true);
    }
    let hungry=mobs.filter(n=>n!==player&&n.hp>0&&n.energy<65&&!n.abyssEncounter).sort((a, b)=>a.energy-b.energy);
    let served=[];
    for(let n of hungry){
      if(served.length>=5)break;
      if(served.some(p=>dist(p, n)<15)||food.filter(f=>edible(n, f)&&dist(f, n)<17).length>=3)continue;
      let pos=localPosition(7, 13, n);
      if(!pos)continue;
      if(food.length>=FOOD_CAP&&!reclaimFood(n))continue;
      spawnFood(pos.x, pos.z, null, foodKindFor(n), true);
      served.push(n);
    }
  }
}
// Immigration from the surrounding ocean keeps depleted species and empty regions populated.
function solitaryShark(sp){
  return [10, 20, 27, 28].includes(sp);
}
function sharkBreedCooldown(sp){
  return sp===10?240: sp===20?210: 420;
}
function greaterSharkThreat(m, t){
  return !!t&&t.hp>0&&t!==m&&t.species!==m.species&&carn(t)&&!t.decorative&&!phasing(t)&&size(t)>=size(m)*1.45;
}
function populationCeiling(sp){
  if(sp===10)return 3;
  if(sp===20)return 5;
  let r=profile(sp).rarity;
  return r===4?3: r===3?5: r===2?6: sp===31?12: 9;
}
function replenishPopulation(dt){
  popClock+=dt;
  if(popClock<2)return;
  popClock-=2;
  let alive=mobs.filter(n=>n.hp>0&&!n.abyssEncounter), counts=Array(speciesNames.length).fill(0), pool=normalSpecies(), selection=selectionWeights(alive);
  for(let n of alive)counts[n.species]++;
  // The local survey grows with the camera so newcomers remain just outside view even late in a lineage.
  let safe=Math.max(20, cam.zoom*Math.max(1.3, canvas.width/Math.max(1, canvas.height))+7), range=Math.max(42, safe+17), local=alive.filter(n=>n!==player&&dist(n, player)<range), nearCounts=Array(speciesNames.length).fill(0);
  for(let n of local){
    nearCounts[n.species]++;
    localSeen.set(n.species, sim);
  }
  let opening=sim<60, minLocal=opening?9: 16, targetLocal=opening?13: 21, budget=local.length<minLocal?4: 3;
  for(let i=0; i<budget; i++){
    let globalDeficit=alive.length<POP_TARGET, partnerDeficit=!local.some(n=>compatible(player, n)), stale=pool.filter(sp=>!nearCounts[sp]&&sim-(localSeen.get(sp)??-120)>75).sort((a, b)=>(localSeen.get(a)??-120)-(localSeen.get(b)??-120)), rotation=!opening&&stale.length>0&&i===0&&local.length<25, wantsLocal=local.length<targetLocal&&(local.length<minLocal||partnerDeficit||i===0)||rotation, missing=pool.filter(sp=>counts[sp]===0), depleted=pool.filter(sp=>counts[sp]<(sp===10||profile(sp).rarity===3&&sp!==20?1: 2));
    if(!globalDeficit&&!wantsLocal&&!missing.length&&!depleted.length)break;
    let eligible=pool.filter(sp=>counts[sp]<populationCeiling(sp)), sp, near=wantsLocal, normalPartner=false;
    if(near&&partnerDeficit){
      sp=player.species;
      normalPartner=true;
    }
    else if(rotation)sp=stale[0];
    else if(missing.length)sp=weightedSpecies(missing, counts, selection);
    else if(near){
      let choices=eligible.filter(sp=>!nearCounts[sp]&&sp!==player.species);
      sp=weightedSpecies(choices.length?choices: eligible.length?eligible: pool, nearCounts, selection);
    }
    else sp=weightedSpecies(depleted.length?depleted: eligible.length?eligible: pool, counts, selection);
    let kin=alive.filter(n=>n!==player&&n.species===sp);
    if(sp===10&&near&&nearCounts[sp]>=1)continue;
    let source=selectLineage(kin), pos=null;
    if(near)pos=localPosition(safe, Math.max(safe+6, range-1));
    else {
      // Prefer establishing breeding pairs rather than isolated individuals across the entire ocean.
      if(!solitaryShark(sp)&&source&&counts[sp]<3&&dist(source, player)>safe+16){
        for(let j=0; j<10; j++){
          let a=rand(0, TAU), r=rand(7, 19), c={
            x: source.x+Math.cos(a)*r, z: source.z+Math.sin(a)*r
          };
          if(Math.abs(c.x)<W-4&&Math.abs(c.z)<W-4&&dist(c, player)>safe+5&&alive.filter(n=>dist(c, n)<18).length<7){
            pos=c;
            break;
          }
        }
      }
      if(!pos)for(let j=0; j<25; j++){
        let c={
          x: rand(-W+4, W-4), z: rand(-W+4, W-4)
        };
        if(dist(c, player)>Math.max(45, safe+5)&&alive.filter(n=>dist(c, n)<18).length<5){
          pos=c;
          break;
        }
      }
    }
    if(socialHunters.has(sp)&&!normalPartner){
      let anchor=kin.find(n=>dist(n, player)>safe+8&&(!near||dist(n, player)<range-3)&&kin.filter(q=>dist(q, n)<12).length<3);
      if(anchor){
        for(let j=0; j<8; j++){
          let a=rand(0, TAU), r=rand(5, 8), c={
            x: anchor.x+Math.cos(a)*r, z: anchor.z+Math.sin(a)*r
          };
          if(Math.abs(c.x)<W-4&&Math.abs(c.z)<W-4&&dist(c, player)>safe+4&&alive.filter(n=>dist(c, n)<12).length<6){
            pos=c;
            break;
          }
        }
      }
    }
    if(!pos)continue;
    if(solitaryShark(sp)&&kin.some(n=>dist(n, pos)<24))continue;
    if(counts[sp]>=populationCeiling(sp)&&!near)continue;
    if(near&&counts[sp]>=populationCeiling(sp)){
      let migrant=bestBy(kin,n=>dist(n, player)>Math.max(range+15, safe+15)&&!n.heldBy&&!n.gripTarget&&n.intent!=='mate',n=>-dist(n,player));
      if(migrant){
        migrant.x=pos.x;
        migrant.z=pos.z;
        migrant.territory={
          ...pos
        };
        migrant.target=null;
        migrant.ai=0;
        local.push(migrant);
        nearCounts[sp]++;
        localSeen.set(sp, sim);
        eco.migrants++;
      }
      continue;
    }
    // Maintain global diversity and reserve room for natural births and all four colossals.
    if(alive.length>=NORMAL_CAP||(!globalDeficit&&!missing.length&&near)){
      let far=bestBy(alive,n=>n!==player&&!n.abyssEncounter&&(n.gen||1)===1&&dist(n, player)>Math.max(95, range+18)&&!n.heldBy&&!n.gripTarget&&counts[n.species]>2&&n.intent!=='mate',n=>-dist(n,player));
      if(!far){
        if(alive.length>=NORMAL_CAP)continue;
      }
      else{
        releaseGrip(far);
        mobs.splice(mobs.indexOf(far), 1);
        alive.splice(alive.indexOf(far), 1);
        counts[far.species]--;
      }
    }
    let migrantParent=source&&Math.random()<(source.gen>1?.80:.50)?source:null;
    const adultNew=normalPartner||counts[sp]<2||Math.random()<.65;
    let newcomer=create(sp,pos.x,pos.z,migrantParent?migrantParent.g:genome(sp),adultNew,false);
    newcomer.gen=migrantParent?migrantParent.gen:1;
    if(adultNew)newcomer.nut=need(newcomer);
    newcomer.hp=maxHP(newcomer);
    newcomer.energy=rand(88, 100);
    if(normalPartner)newcomer.wildTerritorial=false;
    alive.push(newcomer);
    counts[sp]++;
    if(dist(newcomer, player)<range){
      local.push(newcomer);
      nearCounts[sp]++;
      localSeen.set(sp, sim);
    }
    eco.migrants++;
  }
}
function updateFood(dt){
  for(let i=food.length-1; i>=0; i--){
    let f=food[i];
    if((f.life-=dt)<=0&&dist(f, player)>35){
      food.splice(i, 1);
      continue;
    }
    let cx=Math.sin(sim*.15+f.phase)*.13, cz=Math.cos(sim*.13+f.phase)*.13;
    if(f.kind===2||f.kind===3){
      f.flee=Math.max(0, f.flee-dt);
      f.rest=Math.max(0, f.rest-dt);
      let threat=null, bd=f.kind===3?3.8: 2.8;
      if(f.rest<=0){
        for(let n of mobs){
          if(n.hp<=0||!carn(n))continue;
          let d=dist(f, n);
          if(d<bd){
            bd=d;
            threat=n;
          }
        }
      }
      if(threat){
        f.angle=Math.atan2(f.x-threat.x, f.z-threat.z);
        if(f.flee<=0){
          f.flee=f.kind===3?.75: 1.05;
          f.rest=f.kind===3?2.8: 2.5;
        }
      }
      else if(f.flee<=0)f.angle+=Math.sin(sim*.8+f.phase)*dt*.7;
      let v=f.flee>0?(f.kind===3?4.5: 3.4): (f.kind===3?.65: .35);
      f.vx=mix(f.vx, Math.sin(f.angle)*v, Math.min(1, dt*7));
      f.vz=mix(f.vz, Math.cos(f.angle)*v, Math.min(1, dt*7));
      cx+=f.vx;
      cz+=f.vz;
    }
    f.x=clamp(f.x+cx*dt, -W+1, W-1);
    f.z=clamp(f.z+cz*dt, -W+1, W-1);
    if((f.kind===2||f.kind===3)&&(Math.abs(f.x)>W-1.1||Math.abs(f.z)>W-1.1)){
      f.angle=Math.atan2(-f.x, -f.z);
      f.flee=0;
    }
  }
}
function renderFood(f, t){
  if(f.kind===4){
    let y=f.y, r=f.r;
    draw(meshes.ball, f.x, y, f.z, r, .76*r, r, [.49, .54, .36], f.phase);
    for(let j=0; j<7; j++){
      let a=j*TAU/7;
      draw(meshes.organic, f.x+Math.sin(a)*r*.62, y+.08, f.z+Math.cos(a)*r*.62, .11, .13, .17, [.73, .68, .39], a);
    }
    return;
  }
  let y=f.y+Math.sin(t*1.8+f.phase)*.09, r=f.r;
  if(f.kind===0){
    draw(meshes.small, f.x, y, f.z, r, .075, r*.75, [.31, .61, .40], f.phase, 1);
    draw(meshes.small, f.x, y+.045, f.z, r*.38, .035, r*.38, [.49, .70, .34], 0, 1);
  }
  else if(f.kind===1){
    for(let j=-1; j<=1; j++)draw(meshes.fish, f.x+Math.cos(f.phase)*j*r*.8, y, f.z+Math.sin(f.phase)*j*r*.8, r*.4, .075, r*.75, [.65, .54, .24], -f.phase, 1);
  }
  else{
    let a=f.angle;
    draw(meshes.organic, f.x, y, f.z, r*.52, r*.36, r*(f.kind===3?1.35: .95), f.kind===3?[.62, .48, .35]: [.36, .66, .71], a, 1);
    for(let side of [-1, 1]){
      let xx=f.x+Math.cos(a)*side*r*.65, zz=f.z-Math.sin(a)*side*r*.65;
      draw(meshes.fin, xx, y, zz, side*r*(.75+.2*Math.sin(t*18)), r*.2, r*.85, [.46, .65, .65], a, 1);
      if(f.kind===3)draw(meshes.fish, xx+Math.sin(a)*r*.5, y, zz+Math.cos(a)*r*.5, r*.1, r*.08, r*.85, [.75, .63, .45], a+side*.55, 1);
    }
  }
}

