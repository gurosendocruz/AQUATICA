// ── 06 · Editor: pontos de montagem e encaixes ─────────────────────────────────────────
function nearestAttachment(candidates,p){
  if(!candidates.length)return null;
  if(!p)return {...candidates[0]};
  return {...candidates.reduce((best,q)=>{
    const score=a=>Math.abs(a.t-p.t)+.55*Math.abs(Math.sin(a.phi)-Math.sin(p.phi))+.2*Math.abs(Math.cos(a.phi)-Math.cos(p.phi));
    return score(q)<score(best)?q:best;
  })};
}
function normalizeGenomeMounts(sp,g){
  g.speciesId=sp;
  g.mounts=g.mounts||{};
  for(const k of spatial){
    if(!upgradeAllowed(k,sp)){g[k]=0;g.mounts[k]=[];continue;}
    if(mobility.includes(k)){
      g[k]=clamp(g[k]||0,0,upgradeLimit(k,sp));
      g.mounts[k]=slotsFor(g,k);
      continue;
    }
    if(k==='spikes'){
      const result=[];
      for(const p of slotsFor(g,k).slice(0,upgradeLimit(k,sp))){
        const q=horizontalSpikeMount(p);
        if(cellMountClear(q,result))result.push(q);
        else {const fallback=nearestAttachment(horizontalSpikePoints().filter(v=>cellMountClear(v,result)),q);if(fallback)result.push(fallback);}
      }
      g.spikes=result.length;g.mounts.spikes=result;continue;
    }
    const candidates=attachmentSlots(sp,k), result=[];
    if(!candidates.length){g[k]=0;g.mounts[k]=[];continue;}
    for(const p of slotsFor(g,k)){
      const q=nearestAttachment(candidates.filter(r=>!result.some(v=>sameAttachment(r,v))),p);
      if(q)result.push(q);
    }
    g.mounts[k]=result;
    if(k==='spikes')g.spikes=result.length;
  }
  return g;
}

const fishStageNames=['', 'Primeira barbatana', 'Segunda barbatana', 'Nadadeiras', 'Nadadeiras', 'Nadadeiras', 'Nadadeiras', 'Nadadeiras', 'Nadadeiras'];

function adaptationName(k, g){
  return k==='caudal'?fishStageNames[Math.min(8, (g.caudal||0)+1)]: upgrades.find(u=>u[0]===k)?.[2]||k;
}
function adaptationDescription(k,g){
  if(mobility.includes(k)){
    const max=physicalSwimLimit(g.speciesId,k), count=slotsFor(g,k).length;
    if(count>=max)return 'Mais velocidade de nado, sem acrescentar peças ao modelo.';
    if(g.speciesId===5&&k==='tentacle')return 'Adiciona um tentáculo à borda do sino, com ondulação natural independente.';
    if(isModularSwim(g.speciesId,k))return `Instale o flagelo em qualquer região livre do corpo (${count}/${max}). Depois, melhora apenas a velocidade.`;
    if(k==='caudal'||k==='fins')return count===0?'Escolha o lado esquerdo ou direito. A posição e inclinação são fixas.':'Instale a segunda barbatana no lado oposto.';
    return `Escolha um dos encaixes fixos livres (${count}/${max} instalados). Após completar, melhora apenas a velocidade.`;
  }
  return upgrades.find(u=>u[0]===k)?.[3]||'';
}
const spatial=new Set(['teeth', 'spikes', 'fins', 'glow', 'beak', 'caudal', 'tentacle', 'flagellum', 'paddle']);
const uniqueOrgans=new Set(['teeth', 'beak', 'glow', 'caudal']);
function automaticOrgan(k,g){
  if(mobility.includes(k))return availableAttachments(g.speciesId,k,g).length===0;
  return uniqueOrgans.has(k)&&(g[k]>0||k==='glow'||k==='teeth');
}
function organMount(k, g){
  return slotsFor(g, k)[0]||defaultMount[k];
}
// Coordenadas dos encaixes anatômicos; a locomoção usa exclusivamente os pontos fixos acima.
// t: -1 tail .. +1 snout (position along the spine). phi: 0 dorsal, PI/2 right flank, PI ventral, -PI/2 (or 3PI/2) left flank.
const defaultMount={
  caudal: {
    t: -.985, phi: PI/2
  },
  tentacle: {
    t: -.58, phi: PI/2
  },
  flagellum: {
    t: -.72, phi: 3*PI/2
  },
  paddle: {
    t: -.28, phi: PI/2
  },
  beak: {
    t: .985, phi: 0
  },
  teeth: {
    t: .83, phi: PI/2
  },
  spikes: {
    t: .05, phi: 0
  },
  shell: {
    t: -.08, phi: 0
  },
  fins: {
    t: -.05, phi: PI/2
  },
  venom: {
    t: .32, phi: 0
  },
  gills: {
    t: .46, phi: PI/2
  },
  sense: {
    t: .74, phi: PI*.42
  },
  filter: {
    t: .8, phi: 0
  },
  glow: {
    t: .48, phi: 0
  },
  electric: {
    t: .36, phi: PI/2
  },
  inflate: {
    t: 0, phi: 0
  },
  sonar: {
    t: .56, phi: 0
  },
  vision: {
    t: .68, phi: 0
  },
  armor: {
    t: -.1, phi: 0
  },
  jet: {
    t: -.76, phi: PI
  }
};
function defaultMouthMount(m){
  return {
    t: .91, phi: PI/2
  };
}
function isOral(k){
  return k==='teeth'||k==='beak';
}

