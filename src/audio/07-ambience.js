// ── 07 · Áudio ambiente ─────────────────────────────────────────
function ambience(){
  try{
    if(amb){
      amb.ctx.resume().catch(()=>{
      }
);
      syncAmbience();
      return;
    }
    let ac=new (window.AudioContext||window.webkitAudioContext)(), mg=ac.createGain(), lp=ac.createBiquadFilter(), gameBus=ac.createGain(), menuBus=ac.createGain();
    gameBus.gain.value=menuBus.gain.value=0;
    gameBus.connect(ac.destination);
    menuBus.connect(ac.destination);
    mg.gain.value=0;
    mg.gain.linearRampToValueAtTime(.16, ac.currentTime+6);
    lp.type='lowpass';
    lp.frequency.value=180;
    [41, 43.3, 61.7].forEach((f, i)=>{
      let o=ac.createOscillator(), g=ac.createGain();
      o.type=i<2?'sine': 'triangle';
      o.frequency.value=f;
      g.gain.value=i<2?.5: .12;
      o.connect(g);
      g.connect(lp);
      o.start();
    }
);
    let lfo=ac.createOscillator(), lg=ac.createGain();
    lfo.frequency.value=.07;
    lg.gain.value=60;
    lfo.connect(lg);
    lg.connect(lp.frequency);
    lfo.start();
    lp.connect(mg);
    mg.connect(gameBus);
    // Seamless, low filtered water noise. Slowly varying pressure and distant, non-melodic undertones.
    let duration=12, N=Math.floor(ac.sampleRate*duration), buf=ac.createBuffer(2, N, ac.sampleRate);
    for(let ch=0; ch<2; ch++){
      let data=buf.getChannelData(ch), v=0;
      for(let i=0; i<N; i++){
        v=.94*v+.06*(Math.random()*2-1);
        data[i]=v;
      }
      let seam=Math.floor(ac.sampleRate*.45);
      for(let i=0; i<seam; i++){
        let q=i/seam;
        data[N-seam+i]=data[N-seam+i]*(1-q)+data[i]*q;
      }
      // crossfade the loop boundary
    }
    let water=ac.createBufferSource(), waterLP=ac.createBiquadFilter(), waterHP=ac.createBiquadFilter(), waterGain=ac.createGain();
    water.buffer=buf;
    water.loop=true;
    water.loopStart=.45;
    waterLP.type='lowpass';
    waterLP.frequency.value=230;
    waterHP.type='highpass';
    waterHP.frequency.value=48;
    waterGain.gain.value=.19;
    water.connect(waterHP);
    waterHP.connect(waterLP);
    waterLP.connect(waterGain);
    waterGain.connect(menuBus);
    water.start();
    let swell=ac.createOscillator(), swellGain=ac.createGain();
    swell.frequency.value=.085;
    swellGain.gain.value=65;
    swell.connect(swellGain);
    swellGain.connect(waterLP.frequency);
    swell.start();
    for(let [hz, vol, rate] of [[34, .023, .041], [48.7, .012, .027]]){
      let o=ac.createOscillator(), g=ac.createGain(), drift=ac.createOscillator(), dg=ac.createGain();
      o.type='sine';
      o.frequency.value=hz;
      g.gain.value=vol;
      drift.frequency.value=rate;
      dg.gain.value=vol*.45;
      drift.connect(dg);
      dg.connect(g.gain);
      o.connect(g);
      g.connect(menuBus);
      o.start();
      drift.start();
    }
    amb={
      ctx: ac, mg, gameBus, menuBus, state: null
    };
    ac.resume().catch(()=>{
    }
);
    syncAmbience();
    setInterval(()=>{
      if(!ambOn||paused)return;
      let o=ac.createOscillator(), g=ac.createGain(), f=rand(70, 130), n=ac.currentTime;
      o.frequency.setValueAtTime(f, n);
      o.frequency.exponentialRampToValueAtTime(f*rand(.55, .8), n+5);
      g.gain.setValueAtTime(0, n);
      g.gain.linearRampToValueAtTime(.05, n+1.5);
      g.gain.linearRampToValueAtTime(0, n+5);
      o.connect(g);
      g.connect(gameBus);
      o.start();
      o.stop(n+5.2);
    },
    18000);
  }
  catch(e){
    console.warn('Áudio ambiente indisponível:', e);
  }
}
// Browsers require a user gesture before sound can begin, including on the title screen.
function unlockAmbience(){
  if(!amb||amb.ctx.state==='suspended')ambience();
}
window.addEventListener('pointerdown', unlockAmbience, {
  capture: true
}
);
window.addEventListener('keydown', unlockAmbience, {
  capture: true
}
);
// A new ocean scale is revealed once per growth threshold, independently of spawn timing.
let oceanStage=0, oceanReveal=null;
function diveEnvelope(){
  if(!oceanReveal||mode!=="play"||dead)return 0;
  let t=oceanReveal.t, e=x=>{
    x=clamp(x, 0, 1);
    return x*x*(3-2*x);
  };
  return t<1.15?e(t/1.15): t<1.75?1: 1-e((t-1.75)/1.55);
}
const oceanStageNames=['ÁGUAS COSTEIRAS', 'ÁGUAS DE TRANSIÇÃO', 'MAR PROFUNDO', 'ZONA ABISSAL', 'DOMÍNIO DOS COLOSSAIS'];
// Progressão de combate: somente uma espécie colossal ativa por vez.
const defeatedColossals=new Set(), unlockedColossals=new Set(), colossalDefeatLog=[];
// Uma referência ao encontro real, independente da câmera e da lista de migração.
let activeColossal=null;
function currentColossal(){
  return mobs.find(n=>n.abyssEncounter&&n.hp>0)||null;
}
function preserveColossal(){
  const n=activeColossal;
  if(!n||n.hp<=0||n.deathQueued||defeatedColossals.has(n.species))return;
  if(!Number.isFinite(n.x)||!Number.isFinite(n.z)){
    n.x=n.lastColossalPosition.x;n.z=n.lastColossalPosition.z;
    n.vx=n.vz=n.knockX=n.knockZ=0;
  }
  n.lastColossalPosition={x:n.x,z:n.z};
  if(!mobs.includes(n)&&!currentColossal())mobs.push(n);
}
function giantUnlocked(q, m=player){
  const index=abyssZones.indexOf(q);
  if(!m||index<0||!abyssZones.slice(0,index).every(b=>defeatedColossals.has(b.species)))return false;
  if(m===player&&unlockedColossals.has(q.species))return true;
  const eligible=(m.gen||1)>=(q.minGen||1)&&adultSize(m)>=q.gate;
  if(eligible&&m===player)unlockedColossals.add(q.species);
  return eligible;
}
function registerColossalDefeat(n){
  if(!n.abyssEncounter||defeatedColossals.has(n.species))return;
  if(activeColossal===n)activeColossal=null;
  colossalDefeatLog.push({species:speciesNames[n.species],time:sim,cause:n.deathCause||'combat',energy:n.energy,lastHit:n.lastColossalHit||null});
  // A vitória do ecossistema também conclui o encontro; fome não conta como combate.
  if(n.deathCause==='starvation'){
    giantSpawnAt.set(n.species,sim+15);
    roamClock=sim+5;
    say(speciesNames[n.species]+' caiu no ecossistema. Outro emergirá das profundezas.');
    return;
  }
  defeatedColossals.add(n.species);
  const next=abyssZones[abyssZones.findIndex(q=>q.species===n.species)+1];
  say(speciesNames[n.species]+' derrotado! '+(next?'Próximo: '+speciesNames[next.species]:'Todos os colossais derrotados.'));
  roamClock=Math.max(roamClock,sim+5);
}
function resetOceanReveal(){
  oceanStage=0;
  oceanReveal=null;
  const el=$('oceanReveal');
  if(el)el.classList.remove('visible');
}
function updateOceanReveal(dt){
  if(mode!=='play'||dead||!player)return 1;
  let reached=abyssZones.filter(q=>giantUnlocked(q)).length;
  if(reached>oceanStage){
    oceanStage=reached;
    oceanReveal={
      t: 0, stage: reached
    };
    $('oceanStageTitle').textContent=oceanStageNames[reached];
    $('oceanReveal').classList.add('visible');
  }
  if(!oceanReveal)return 1;
  let r=oceanReveal;
  r.t+=dt;
  let ease=x=>{
    x=clamp(x, 0, 1);
    return x*x*(3-2*x);
  },
  envelope=r.t<.85?ease(r.t/.85): r.t<1.6?1: 1-ease((r.t-1.6)/1.45);
  if(r.t>=3.30){
    oceanReveal=null;
    $('oceanReveal').classList.remove('visible');
    return 1;
  }
  return 1-.34*diveEnvelope();
}
const inkClouds=[], encountered=new Set();
let abyssSpawnClock=0, backgroundClock=8, backgroundIndex=0, roamClock=0;
let nextAbyssSound=0;
function abyssSound(t){
  if(!amb||!ambOn||paused||t<nextAbyssSound)return;
  let b=[...abyss.filter(q=>q.active), ...mobs.filter(q=>q.abyssEncounter&&q.hp>0&&(q.species===29||q.chargeWind>0))].filter(q=>dist(q, player)<Math.max(30, size(q)*5)).sort((a, b)=>dist(a, player)-dist(b, player))[0];
  if(!b)return;
  nextAbyssSound=t+rand(15, 25);
  try{
    let ac=amb.ctx, dur=5.5, N=Math.floor(ac.sampleRate*dur), buf=ac.createBuffer(1, N, ac.sampleRate), a=buf.getChannelData(0), last=0;
    for(let i=0; i<N; i++){
      last=.965*last+.035*rand(-1, 1);
      a[i]=last*3;
    }
    let src=ac.createBufferSource(), lp=ac.createBiquadFilter(), gain=ac.createGain(), pan=ac.createStereoPanner?ac.createStereoPanner(): null, now=ac.currentTime;
    src.buffer=buf;
    lp.type='lowpass';
    lp.frequency.setValueAtTime(85, now);
    lp.frequency.exponentialRampToValueAtTime(340, now+2.6);
    lp.frequency.exponentialRampToValueAtTime(65, now+dur);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.72, now+2.5);
    gain.gain.linearRampToValueAtTime(0, now+dur);
    src.connect(lp);
    lp.connect(gain);
    if(pan){
      let side=b.x>player.x?1: -1;
      pan.pan.setValueAtTime(side*.85, now);
      pan.pan.linearRampToValueAtTime(-side*.85, now+dur);
      gain.connect(pan);
      pan.connect(amb.mg);
    }
    else gain.connect(amb.mg);
    src.start();
    let o=ac.createOscillator(), og=ac.createGain();
    o.frequency.setValueAtTime(57, now);
    o.frequency.exponentialRampToValueAtTime(29, now+dur);
    og.gain.setValueAtTime(0, now);
    og.gain.linearRampToValueAtTime(.22, now+2.5);
    og.gain.linearRampToValueAtTime(0, now+dur);
    o.connect(og);
    og.connect(amb.mg);
    o.start();
    o.stop(now+dur);
  }
  catch(e){
  }
}
// O sul do minimapa (z positivo) torna-se uma fossa progressivamente escura.
function depthAt(x,z){
  let d=0;
  for(const q of abyssZones){
    const v=1-Math.hypot(x-q.x,z-q.z)/(q.r*1.55);
    d=Math.max(d,clamp(v*1.5,0,1)*(q.species===29?1.0:.62));
  }
  return d;
}
// A hammerhead has no visual target acquisition. Continuous sensory signals, not permanent knowledge of a target.
function hammerRange(m){
  return 22+size(m)*2;
}
function hammerSense(m, n){
  if(!n||n.hp<=0||n===m||n.decorative||phasing(n))return false;
  let d=dist(m, n), r=hammerRange(m);
  if((n.bloodScent>0||n.bleedTime>0)&&d<r+14)return true;
  if((n.boost>0||n.sprintTime>0||n.chargeTime>0)&&d<r+18)return true;
  if((n.camoSignalUntil||0)>sim&&d<r+5)return true;
  return Math.hypot(n.vx||0, n.vz||0)>.20&&d<r;
}
// Primitive shark: short visual range, long-range olfactory tracking of any fresh wound.
function sharkBlood(n){
  return (n?.bloodScent||0)>0||(n?.bleedTime||0)>0;
}
function bloodRange(m){
  return 39+5*(clamp(m.g.bloodGene||1, 1, 8)-1);
}
function bloodTarget(m){
  if(!carn(m)||!m.g.bloodGene)return null;
  let nearest=null, best=bloodRange(m);
  for(let n of mobs){
    if(n===m||n.species===m.species||n.hp<=0||n.decorative||!sharkBlood(n)||phasing(n))continue;
    let d=dist(m, n);
    if(d<=best){
      best=d;
      nearest=n;
    }
  }
  return nearest;
}
function scentActive(m){
  return !!(m?.g?.bloodGene&&m.bloodFaroTime>0&&m.bloodFaroTarget?.hp>0&&sharkBlood(m.bloodFaroTarget)&&dist(m, m.bloodFaroTarget)<=bloodRange(m));
}
function useBloodFaro(m){
  if(!carn(m)||!m.g.bloodGene||m.bloodFaroCD>0||m.hp<=0||m.stun>0||m.energy<6||hardActive(m)||phasing(m))return false;
  let t=bloodTarget(m);
  if(!t){
    if(m===player)say('Faro de Sangue · nenhum rastro próximo');
    return false;
  }
  m.bloodFaroTime=8;
  m.bloodFaroCD=24;
  m.bloodFaroTarget=t;
  m.energy-=6;
  if(m===player)say('Faro de Sangue · rastro detectado');
  return true;
}
function updateBloodFaro(m, dt){
  m.bloodFaroCD=Math.max(0, (m.bloodFaroCD||0)-dt);
  m.bloodFaroTime=Math.max(0, (m.bloodFaroTime||0)-dt);
  m.bloodFaroTarget=m.bloodFaroTime>0?bloodTarget(m): null;
}
function bloodDamageFactor(m, n){
  return scentActive(m)&&n===m.bloodFaroTarget&&n.hp/maxHP(n)<=.30?1+.08*clamp(m.g.bloodGene, 1, 8): 1;
}
function sharkSense(m, n){
  if(!n||n===m||n.hp<=0||n.decorative||phasing(n))return false;
  let d=dist(m, n);
  if(sharkBlood(n)&&d<34+Math.min(6, size(m)*1.25))return true;
  if(m.blind>0||n.species===6&&n.hidden>0)return false;
  return d<=contactRange(m, n)+5.5;
}
function visibleTo(observer, target){
  if(scentActive(observer)&&observer.bloodFaroTarget===target)return true;
  if(observer?.species===10&&observer!==player&&target?.hp!==undefined&&target.species!==10)return sharkSense(observer, target);
  if(observer?.species===20&&target?.hp!==undefined&&target.species!==20)return hammerSense(observer, target);
  return !(target?.species===6&&target.hidden>0&&observer?.species!==20);
}
function forgetSilentTargets(m, sense=hammerSense){
  let silent=n=>n&&n.hp!==undefined&&n.species!==m.species&&!sense(m, n);
  if(silent(m.target)){
    m.target=null;
    m.intent='wander';
    m.bitePending=false;
    m.ai=0;
  }
  if(silent(m.rival))m.rival=null;
  if(silent(m.predatorContact)){
    m.predatorContact=null;
    m.predatorDuel=false;
  }
  if(silent(m.familyThreat)){
    m.familyThreat=null;
    m.familyUntil=0;
  }
  if(silent(m.aggressor)){
    m.aggressor=null;
    m.alert=0;
  }
  if(silent(m.rivalRetreatFrom)){
    m.rivalRetreatFrom=null;
    m.rivalRetreatUntil=0;
  }
  if(silent(m.ecoPrey)){
    m.ecoPrey=null;
    m.ecoScanAt=0;
  }
  if(silent(m.ecoThreat))m.ecoThreat=null;
}
function pushAway(source, target, force){
  let dx=target.x-source.x, dz=target.z-source.z, d=Math.hypot(dx, dz)||1;
  let f=force*(target.species===20?.25: 1);
  target.knockX=dx/d*f;
  target.knockZ=dz/d*f;
}

