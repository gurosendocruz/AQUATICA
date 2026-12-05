// ── 04 · Dietas e habilidades naturais ─────────────────────────────────────────
function dietOf(m){return omn(m)?'omnivore':carn(m)?'carnivore':'herbivore';}
function dietLabel(m, feminine=true){return omn(m)?(feminine?'Onívora':'Onívoro'):carn(m)?(feminine?'Carnívora':'Carnívoro'):(feminine?'Herbívora':'Herbívoro');}
function dietColor(m){return omn(m)?'#d7b16d':carn(m)?'#c17e71':'#83c6a5';}
function foodKindFor(m){return (carn(m)&&(!omn(m)||Math.random()<.5))?(Math.random()<.7?2:3):(Math.random()<.65?0:1);}
// Onívoros caçam por oportunidade, mas mantêm mordida, defesa e coleta de carcaças.
function opportunisticHunt(m){
  if(!omn(m))return true;
  if(m.energy<72&&m.target?.hp>0&&m.intent==='hunt')return true;
  return m.energy<52&&!food.some(f=>edible(m,f)&&dist(m,f)<12)&&!carcasses.some(f=>edibleCorpse(m,f)&&dist(m,f)<16);
}
const SOFT=new Set([5, 15, 17, 18, 25, 26, 29, 30, 32, 35, 36]);
const abilities=[['dash', 'Impulso'], ['filter', 'Sucção alimentar'], ['dash', 'Investida'], ['dash', 'Nado rápido'], ['armor', 'Contração defensiva'], ['electric', 'Choque urticante'], ['hide', 'Camuflagem'], ['claw', 'Pinça'], ['dash', 'Arrancada'], ['inflate', 'Espinhos defensivos'], ['dash', 'Investida'], ['sonar', 'Pulso de sonar'], ['inflate', 'Inflação espinhosa'], ['electric', 'Descarga elétrica'], ['dash', 'Superpropulsão'], ['ink', 'Nuvem de tinta'], ['dash', 'Arrancada'], ['armor', 'Contração'], ['ink', 'Nuvem de tinta'], ['dash', 'Emboscada'], ['dash', 'Investida'], ['hide', 'Camuflagem'], ['inflate', 'Defesa espinhosa'], ['dash', 'Linguada predatória'], ['armor', 'Blindagem'], ['electric', 'Tentáculos urticantes'], ['claw', 'Abraço devastador'], ['dash', 'Investida colossal'], ['dash', 'Emboscada'], ['claw', 'Tentáculos colossais'], ['filter', 'Filtração'], ['dash', 'Arrancada'], ['dash', 'Remada'], ['dash', 'Arrancada'], ['dash', 'Nado rápido'], ['filter', 'Filtração'], ['filter', 'Filtração'], ['filter', 'Filtração']];
let evolutionOffers=null, abilityFX=[];
function carn(m){
  return meatEaterSpecies(m.species);
}
function edible(m, f){
  return f.kind===4?herb(m)&&m.g.beak>0: omn(m)?f.kind>=0&&f.kind<4: carn(m)?f.kind===2||f.kind===3: f.kind<2;
}
function edibleCorpse(m, f){
  return carn(m)&&(m.species!==20||meatEaterSpecies(f.species)||(m.energy<herbivorePredation.hammerEnergy||f.killerId===m.id&&m.energy<92))&&(!f.shell||m.g.teeth>0);
}
function abilityName(m){
  return abilities[m.species][1];
}
function octopusMounts(n){
  // Oito raízes em um anel regular; os quatro primeiros braços ficam espelhados.
  return pairedMounts([Math.cos(PI/4+PI/8),-Math.cos(PI/4+PI/8),Math.cos(PI/8),-Math.cos(PI/8)]).slice(0,n);
}
// Selvagens nascem com todos os encaixes anatômicos ocupados.
// A Célula Ancestral nasce com um flagelo, mesmo na natureza.
// Os demais flagelos são adaptações adquiridas, não anatomia inata.
function wildSwimCount(sp,k){
  return sp===0&&k==='flagellum'?1:physicalSwimLimit(sp,k);
}
function starterSwimCount(sp,k){
  if(sp===0&&k==='flagellum')return 1;
  const full=wildSwimCount(sp,k);
  return Math.max(0,full-4);
}
function seedLocomotion(sp,g,allowExtra=true){
  g.mounts=g.mounts||{};
  for(const k of swimAnatomy[sp]||[]){
    const n=wildSwimCount(sp,k);
    g[k]=n;
    g.mounts[k]=slotsFor(g,k);
  }
}
function completeWildLocomotion(sp,g){
  g.mounts=g.mounts||{};
  for(const k of swimAnatomy[sp]||[]){
    g[k]=Math.max(wildSwimCount(sp,k),g[k]||0);
    g.mounts[k]=slotsFor(g,k);
  }
}