function cleanMount(k, p){
  if(k==='spikes')return horizontalSpikeMount(p);
  let t=clamp(Number.isFinite(p?.t)?p.t: 0, -.985, .985), phi=((Number.isFinite(p?.phi)?p.phi: 0)%TAU+TAU)%TAU;
  if(k==='beak')return {t:.985,phi:0};
  if(k==='glow'){
    t=clamp(t, .20, .76);
    let a=phi>PI?phi-TAU: phi;
    phi=(clamp(a, -.62, .62)+TAU)%TAU;
  }
  let centered=(k==='spikes'||k==='beak')&&t>=.92&&Math.abs(Math.sin(phi))<.12;
  let rearC=k==='spikes'&&t<=-.92&&Math.abs(Math.sin(phi))<.12;
  if(centered){
    t=.985;
    phi=0;
  }
  else if(rearC){
    t=-.985;
    phi=0;
  }
  else{
    if(mobility.includes(k)||k==='spikes')phi=Math.sin(phi)<0?3*PI/2: PI/2;
    if(isOral(k)){
      t=Math.max(-.58, t);
      if(Math.abs(Math.sin(phi))<.70)phi=Math.sin(phi)<0?3*PI/2: PI/2;
    }
  }
  return {
    t, phi
  };
}
function randomMount(){
  return {
    t: rand(-.8, .8), phi: rand(0, TAU)
  };
}
function isMount(v){
  return v&&typeof v.phi==='number'&&typeof v.t==='number';
}
function slotsFor(g,k){
  if(g.speciesId===5&&k==='tentacle')return jellyTentacleSlots(g[k]||JELLY_START_TENTACLES);
  if(isModularSwim(g.speciesId,k)){
    const n=Math.min(CELL_FLAGELLA_MAX,Math.max(0,g[k]||0)), old=g.mounts?.[k]||[], result=[];
    if(n)result.push({t:-.985,phi:PI/2}); // flagelo traseiro natural
    for(let i=1;i<n;i++){
      let q=isMount(old[i])?freeCellMount(old[i]):null;
      if(!q||!cellMountClear(q,result))q=modularSpawnPoints().find(p=>cellMountClear(p,result));
      if(q)result.push(q);
    }
    return result;
  }
  if(mobility.includes(k)&&Number.isInteger(g.speciesId)){
    const candidates=fixedSwimSlots(g.speciesId,k), result=[];
    const count=Math.min(candidates.length,Math.max(0,g[k]||0));
    const old=g.mounts?.[k]||[];
    for(let i=0;i<count;i++){
      const free=candidates.filter(p=>!result.some(q=>sameAttachment(p,q)));
      // Encaixes de nascimento são normalizados; níveis virtuais nunca criam peças.
      const q=nearestAttachment(free,isMount(old[i])?old[i]:null);
      if(q)result.push(q);
    }
    return result;
  }
  let v=g.mounts?.[k]||[], n=uniqueOrgans.has(k)?Math.min(1,g[k]||0):g[k]||0, base=defaultMount[k]||{t:0,phi:0};
  return Array.from({length:n},(_,i)=>cleanMount(k,isMount(v[i])?v[i]:isOral(k)?{t:base.t,phi:i%2?TAU-base.phi:base.phi}:{t:base.t+(i===0?0:((i*.17)%.5-.25)),phi:base.phi+i*.63}));
}
function cloneGenome(g){
  return {
    ...g, mounts: Object.fromEntries([...spatial].map(k=>[k, slotsFor(g, k)]))
  };
}

function addPart(g,k,mount){
  if((g[k]||0)>=upgradeLimit(k,g.speciesId))return;
  if(g.speciesId===5&&k==='tentacle'){
    g[k]=(g[k]||JELLY_START_TENTACLES)+1;
    g.mounts={...(g.mounts||{}),[k]:jellyTentacleSlots(g[k])};
    return;
  }
  if(isModularSwim(g.speciesId,k)){
    const arr=slotsFor(g,k);
    if(arr.length<CELL_FLAGELLA_MAX){
      const q=isMount(mount)?freeCellMount(mount):null;
      const next=q&&cellMountClear(q,arr)?q:availableAttachments(g.speciesId,k,g)[0];
      if(!next)return;
      arr.push(next);
    }
    g[k]=(g[k]||0)+1;g.mounts={...(g.mounts||{}),[k]:arr};return;
  }
  if(mobility.includes(k)){
    const arr=slotsFor(g,k);
    const free=availableAttachments(g.speciesId,k,g);
    const q=nearestAttachment(free,mount);
    g[k]=(g[k]||0)+1;
    if(q)arr.push(q);
    g.mounts={...(g.mounts||{}),[k]:arr};
    return;
  }
  const arr=slotsFor(g,k);
  if(k==='spikes'){
    const q=isMount(mount)?horizontalSpikeMount(mount):null;
    const next=q&&cellMountClear(q,arr)?q:nearestAttachment(availableAttachments(g.speciesId,k,g),q);
    if(!next)return;
    arr.push(next);g.spikes=arr.length;g.mounts={...(g.mounts||{}),spikes:arr};return;
  }
  g[k]=(g[k]||0)+1;
  if(spatial.has(k)){
    if(!uniqueOrgans.has(k)||!arr.length)arr.push(cleanMount(k,mount||(uniqueOrgans.has(k)?defaultMount[k]:randomMount())));
    g.mounts={...(g.mounts||{}),[k]:arr};
  }
}
const extraShape=[[.27, .85, .58], [.62, .48, .71], [.72, .45, .72], [.52, .60, .92], [.72, .42, 1.45], [.78, .18, 1.12], [.65, .55, .95], [.22, .24, 1.75], [.58, .32, 1.04], [.68, .52, .68], [.48, .48, 1.65], [.63, .53, 1.65], [.55, .43, 1.58], [.80, .62, .9], [.45, .40, .85], [.53, .64, .94], [.30, .38, .55], [.63, .48, 1.03], [.35, .68, 1.02], [.65, .47, .65], [.53, .45, .66], [.51, .22, .51]];
function bodyRadii(m){
  let s=size(m), w=s*.67*m.g.width, l=s*.94*m.g.length, sp=m.species;
  if(sp===6)return [.24*s, .99*s*m.g.length];
  if(sp===11)return [.69*s, .92*s];
  if(sp===26)return [.49*s, 1.68*s];
  if(sp===27)return [.67*s, 1.78*s];
  if(sp===28)return [.37*s, 1.55*s];
  if(sp>=16){
    let d=extraShape[sp-16];
    return [s*d[0]*m.g.width, s*d[2]*m.g.length];
  }
  if([2, 3, 10, 11, 12, 13, 14].includes(sp)){
    if(sp===11||sp===13)return [w*.95, l*1.35];
    if(sp===12)return [w*.88, l*.94];
    return [w*.57, l*1.4];
  }
  if(sp===5)return [w*1.38, w*1.38];
  if(sp===9)return [w*1.23, w*1.23];
  if(sp===6||sp===8)return [w*.76, l*.85];
  if(sp===15)return [w*.65, l*1.15];
  return [w*.9, l*.94];
}
function bodyRadiusY(m){
  let s=size(m), g=m.g, sp=m.species;
  if(sp===6)return .16*s;
  if(sp===11)return .19*s;
  if(sp===26)return .49*s;
  if(sp===27)return .68*s;
  if(sp===28)return .40*s;
  if(sp>=16)return s*extraShape[sp-16][1]*g.body;
  if([2, 3, 10, 11, 12, 13, 14].includes(sp)){
    let ray=sp===11||sp===13, puffer=sp===12;
    return s*(ray?.22: puffer?.57: .42)*g.body*(puffer&&m.guard>0?1.5: 1);
  }
  if(sp===15)return .44*s;
  if(sp===5)return bodyRadii(m)[0]*.9;
  if(sp===6||sp===8)return bodyRadii(m)[0]*.8;
  if(sp===9)return .53*s;
  return .54*s*g.body;
}
// A point anywhere on the creature's body surface, like Spore's free part placement: t runs snout->tail, phi circles the cross-section (0 dorsal, PI ventral).
function surfaceSpan(m){
  let s=size(m), g=m.g, sp=m.species, w=.67*s*g.width, l=.94*s*g.length;
  if(sp===4||sp===7)return .9*l+.39*s;
  if(sp===5)return w*1.45*1.10;
  if(sp===0)return l;
  if([3, 10, 14].includes(sp))return l*1.42;
  if(sp===12)return l*.94*(1+.45*inflateAmount(m));
  if(sp===33)return .98*s;
  return bodyRadii(m)[1];
}
function inflateAmount(m){
  return m.g.inflate&&m.guard>0?Math.max(0, Math.min(1, m.guard*3, (2.8-m.guard)*7)): 0;
}
function sectionAt(m, t, phi, clock=sim){
  let s=size(m), g=m.g, sp=m.species, w=.67*s*g.width, l=.94*s*g.length, span=surfaceSpan(m), z=t*span, dx=Math.sin(phi), dy=Math.cos(phi), r=0;
  // Intersection of the radial line with an elliptical slice. The farthest positive root is the visible envelope.
  function ellipse(rx, ry, cy=0){
    if(rx<=.00001||ry<=.00001)return;
    let A=(dx/rx)**2+(dy/ry)**2, B=-2*dy*cy/(ry*ry), C=(cy/ry)**2-1, D=B*B-4*A*C;
    if(D>=0)r=Math.max(r, (-B+Math.sqrt(D))/(2*A));
  }
  function ellipsoid(rx, ry, rz, cz=0, cy=0){
    let q=(z-cz)/rz;
    if(Math.abs(q)<1){
      let f=Math.sqrt(1-q*q);
      ellipse(rx*f, ry*f, cy);
    }
  }
  function fish(rx, ry, rz, kind=0, cz=0, cy=0){
    let q=(z-cz)/rz*.5+.5;
    if(q<=0||q>=1)return;
    let f=kind===2?Math.pow(Math.sin(PI*q), .43)*(.82+.12*q): Math.pow(Math.sin(PI*q), .68)*(.37+.91*q)*(kind===1?.94+.18*Math.sin(PI*q): 1);
    ellipse(rx*f, ry*f*(.87+.13*Math.sin(PI*q)), cy);
  }
  if(sp===0){
    fish(w, .54*s*g.body, l);
    ellipsoid(w*.59, .17*s, l*.58, -l*.15, .39*s);
    ellipsoid(w*.28, .11*s, l*.30, -l*.22, .46*s);
  }
  else if([3, 10, 14].includes(sp)){
    fish(w*.70, .42*s*g.body, l*1.42, sp===10?1: 0);
    ellipsoid(w*.57, .105*s, l*.88, l*.06, -.21*s);
  }
  else if(sp===12){
    let f=inflateAmount(m);
    fish(w*(1+.55*f), .57*s*g.body*(m.guard>0?1.5: 1), l*.94*(1+.45*f), 2);
    ellipsoid(w*(1+.55*f)*.57, .105*s, l*(1+.45*f)*.88, l*.06, -.21*s);
  }
  else if(sp===4||sp===7){
    for(let j=0; j<6; j++)ellipsoid(w*(1-Math.abs(j-2.5)*.11), .36*s, .39*s, (j-2.5)*l*.36);
    ellipsoid(w*.59, .17*s, l*.58, -l*.15, .39*s);
    ellipsoid(w*.28, .11*s, l*.30, -l*.22, .46*s);
    if(g.hardShell&&!m.shellClosed){
      let [rx, rz]=bodyRadii(m), ry=bodyRadiusY(m);
      fish(rx*.77, ry*.29, rz*.77, 0, -rz*.24, ry*.64);
    }
  }
  else if(sp===5){
    let pulse=1+.10*Math.sin(clock*2.6+m.id);
    let rr=w*1.45*pulse;
    ellipsoid(rr, .62*s/pulse, rr, 0, -.10*s);
    ellipsoid(w*1.12, .19*s, w*1.12, 0, .03*s);
    if(dy<0)r=Math.min(r, (.23*s)/Math.max(.001, -dy));
  }
  else if(sp===33){
    fish(.49*s, .48*s, .98*s, 2);
    ellipsoid(.16*s, .14*s, .27*s, .74*s, -.05*s);
  }
  else {
    let [rx, rz]=bodyRadii(m), ry=bodyRadiusY(m);
    let f=Math.sqrt(Math.max(.004, 1-(z/rz)**2));
    ellipse(rx*f, ry*f);
  }
  return {
    x: dx*r, y: dy*r, z, r
  };
}
function mountPoint(m, t, phi, clock=sim){
  let tt=clamp(t, -.985, .985), p=sectionAt(m, tt, phi, clock);
  if(tt>=.92&&Math.abs(Math.sin(phi))<.12){
    let s=size(m), z=m.species===5?.67*s*m.g.width*1.45*(1+.10*Math.sin(clock*2.6+m.id))*.985: m.species===33?.98*s: surfaceSpan(m)*.985;
    return {
      x: 0, y: m.species===33?-.05*s: m.species===5?-.10*s: 0, z, t: .985, phi: 0, clock, frontCenter: true, nativeBeak: m.species===33
    };
  }
  if(m.species===33&&tt>=.98)return {
    x: 0, y: -.05*size(m), z: .96*size(m), t: .985, phi: PI/2, nativeBeak: true
  };
  return {
    ...p, t: tt, phi, clock
  };
}
function localWorld(m, x, z){
  let a=m.angle;
  return {
    x: m.x+Math.cos(a)*x+Math.sin(a)*z, z: m.z-Math.sin(a)*x+Math.cos(a)*z
  };
}
function surfaceNormal(m, p){
  if(p.nativeBeak||p.frontCenter)return [0, 0, 1];
  let eps=.004, t=p.t, phi=p.phi, a=sectionAt(m, clamp(t-eps, -.985, .985), phi, p.clock), b=sectionAt(m, clamp(t+eps, -.985, .985), phi, p.clock), c=sectionAt(m, t, phi-eps, p.clock), d=sectionAt(m, t, phi+eps, p.clock);
  let n=norm(cross([b.x-a.x, b.y-a.y, b.z-a.z], [d.x-c.x, d.y-c.y, d.z-c.z]));
  if(dot(n, [p.x, p.y, p.z])<0)n=n.map(x=>-x);
  return Math.hypot(...n)>.5?n: norm([Math.sin(phi), Math.cos(phi), t]);
}
function oralDirection(p, n){
  let q=norm([n[0], 0, n[2]]);
  if(Math.hypot(q[0], q[2])<.01)return norm([Math.sin(p.phi), 0, Math.max(.12, p.t)]);
  return q;
}
// Spike attachments use the solid body meshes, never the broad collision radii or limbs.
function coreShapes(m, clock=sim){
  let g=m.g, sp=m.species, w=.67*g.width, l=.94*g.length, shapes=[];
  const E=(rx, ry, rz, cz=0, cy=0, cx=0, kind=-1)=>shapes.push({
    rx, ry, rz, cz, cy, cx, kind
  }
);
  const F=(rx, ry, rz, kind=0, cz=0, cy=0)=>E(rx, ry, rz, cz, cy, 0, kind);
  if(sp===0)F(w, .54*g.body, l);
  else if([3, 10, 14].includes(sp))F(w*.70, .42*g.body, l*1.42, sp===10?1: 0);
  else if(sp===12){
    let f=inflateAmount(m);
    F(w*(1+.55*f), .57*g.body*(m.guard>0?1.5: 1), l*.94*(1+.45*f), 2);
  }
  else if(sp===4||sp===7){
    for(let j=0; j<6; j++)E(w*(1-Math.abs(j-2.5)*.11), .36, .39, (j-2.5)*l*.36);
  }
  else if(sp===5){
    let pulse=1+.10*Math.sin(clock*2.6+m.id), r=w*1.45*pulse;
    E(r, .62/pulse, r, 0, -.10);
  }
  else if(sp===6){
    for(let i=0; i<14; i++){
      let f=i/13, r=.21-.12*f;
      E(r, r*.70, .15*g.length, (.82-1.95*f)*g.length, -.06, Math.sin(clock*3.5-i*.48)*.19*f);
    }
  }
  else if(sp===11)F(.67, .19, .90, 2, 0, -.02);
  else if(sp===15)F(w*.72, .44, l*1.25, 0, -l*.25);
  else if(sp===16){
    let tilt=.9, rz=Math.hypot(.59*Math.sin(tilt), .36*Math.cos(tilt));
    E(.23, .59, rz, -.10, 0);
    shapes[shapes.length-1].slope=Math.sin(tilt)*Math.cos(tilt)*(.59**2-.36**2)/(rz**2);
    E(.22, .24, .35, .18, .47);
    F(.095, .095, .29, 0, .51, .40);
  }
  else if(sp===17){
    E(.60, .48, .68, -.12, .02);
    E(.32, .22, .29, .53, -.12);
  }
  else if(sp===18||sp===25)E(sp===18?.47: .55, .46, .54, 0, .11);
  else if(sp===19){
    F(.53, .58, .96, 2, 0, .03);
    E(.43, .23, .34, .70, -.18);
  }
  else if(sp===20){
    F(.39, .40, 1.40, 1, -.12);
    E(.93, .22, .35, .93, .01);
  }
  else if(sp===23){
    for(let i=0; i<14; i++){
      let f=i/13, x=Math.sin(clock*(m.tailAnim>0?13: 3.8)-i*.51)*(m.tailAnim>0?.48: .18)*f;
      E(.19*(1-.60*f), .27*(1-.56*f), .24, .70-i*.17, 0, x);
    }
  }
  else if(sp===24){
    for(let j=0; j<8; j++){
      let r=1-Math.abs(j-3.5)*.095;
      E(.57*r, .32*r, .25, (j-3.5)*.25);
    }
  }
  else if(sp===26){
    F(.48*(1+.035*Math.sin(clock*1.8+m.id)), .49, 1.55, 0, -.62, .05);
    F(.43, .38, .55, 2, .50, -.015);
  }
  else if(sp===27){
    F(.67, .68, 1.78, 1, -.20, .02);
    F(.56, .43, .79, 2, .85, .005);
  }
  else if(sp===28){
    F(.37, .40, 1.38, 1, -.22, .02);
    F(.30, .27, .55, 0, .71, .08);
    F(.17, .085, .67, 0, 1.15, .14);
  }
  else if(sp===29)F(.67, .60, 1.08, 2, -.35, .12);
  else if(sp===30){
    let sw=Math.sin(clock*5+m.id);
    for(let j=0; j<5; j++){
      let z=(j-2)*.30;
      E(.34, .30, .25, z, .02, sw*.06);
    }
  }
  else if([31, 33, 34].includes(sp)){
    F(sp===33?.49: .30, sp===34?.73: sp===31?.64: .48, .98, 2);
    E(sp===33?.20: .16, sp===33?.19: .14, sp===33?.21: .27, sp===33?.78: .74, -.05);
  }
  else if(sp===32)F(.19, .25, .61);
  else if(sp===35){
    let sw=Math.sin(clock*5+m.id), r=.66*(1+.12*sw);
    E(r, .43, r, 0, .10);
  }
  else if(sp===36)F(.49, .40, .75, 2);
  else if(sp===37)E(.32, .20, .32);
  else F(w, .54*g.body, l);
  return shapes;
}
// Espinhos no contorno horizontal de 360 graus, inclusive os dois polos.
// A mesma normal de superfície orienta a peça e a hitbox.
function freeSpikePoint(m,slot,clock=sim,prepared=null){
  slot=horizontalSpikeMount(slot);
  const shapes=prepared?.shapes||coreShapes(m,clock), S=prepared?.S||size(m), s=S*(1-.36*(m.shellAnim||0));
  const lo=prepared?.lo??Math.min(...shapes.map(a=>a.cz-a.rz)),hi=prepared?.hi??Math.max(...shapes.map(a=>a.cz+a.rz));
  const z=mix(lo,hi,(slot.t+1)/2),dx=Math.sin(slot.phi),dy=0;
  if(Math.abs(slot.t)===1){
    const sign=slot.t, a=shapes.reduce((best,q)=>sign*q.cz+q.rz>sign*best.cz+best.rz?q:best);
    const y=a.cy+(a.slope||0)*(z-a.cz),bob=.65*(s-S)+Math.sin(clock*2+m.id)*.065*(s-S);
    return {x:a.cx*s,y:y*s+bob,z:z*s,t:slot.t,phi:0,clock,spikeNormal:[0,0,sign]};
  }
  const section=(a,u)=>{if(Math.abs(u)>=1)return 0;const q=(u+1)/2;return a.kind<0?Math.sqrt(1-u*u):a.kind===2?Math.pow(Math.sin(PI*q),.43)*(.82+.12*q):Math.pow(Math.sin(PI*q),.68)*(.37+.91*q)*(a.kind===1?.94+.18*Math.sin(PI*q):1);};
  let best=null;
  for(const a of shapes){
    const u=(z-a.cz)/a.rz,r=section(a,u);if(r<=0)continue;
    const rx=a.rx*r,ry=a.ry*r*(a.kind<0?1:.87+.13*Math.sin(PI*(u+1)/2));
    const cy=a.cy+(a.slope||0)*(z-a.cz),len=1/Math.hypot(dx/rx,dy/ry),x=a.cx+dx*len,y=cy+dy*len;
    // Gradiente da seção elíptica com inclinação longitudinal da malha.
    const h=.0005,dr=(section(a,u+h)-section(a,u-h))/(2*h*a.rz);
    const gx=dx*len/(rx*rx),gy=dy*len/(ry*ry),gz=-dr/Math.max(.0001,r)-gy*(a.slope||0);
    const score=x*dx+y*dy;
    if(!best||score>best.score)best={x,y,z,score,n:norm([gx,gy,gz])};
  }
  if(!best){const a=shapes.reduce((a,b)=>Math.abs(a.cz-z)<Math.abs(b.cz-z)?a:b);best={x:a.cx+dx*a.rx*.98,y:a.cy+dy*a.ry*.98,z:a.cz,n:norm([dx/a.rx,dy/a.ry,0])};}
  // A água-viva tem sino aberto: sua borda inferior é o último ponto sólido.
  if(m.species===5){const pulse=1+.10*Math.sin(clock*2.6+m.id),edge=-.10+.62/pulse*Math.cos(PI*.57);if(best.y<edge){best.y=edge;best.n=norm([best.x,0,best.z]);}}
  const bob=.65*(s-S)+Math.sin(clock*2+m.id)*.065*(s-S);
  return {x:best.x*s,y:best.y*s+bob,z:best.z*s,t:slot.t,phi:slot.phi,clock,spikeNormal:best.n};
}
function spikeMountPoint(m, slot, clock=sim){
  let S=size(m), shrink=1-.36*(m.shellAnim||0), s=S*shrink, shapes=coreShapes(m, clock);
  let front=slot.t>=.92&&Math.abs(Math.sin(slot.phi))<.12, rear=slot.t<=-.92&&Math.abs(Math.sin(slot.phi))<.12, side=Math.sin(slot.phi)<0?-1: 1, minZ=Math.min(...shapes.map(a=>a.cz-a.rz)), maxZ=Math.max(...shapes.map(a=>a.cz+a.rz)), z=mix(minZ, maxZ, (clamp(slot.t, -.985, .985)+1)/2), best=null;
  if(front){
    let a=shapes.reduce((a, b)=>a.cz+a.rz>b.cz+b.rz?a: b);
    z=a.cz+a.rz*.975;
    best={
      x: a.cx, y: a.cy, z, n: [0, 0, 1]
    };
  }
  else if(rear){
    let a=shapes.reduce((a, b)=>a.cz-a.rz<b.cz-b.rz?a: b);
    z=a.cz-a.rz*.975;
    best={
      x: a.cx, y: a.cy, z, n: [0, 0, -1]
    };
  }
  else {
    for(let a of shapes){
      let u=(z-a.cz)/a.rz;
      if(Math.abs(u)>=1)continue;
      let q=(u+1)*.5, r=a.kind<0?Math.sqrt(1-u*u): a.kind===2?Math.pow(Math.sin(PI*q), .43)*(.82+.12*q): Math.pow(Math.sin(PI*q), .68)*(.37+.91*q)*(a.kind===1?.94+.18*Math.sin(PI*q): 1);
      let x=a.cx+side*a.rx*r;
      if(!best||side*x>side*best.x)best={
        x, y: a.cy+(a.slope||0)*(z-a.cz), z, n: [side, 0, 0]
      };
    }
    if(!best){
      let a=shapes.slice().sort((a, b)=>Math.abs(a.cz-z)-Math.abs(b.cz-z))[0];
      best={
        x: a.cx+side*a.rx*.75, y: a.cy, z: a.cz, n: [side, 0, 0]
      };
    }
  }
  let bob=.65*(s-S)+Math.sin(clock*2+m.id)*.065*(s-S);
  return {
    x: best.x*s, y: best.y*s+bob, z: best.z*s, t: slot.t, phi: slot.phi, clock, spikeNormal: best.n
  };
}
// ============================================================================
// BOCA E MORDIDA — mesma malha para o pigmento dos dentes e a colisão ofensiva.
// Coordenadas locais em unidades do tamanho da criatura; +Z é a frente.
// ============================================================================
function mouthMeshSpec(m, t=sim){
  const g=m.g, sp=m.species, w=.67*g.width, l=.94*g.length;
  const f=inflateAmount(m);
  // [centro Y, centro Z, largura, altura, comprimento, tipo de malha]
  switch(sp){
    case 3: return [0,0,w*.70,.42*g.body,l*1.42,'organic'];
    case 5: {const p=jellySwimPulse(m,t); return [-.10,0,w*1.45*p,.62/p,w*1.45*p,'bell'];}
    case 7: return [0,l*.90,w*.725,.36,.39,'ball'];
    case 10: return [0,0,w*.70,.42*g.body,l*1.42,'shark'];
    case 11: return [-.02,0,.67,.19,.90,'puffer'];
    case 12: return [0,0,w*(1+.55*f),.57*g.body*(m.guard>0?1.5:1),l*.94*(1+.45*f),'puffer'];
    case 15: {const jc=Math.sin(t*2.8+m.id); return [0,-l*.25,w*.72*(1+.06*jc),.44,l*1.25,'organic'];}
    case 16: return [.40,.51,.095,.095,.29,'organic'];
    case 17: return [-.12,.53,.32,.22,.29,'ball'];
    case 18: return [.11,0,.47,.46,.54,'ball'];
    case 19: return [-.08,.88,.39,.12,.19,'ball'];
    case 20: return [.01,.93,.93,.22,.35,'ball'];
    case 23: return [0,.70,.19,.27,.24,'small'];
    case 24: return [0,.875,.57*.6675,.32*.6675,.25,'ball'];
    case 25: return [.11,0,.55,.46,.54,'ball'];
    case 26: return [-.015,.50,.43,.38,.55,'puffer'];
    case 27: return [.005,.85,.56,.43,.79,'puffer'];
    case 28: return [-.19,.89+(m.jawAnim>0?Math.sin(PI*clamp(m.jawAnim/.7,0,1))*.72:0),.26,.095,.34,'ball'];
    case 29: return [.12,-.35,.67,.60,1.08,'puffer'];
    default: return null;
  }
}
// A coordenada da boca no shader é angular em relação ao ponto de projeção.
// Intersectamos essa direção com a superfície normalizada da malha, não com a
// ponta do corpo inteiro. Três amostras cobrem o centro e os cantos da boca.
const mouthSurfaceCache=new Map();
function mouthSurfaceSamples(m,slot){
  const [span,center,,curve,,,,,,,origin]=mouthAnatomy[m.species]||mouthAnatomy[0];
  const spec=mouthMeshSpec(m);
  const kind=spec?.[5]||'ball', side=slot.t<.75;
  const angle=side?Math.sign(Math.sin(slot.phi)||1)*mix(.64,1.69,clamp((.75-slot.t)/1.33,0,1)):0;
  const width=span*(side?.79:1)*(1+.014*(clamp(m.g.teeth||1,1,8)-1));
  const key=[m.species,kind,angle,width].join(':');
  if(mouthSurfaceCache.has(key))return mouthSurfaceCache.get(key);
  const samples=[];
  for(const u of [-.65,0,.65]){
    const a=angle+width*u, y=center+curve*u*u;
    const inside=(x,z)=>{
      if(kind==='ball'||kind==='small'||kind==='bell')return x*x+y*y+z*z<=1;
      const q=(z+1)/2;
      if(q<=0||q>=1)return false;
      let r=kind==='puffer'?Math.pow(Math.sin(PI*q),.43)*(.82+.12*q):Math.pow(Math.sin(PI*q),.68)*(.37+.91*q)*(kind==='shark'?.94+.18*Math.sin(PI*q):1);
      return r>0&&(x/r)**2+(y/(r*(.87+.13*Math.sin(PI*q))))**2<=1;
    };
    let lo=0,hi=2.5;
    for(let i=0;i<24;i++){
      const mid=(lo+hi)/2;
      if(inside(Math.sin(a)*mid,origin+Math.cos(a)*mid))lo=mid;else hi=mid;
    }
    samples.push({x:Math.sin(a)*lo,y,z:origin+Math.cos(a)*lo});
  }
  mouthSurfaceCache.set(key,samples);
  return samples;
}
function bitePoints(m,slot=slotsFor(m.g,'teeth')[0]||defaultMouthMount(m),t=sim){
  const spec=mouthMeshSpec(m,m._ph??t), s=size(m);
  if(!spec){
    const p=anatomicalAttachment(m,'teeth',slot,t), world=localWorld(m,p.x,p.z);
    return [{...world,r:.30*s,mount:slot}];
  }
  const [cy,cz,rx,ry,rz]=spec;
  // O jogo tem combate no plano XZ. A altura é informativa (não bloqueia
  // mordidas de animais baixos, como raias). A pequena folga simula o bote.
  const deform=m._mouthDeform;
  const animated=!RIGID.has(m.species)&&![15,18,26,29].includes(m.species);
  const surge=animated?.20*Math.sin(PI*clamp((m.biteAnim||0)/.36,0,1)):0;
  return mouthSurfaceSamples(m,slot).map(p=>{
    let x=p.x*rx*s, z=(cz+p.z*rz)*s;
    if(deform){
      const zr=Math.max(0,.3-z/s), k=clamp(zr/2.6,0,1);
      x+=s*(Math.pow(k,1.4)*deform.amp*Math.sin(deform.phase-1.7*zr)+deform.bend*zr*zr/5.2+Math.pow(k,1.2)*deform.tail*Math.sin(deform.tailPhase-2.3*zr));
    }
    z+=surge*s;
    const world=localWorld(m,x,z);
    return {...world,r:.32*s,mount:slot,visualY:(.65+cy+p.y*ry)*s,dirX:Math.sin(m.angle),dirZ:Math.cos(m.angle)};
  });
}
function biteAim(m,target){
  const points=bitePoints(m), p=points[1]||points[0];
  const offset=Math.atan2(p.x-m.x,p.z-m.z)-m.angle;
  return Math.atan2(target.x-m.x,target.z-m.z)-offset;
}
function biteApproachRange(m,n){
  const d=dist(m,n)||.001, dx=(n.x-m.x)/d,dz=(n.z-m.z)/d;
  // Corpos macios podem se aproximar da boca, sem parar na elipse externa.
  const points=bitePoints(m), forward=Math.max(...points.map(p=>Math.hypot(p.x-m.x,p.z-m.z)+p.r));
  const physical=contactRange(m,n);
  return SOFT.has(m.species)||SOFT.has(n.species)?Math.max(.1,Math.min(physical,forward+radiusAlong(n,-dx,-dz)-.08*size(m))):physical;
}

function partHit(m, k, mount, s=size(m)){
  if(k==='teeth'){const points=bitePoints(m,mount);return points[1]||points[0];}
  let p=anatomicalAttachment(m,k,mount), n=p.spikeNormal||surfaceNormal(m,p);
  if(isOral(k))n=oralDirection(p, n);
  let ext=k==='spikes'?.54: k==='beak'?(p.nativeBeak?.22: .40)*(1+.035*Math.min(7, m.g.beak-1)): .32;
  let o=localWorld(m, p.x+n[0]*s*ext, p.z+n[2]*s*ext);
  return {
    x: o.x, z: o.z, ...(isOral(k)?{
    }
: {
      y: .65*s+p.y+n[1]*s*ext
    }
), r: (k==='teeth'?.68: k==='beak'?.23: .18)*s, mount, dirX: Math.cos(m.angle)*n[0]+Math.sin(m.angle)*n[2], dirZ: -Math.sin(m.angle)*n[0]+Math.cos(m.angle)*n[2]
  };
}
function bodyOverlap(p, m){
  let a=m.angle, dx=p.x-m.x, dz=p.z-m.z, x=Math.cos(a)*dx-Math.sin(a)*dz, z=Math.sin(a)*dx+Math.cos(a)*dz, [rx, rz]=bodyRadii(m);
  if(m.species===23)rz=(z>=0?.94:1.75)*size(m);
  if(m.species===20&&z>0)rz=Math.min(rz,1.28*size(m));
  // O rostro do duende não pode impedir o contato da mandíbula inferior.
  if(m.species===28&&z>0)rz=Math.min(rz,1.45*size(m));
  if(m.g.inflate&&m.guard>0){
    rx*=1.5;
    rz*=1.5;
  }
  return (x/(rx+p.r))**2+(z/(rz+p.r))**2+(p.y===undefined?0: ((p.y-.65*size(m))/(bodyRadiusY(m)+p.r))**2)<=1;
}
const EDITOR_PITCH=80*PI/180, EDITOR_ANGLE=3*PI/2, MIN_EDITOR_PITCH=-80*PI/180;
let previewDrag=null, previewPitch=EDITOR_PITCH;
let previewMount=null, previewAngle=EDITOR_ANGLE, previewPoints=[], mountGrid=null, spikeContacts=new Map(), mirror=false, grab=null, placed=false, eyes=[], watchNote=0, amb=null, ambOn=true;
function bleedChance(lv){
  return lv<3?0: Math.min(1, .20+(lv-3)*.16);
}
function sonarBase(lv){
  return 24+6*Math.max(0, lv-1);
}
function sonarRange(m){
  return sonarBase(m.g.glow)*Math.sqrt(Math.max(1, size(m)));
}
function sonarResponse(owner, ally){
  return Math.max(owner.signal||0, 12+2*(owner.g.glow||0), Math.min(85, 8+1.65*dist(owner, ally)/Math.max(.8, (speed(ally)+finSwimBonus(ally, 0, 1))*.95)));
}
function useSonar(m){
  if(!m.g.glow||m.sonarCD>0||m.stun>0||hardActive(m)||phasing(m)||m.energy<6)return false;
  let r=sonarRange(m), count=0;
  m.sonarCD=22;
  m.energy-=6;
  m.signal=24+3*m.g.glow;
  abilityFX.push({
    kind: 'sonar', x: m.x, z: m.z, r, t: 0, life: 2.2, id: m.id, fixed: false, called: new Set()
  }
);
  for(let n of mobs){
    if(n===m||n===player||n.hp<=0||n.decorative||n.species!==m.species||hostilePair(m, n)||solitaryShark(n.species)||dist(m, n)>r)continue;
    n.sonarCaller=m;
    n.sonarUntil=sim+sonarResponse(m, n);
    n.ai=0;
    abilityFX[abilityFX.length-1].called.add(n.id);
    count++;
  }
  if(m===player)say('Sonar · '+count+(count===1?' aliado chamado': ' aliados chamados'));
  return true;
}
function followSonar(m, dt){
  if(solitaryShark(m.species)){
    m.sonarCaller=null;
    return false;
  }
  let c=m.sonarCaller;
  if(!c||c.hp<=0||m.sonarUntil<=sim){
    m.sonarCaller=null;
    return false;
  }
  let d=dist(m, c);
  if(m.alert>0&&m.aggressor?.hp>0&&dist(m, m.aggressor)<4&&size(m.aggressor)>size(m)*1.4)return false;
  let t=c.alert>0&&c.aggressor?.hp>0?c.aggressor: c.sonarPreyUntil>sim?c.sonarPrey: null;
  if(carn(m)&&t&&t.hp>0&&t.species!==m.species&&canHunt(m, t)&&dist(c, t)<9+size(c)&&d<10+size(c)&&size(t)<size(m)*1.55){
    let dx=t.x-m.x, dz=t.z-m.z;
    steer(m, dx, dz, dt, 1.12);
    if(prey(m)?.target===t)attack(m);
    return true;
  }
  let stop=radiusAlong(m, Math.sin(m.angle), Math.cos(m.angle))+size(c)*.9+.4;
  steer(m, d>stop?c.x-m.x: 0, d>stop?c.z-m.z: 0, dt, .95);
  return true;
}
function applyBleed(source, target, damage){
  if(damage<=0||target.hp<=0||Math.random()>=bleedChance(source.g.teeth))return false;
  let amount=Math.max(.25, damage*.12);
  target.bleedTime=4;
  target.bleedTick=target.bleedTick>0?Math.min(target.bleedTick, 1): 1;
  target.bleedDamage=Math.max(target.bleedDamage||0, amount);
  return true;
}
function updateBleed(n, dt){
  if(!(n.bleedTime>0))return;
  n.bleedTime=Math.max(0, n.bleedTime-dt);
  n.bleedTick-=dt;
  if(n.bleedTick<=1e-6){
    n.bleedTick+=1;
    let d=Math.min(n.hp, n.bleedDamage);
    n.hp-=d;
    burst(n.x, n.z, [.65, .025, .05], 5);
    if(n===player||dist(n, player)<12)damageText.push({
      x: n.x, z: n.z, n: Math.round(d), life: .85, bleed: true
    }
);
  }
  if(n.bleedTime<=0){
    n.bleedDamage=0;
    n.bleedTick=0;
  }
}

function finSwimBonus(m, dx, dz){
  return 0;
}


function nearest(a, q){
  let b=null, bd=1e9;
  for(let p of a||[]){
    let d=Math.hypot(p.x-q.x, p.z-q.z);
    if(d<bd){
      bd=d;
      b=p;
    }
  }
  return b;
}
function wantsTwin(){
  if(!mirror||!previewKey||!previewMount||!spatial.has(previewKey)||automaticOrgan(previewKey,player.g)||dna<2)return false;
  if(!mobility.includes(previewKey)&&uniqueOrgans.has(previewKey))return false;
  if(player.g[previewKey]>upgradeLimit(previewKey,player.species)-2||Math.abs(Math.sin(previewMount.phi))<.9)return false;
  const twin={t:previewMount.t,phi:(TAU-previewMount.phi)%TAU};
  if(previewKey==='spikes')return cellMountClear(twin,[...slotsFor(player.g,previewKey),previewMount]);
  if(isModularSwim(player.species,previewKey))return slotsFor(player.g,previewKey).length<=CELL_FLAGELLA_MAX-2&&cellMountClear(twin,[...slotsFor(player.g,previewKey),previewMount]);
  return availableAttachments(player.species,previewKey,player.g).some(q=>sameAttachment(q,twin));
}
function drawEyes(ctx, project, t){
  if(mode!=='play'||!player)return;
  while(eyes.length<9){
    let a=rand(0, TAU), r=rand(14, 27);
    eyes.push({
      x: player.x+Math.cos(a)*r, z: player.z+Math.sin(a)*r, b: t+rand(0, 6), life: rand(7, 12), sep: rand(.35, .75), y: rand(.4, 1.6), ph: rand(0, TAU)
    }
);
  }
  ctx.save();
  for(let i=eyes.length-1; i>=0; i--){
    let e=eyes[i], age=t-e.b;
    if(age<0)continue;
    let d=dist(e, player);
    if(age>e.life||d>34||Math.abs(e.x)>W||Math.abs(e.z)>W){
      eyes.splice(i, 1);
      continue;
    }
    if(d>9.5){
      e.x+=(player.x-e.x)/d*.0035;
      e.z+=(player.z-e.z)/d*.0035;
    }
    else{
      e.life=Math.min(e.life, age+.5);
      if(!e.spooked){
        e.spooked=1;
        if(sim>watchNote){
          say('Algo recuou para a escuridão.');
          watchNote=sim+45;
        }
      }
    }
    let al=Math.max(0, Math.min(1, age/1.5, (e.life-age)/.9))*(Math.sin(t*1.3+e.ph)>-.88?1: 0)*clamp((d-3)/5, 0, 1);
    if(al<=0)continue;
    ctx.globalAlpha=al*.9;
    ctx.shadowBlur=14;
    ctx.shadowColor=e.ph>3.6?'#ff6a5a': '#9dffcf';
    ctx.fillStyle=e.ph>3.6?'#ffb2a6': '#dcfff0';
    for(let sd of [-.5, .5]){
      let [x, y]=project(e.x+sd*e.sep, e.y, e.z);
      ctx.beginPath();
      ctx.ellipse(x, y, 2.6, 1.9, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
// Independent ambience buses: preserve the original in-game mix and crossfade into a quiet abyss in menus.
function syncAmbience(){
  if(!amb)return;
  let playing=!paused&&(mode==='play'||mode==='court'||mode==='deathScene'), state=ambOn?(playing?'game': 'menu'): 'muted';
  if(amb.state===state)return;
  amb.state=state;
  let now=amb.ctx.currentTime;
  for(let [bus, target] of [[amb.gameBus, state==='game'?1: 0], [amb.menuBus, state==='menu'?1: 0]]){
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(target, now, .55);
  }
}

