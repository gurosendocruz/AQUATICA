// ── 02 · Ondulações da água e pós-processamento ─────────────────────────────────────────
function screenWake(f,vp,w,h,hx=f?.x,hz=f?.z,back=(f?.r||0)*.5){
  if(!f||!vp||!(f.r>0)||!(f.life>0))return null;
  const angle=Number.isFinite(f.angle)?f.angle:0, dx=Math.sin(angle), dz=Math.cos(angle);
  const aspect=w/h, x=hx-dx*back, z=hz-dz*back;
  const uv=(x,z)=>[(vp[0]*x+vp[8]*z+vp[12]+1)*.5,(vp[1]*x+vp[9]*z+vp[13]+1)*.5];
  const a=uv(x,z), b=uv(x+dx,z+dz), c=uv(x+f.r,z);
  const vx=(b[0]-a[0])*aspect, vy=b[1]-a[1], len=Math.hypot(vx,vy)||1;
  const r=clamp(Math.hypot((c[0]-a[0])*aspect,c[1]-a[1])*1.5,.065,.30);
  if(a[0]<-r/aspect||a[0]>1+r/aspect||a[1]<-r||a[1]>1+r)return null;
  return {center:[a[0],a[1],r,clamp(f.t/f.life,0,1)],direction:[vx/len,vy/len]};
}
function wakeHead(f){
  const owner=f.id===player.id?player:mobs.find(n=>n.id===f.id);
  if(owner&&owner.hp>0&&f.t<f.life*.6){
    f.hx=owner.x;f.hz=owner.z;
    if(Number.isFinite(owner.angle))f.angle=owner.angle;
    f.back=.94*size(owner)*(owner.g?.length||1);
  }
  return [Number.isFinite(f.hx)?f.hx:f.x,Number.isFinite(f.hz)?f.hz:f.z,Number.isFinite(f.back)?f.back:f.r*.5];
}
// 1.2.3: cada arco fica ancorado no ponto da água onde foi emitido; abre devagar e some em ~2,8 s.
const RIPPLE_ZERO4=new Float32Array(24), RIPPLE_ZERO2=new Float32Array(12);
const waterRipples=[];
function updateWaterRipples(dt){
  for(const r of waterRipples)r.t+=dt;
  for(let i=waterRipples.length-1;i>=0;i--)if(waterRipples[i].t>=waterRipples[i].life)waterRipples.splice(i,1);
  if(mode!=='play')return;
  for(const f of abilityFX){
    if(f.kind!=='dash'||!(f.t<f.life*.6))continue;
    const owner=f.id===player.id?player:mobs.find(n=>n.id===f.id);
    if(!owner||!(owner.hp>0))continue;
    if(owner!==player&&Math.hypot(owner.x-player.x,owner.z-player.z)>45)continue;
    const [hx,hz,back]=wakeHead(f);
    if(!Number.isFinite(f.angle)||!Number.isFinite(hx)||!Number.isFinite(hz))continue;
    f.emit=(f.emit??.09)+dt;
    if(f.emit<.09)continue;
    f.emit=0;
    waterRipples.push({x:hx-Math.sin(f.angle)*back,z:hz-Math.cos(f.angle)*back,angle:f.angle,r:f.r,t:0,life:2.8});
  }
  if(waterRipples.length>36)waterRipples.splice(0,waterRipples.length-36);
}
function packRipples(list,vp,w,h){
  if(!list||!list.length)return null;
  const c=new Float32Array(24), d=new Float32Array(12);
  let n=0;
  for(let i=list.length-1;i>=0&&n<6;i--){
    const p=screenWake(list[i],vp,w,h,list[i].x,list[i].z,0);
    if(!p)continue;
    c.set(p.center,n*4);
    d.set(p.direction,n*2);
    n++;
  }
  return n?{c,d}:null;
}
function activeWaterWake(vp,w,h){
  if(mode!=='play'||player.blind>0)return null;
  return packRipples(waterRipples,vp,w,h);
}
// Sonar do martelo vira uma onda que atravessa o mar real (shader), ancorada onde foi emitida.
const SONAR_ZERO4=new Float32Array(32), SONAR_ZERO2=new Float32Array(16);
function activeSonarWave(vp,w,h){
  if(mode!=='play'||player.blind>0)return null;
  return packSonarWaves(abilityFX,vp,w,h);
}
function packSonarWaves(effects,vp,w,h){
  if(!effects?.length)return null;
  const c=new Float32Array(32), b=new Float32Array(16), aspect=w/h;
  const uv=(x,z)=>[(vp[0]*x+vp[8]*z+vp[12]+1)*.5,(vp[1]*x+vp[9]*z+vp[13]+1)*.5];
  let n=0;
  for(let i=effects.length-1;i>=0&&n<8;i--){
    const f=effects[i];
    if((f.kind!=='hammerSonar'&&f.kind!=='krakenCry')||!(f.r>0)||!(f.life>0))continue;
    const a=uv(f.x,f.z), px=uv(f.x+f.r,f.z), pz=uv(f.x,f.z+f.r);
    const rx=Math.hypot((px[0]-a[0])*aspect,px[1]-a[1]), ry=Math.hypot((pz[0]-a[0])*aspect,pz[1]-a[1]);
    if(!(rx>0)||!(ry>0))continue;
    const R=Math.min(rx,1.4);
    if(a[0]<-R/aspect||a[0]>1+R/aspect||a[1]<-R/Math.max(.2,rx/ry)||a[1]>1+R/Math.max(.2,rx/ry))continue;
    c.set([a[0],a[1],R,clamp(f.t/f.life,0,1)],n*4);
    b.set([clamp(rx/ry,.4,2.5),f.kind==='krakenCry'?.6:1],n*2);
    n++;
  }
  return n?{c,b}:null;
}
// Faro de Sangue: trilhas contínuas, ancoradas nas feridas, no shader da água.
const SCENT_MAX=4, SCENT_ZERO=new Float32Array(SCENT_MAX*4), SCENT_TIP_ZERO=new Float32Array(SCENT_MAX*2);
// Ponto olfativo junto ao focinho, com a mesma escala e orientação da malha.
function scentNose(m,t=sim){
  const ss=size(m), sp=m.species;
  if(![10,20,27,28].includes(sp))return {x:m.x,z:m.z,y:0,front:false};
  const length=sp===10?1.3348*(m.g.length||1):sp===20?1.28:sp===27?1.64:1.82;
  const pos=localWorld(m,0,(length+.055)*ss);
  return {...pos,y:(m.depth||0)+ss*(.65+.065*Math.sin((m._ph??t)*2+m.id)+(sp===28?.14:0)),front:true};
}
// Âncoras no mundo, não na câmera. Cada trecho percorrido se dissipa sem encolher o desenho.
const scentPaths=new Map();
let scentObserver=null;
function clearScentPaths(){scentPaths.clear();scentObserver=null;}
function scentProgress(anchor,source,observer){
  const dx=source.x-anchor.x,dz=source.z-anchor.z,len=Math.hypot(dx,dz);
  if(len<.001)return {len,along:0,side:0,cutoff:0};
  const ox=observer.x-anchor.x,oz=observer.z-anchor.z;
  const along=(ox*dx+oz*dz)/len,side=Math.abs(ox*dz-oz*dx)/len;
  return {len,along,side,cutoff:clamp(1-along/len,0,1)};
}
function trackScentPath(trail,t=sim){
  const {source,observer}=trail, nose=scentNose(observer,t);
  const radius=clamp(size(source)*.28+size(observer)*.12,.36,2.1);
  let path=scentPaths.get(source);
  if(!path){path={x:nose.x,z:nose.z,y:nose.y,passed:0};scentPaths.set(source,path);}
  let p=scentProgress(path,source,nose);
  // Se o caçador contornar a presa, mudar de direção ou voltar muito, abre uma nova trilha.
  // No avanço normal, a âncora nunca se move e o trecho já percorrido não reaparece.
  const margin=Math.max(2.2,radius*3.5);
  if(p.side>margin||p.along<path.passed-margin||p.along>p.len+margin||p.len<.001){
    path.x=nose.x;path.z=nose.z;path.y=nose.y;path.passed=0;
    p=scentProgress(path,source,nose);
  }
  path.passed=Math.max(path.passed,Math.max(0,p.along));
  return {...trail,anchor:path,nose,tipActive:p.along>=path.passed-.001,cutoff:p.len>.001?clamp(1-path.passed/p.len,0,1):0};
}
function scentSources(observer){
  if(!observer?.g?.bloodGene||!(observer.bloodFaroTime>0)||observer.hp<=0)return [];
  const range=bloodRange(observer), sources=[];
  for(const n of mobs){
    if(n===observer||n.species===observer.species||n.hp<=0||n.decorative||phasing(n)||!sharkBlood(n))continue;
    const d=dist(observer,n);
    if(d<=range&&d>.05)sources.push({source:n,observer,d,strength:Math.min(1,Math.max(n.bloodScent||0,n.bleedTime||0)/.6)*Math.min(1,observer.bloodFaroTime/.4)});
  }
  return sources.sort((a,b)=>a.d-b.d||a.source.id-b.source.id).slice(0,SCENT_MAX);
}
function packScentTrails(trails,vp,w,h,t=sim){
  if(!trails?.length)return null;
  const c=new Float32Array(SCENT_MAX*4), style=new Float32Array(SCENT_MAX*4), tip=new Float32Array(SCENT_MAX*2), aspect=w/h;
  const uv=(x,z,y=0)=>[(vp[0]*x+vp[4]*y+vp[8]*z+vp[12]+1)*.5,(vp[1]*x+vp[5]*y+vp[9]*z+vp[13]+1)*.5];
  let i=0;
  for(const trail of trails){
    if(i>=SCENT_MAX)break;
    const n=trail.source,m=trail.observer;
    const nose=trail.nose||scentNose(m,t);
    // Na prévia, a âncora inicial também parte do focinho, não do centro.
    const anchor=trail.anchor?(nose.front&&trail.anchor.y===undefined?scentNose({...m,x:trail.anchor.x,z:trail.anchor.z},t):trail.anchor):nose;
    let cutoff=trail.cutoff??scentProgress(anchor,n,nose).cutoff;
    if(cutoff<=0)continue;
    const a=uv(n.x,n.z), b=uv(anchor.x,anchor.z,anchor.y||0);
    const r=clamp(size(n)*.28+size(m)*.12,.36,2.1), e=uv(n.x+r,n.z);
    const width=clamp(Math.hypot((e[0]-a[0])*aspect,e[1]-a[1]),.006,.075);
    const dx=(b[0]-a[0])*aspect,dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(len<.002)continue;
    if(nose.front&&trail.tipActive!==false){
      const p=uv(nose.x,nose.z,nose.y), px=(p[0]-a[0])*aspect,py=p[1]-a[1];
      cutoff=clamp((px*dx+py*dy)/(len*len),0,1);
      if(cutoff<=0)continue;
      // Correção só no último trecho: segue o focinho sem deslocar toda a trilha.
      tip.set([clamp((-px*dy+py*dx)/len,-width*2.5,width*2.5),1],i*2);
    }
    c.set([...a,...b],i*4);
    style.set([width,clamp(trail.strength??1,0,1),((n.id||0)%29)*.39,cutoff],i*4);
    i++;
  }
  return i?{c,style,tip}:null;
}
function activeScentTrails(vp,w,h,t=sim){
  if(mode!=='play'||!player||player.hp<=0||!(player.bloodFaroTime>0)){
    clearScentPaths();return null;
  }
  if(scentObserver!==player){clearScentPaths();scentObserver=player;}
  const sources=scentSources(player);
  const live=new Set(sources.map(t=>t.source));
  for(const source of scentPaths.keys())if(!live.has(source))scentPaths.delete(source);
  const trails=sources.map(trail=>trackScentPath(trail,t));
  return player.blind>0?null:packScentTrails(trails,vp,w,h,t);
}
function finishScene(w, h, t, wake=null, sonar=null, smoke=null){
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.disable(gl.DEPTH_TEST);
  gl.useProgram(post);
  gl.disableVertexAttribArray(pos);
  gl.disableVertexAttribArray(normal);
  let p=postPos;
  gl.enableVertexAttribArray(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(postLoc.scene, 0);
  gl.uniform2f(postLoc.pixel, 1/w, 1/h);
  gl.uniform1f(postLoc.time, t);
  gl.uniform1f(postLoc.dive, diveEnvelope());
  gl.uniform1f(postLoc.mobile,controlMode==='mobile'?1:0);
  gl.uniform4fv(postLoc.rip,wake?.c||RIPPLE_ZERO4);
  gl.uniform2fv(postLoc.ripDir,wake?.d||RIPPLE_ZERO2);
  gl.uniform4fv(postLoc.sn,sonar?.c||SONAR_ZERO4);
  gl.uniform2fv(postLoc.snB,sonar?.b||SONAR_ZERO2);
  gl.uniform4fv(postLoc.sm,smoke?.c||SCENT_ZERO);
  gl.uniform4fv(postLoc.smStyle,smoke?.style||SCENT_ZERO);
  gl.uniform2fv(postLoc.smTip,smoke?.tip||SCENT_TIP_ZERO);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.disableVertexAttribArray(p);
}
function ortho(w, h){
  let n=.1, f=380;
  return new Float32Array([1/w, 0, 0, 0, 0, 1/h, 0, 0, 0, 0, -2/(f-n), 0, 0, 0, -(f+n)/(f-n), 1]);
}
let bound=null;
function draw(m, x, y, z, sx, sy, sz, color, ang=0, mode=0, tilt=0, custom=null){
  if(mobileWorldRender&&Math.max(Math.abs(sx),Math.abs(sy),Math.abs(sz))*mobilePixelsPerUnit<45)m=mobileLowMeshes.get(m)||m;
  if(bound!==m){
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    bound=m;
  }
  let M=custom||model(x, y, z, sx, sy, sz, ang, tilt);
  if(retractDraw){
    let r=retractDraw, k=r.scale[0], j=r.scale[1], l=r.scale[2], ca=Math.cos(r.a), sa=Math.sin(r.a);
    M=new Float32Array(M);
    for(let i=0; i<4; i++){
      let at=i*4, X=M[at]-(i===3?r.x: 0), Y=M[at+1]-(i===3?r.y: 0), Z=M[at+2]-(i===3?r.z: 0), lx=(ca*X-sa*Z)*k, lz=(sa*X+ca*Z)*l;
      M[at]=ca*lx+sa*lz+(i===3?r.x: 0);
      M[at+1]=Y*j+(i===3?r.y: 0);
      M[at+2]=-sa*lx+ca*lz+(i===3?r.z: 0);
    }
    sx*=k;
    sy*=j;
    sz*=l;
  }
  gl.uniformMatrix4fv(loc.uModel, false, M);
  gl.uniform3f(loc.uScale, sx, sy, sz);
  gl.uniform3fv(loc.uColor, color);
  gl.uniform1f(loc.uMode, mode);
  gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
}
const palettes=[[.24, .59, .48], [.50, .53, .45], [.48, .39, .25], [.33, .53, .56], [.44, .36, .24], [.58, .65, .67], [.42, .48, .32], [.51, .29, .20], [.29, .43, .37], [.49, .35, .40], [.31, .40, .46], [.39, .42, .42], [.64, .54, .26], [.26, .43, .52], [.22, .48, .58], [.49, .34, .43], [.66, .48, .28], [.58, .40, .28], [.38, .20, .32], [.20, .28, .36], [.30, .43, .46], [.51, .47, .32], [.70, .35, .20], [.39, .52, .57], [.42, .37, .29], [.58, .32, .48]];
palettes.push([.42, .19, .25], [.22, .33, .38], [.44, .32, .35], [.20, .14, .26]);
// ===== Species, profiles & progression data =====
const speciesNames=['Célula Ancestral', 'Protozoário', 'Peixe caçador', 'Peixe de recife', 'Trilobita', 'Água-viva', 'Verme marinho', 'Crustáceo', 'Enguia', 'Ouriço', 'Tubarão primitivo', 'Raia', 'Baiacu', 'Raia elétrica', 'Peixe veloz', 'Lula', 'Cavalo-marinho', 'Náutilo', 'Polvo abissal', 'Peixe-pescador', 'Tubarão-martelo', 'Linguado', 'Peixe-leão', 'Peixe-fita', 'Isópode gigante', 'Anêmona errante', 'Lula gigante', 'Megalodon', 'Tubarão-duende', 'Kraken', 'Salpa translúcida', 'Peixe-coelho', 'Borboleta-do-mar', 'Peixe-papagaio', 'Peixe-cirurgião', 'Medusa filtradora', 'Ctenóforo', 'Larva de estrela-do-mar'];
// Keep historical model IDs stable; only activeSpecies is exposed or spawned.
const activeSpecies=[0, 3, 4, 5, 6, 7, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37];
const normalSpecies=()=>activeSpecies.filter(i=>i<26||i>=30);
const easyPrey=new Set([30, 32, 35, 36, 37]);
palettes.push([.35, .67, .64], [.62, .66, .31], [.55, .70, .78], [.25, .66, .56], [.24, .44, .73], [.56, .67, .78], [.53, .39, .72], [.78, .53, .37]);
// ===== Upgrade & mutation definitions =====
const upgrades=[['spikes', '✳', 'Espinho', 'Espinho ósseo alongado. Instale livremente no contorno horizontal de 360° do corpo (incluindo frente e traseira); causa dano ao contato da ponta.'], ['glow', '✧', 'Bioluminescência', 'Lanterna orgânica sobre a cabeça. Desbloqueia sonar; a mesma luz fica mais forte e o alcance cresce por nível.'], ['fins', '≋', 'Nadadeira', 'Duas nadadeiras laterais; níveis 3–8 melhoram somente a velocidade-base.'], ['caudal', '⋈', 'Propulsão de peixe', 'Duas barbatanas posicionáveis; níveis 3–8 aumentam a velocidade-base sem novas peças. A cauda é natural.'], ['tentacle', '≈', 'Tentáculo', 'Apêndice flexível que ondula na água. Cada tentáculo aumenta a velocidade-base.'], ['flagellum', '∿', 'Flagelo', 'Filamento longo e fino que chicoteia a água. Cada flagelo aumenta a velocidade.'], ['paddle', '◒', 'Remo', 'Apêndice curto e largo que rema durante o nado. Cada peça aumenta a velocidade-base.'], ['teeth', '✦', 'Dentes', 'Boca integrada à pele com dentes visíveis. Aumenta dano e perfura carapaças; nível 3 libera sangramento. Instale uma vez na frente ou lateral; depois evolua o mesmo órgão.'], ['beak', '◆', 'Bico', 'Bico córneo na frente ou nas laterais: dano por contato e quebra plâncton resistente. Evolui sem duplicar.']];
const mutationDefs=[['hardShell', 'Carapaça dura'], ['shockGene', 'Choque elétrico'], ['growth', 'Crescimento'], ['repelGene', 'Repulsão'], ['venomGene', 'Espinhos venenosos'], ['bloodGene', 'Faro de Sangue']];
const rarityNames=['Comum', 'Incomum', 'Rara', 'Muito rara', 'Colossal'];
const rarityWeights=[5.5, 2.75, 1.15, .35, 0];
const behaviorNames={
  filter: 'Filtrador', school: 'Social / cardume', hunt: 'Caçador', defend: 'Defensivo', graze: 'Pastador', scavenge: 'Carniçeiro', ambush: 'Emboscada', territory: 'Territorial'
};
const speciesProfiles=[[82, 4.65, 1.0, 0, 0, "filter", "Sucção alimentar / impulso", "filter", "Atrai plâncton e escapa com um impulso forte."], [48, 3.25, 0.74, 0, 0, "school", "Sucção de microalimento", "filter", "Frágil; procura alimento em grupos."], [122, 4.95, 1.95, 0.76, 1, "hunt", "Investida predatória", "dash", "Persegue presas menores e acelera perto delas."], [100, 5.05, 1.32, 0.58, 0, "school", "Dentes naturais / nado rápido", "dash", "Caça animais pequenos; acompanha a própria espécie."], [145, 3.0, 1.38, 0, 1, "defend", "Carapaça dura / remada", "armor", "Fecha a carapaça ao sofrer dano e resiste a golpes."], [88, 3.8, 1.36, 0.26, 1, "defend", "Choque / intangibilidade", "electric", "Foge de ameaças com descarga e intangibilidade."], [64, 2.85, 1.12, 0, 0, "graze", "Camuflagem", "hide", "Esconde-se dos predadores e busca plâncton."], [136, 3.4, 1.58, 0.46, 1, "scavenge", "Pinças", "claw", "Prefere carcaças; usa pinças contra presas próximas."], [115, 5.4, 2.18, 0.73, 2, "ambush", "Arrancada sinuosa", "dash", "Aproxima-se devagar e investe a curta distância."], [106, 1.95, 1.3, 0, 1, "defend", "Espinhos defensivos", "inflate", "Lento; mantém espinhos de proteção e os ergue sob ameaça."], [230, 6.0, 3.8, 0.9, 2, "hunt", "Investida de caça", "dash", "Caçador persistente que enfrenta presas grandes."], [128, 4.75, 2.1, 0.4, 1, "school", "Pulso de sonar", "sonar", "Chama raias próximas e caça quando tem fome."], [112, 3.15, 1.42, 0.36, 1, "defend", "Inflação defensiva / impulso", "inflate", "Infla, ativa Corpo Leve e repele criaturas atingidas; possui impulso separado."], [172, 3.9, 2.65, 0.53, 2, "ambush", "Descarga elétrica", "electric", "Ataca de perto com eletricidade."], [72, 6.2, 1.43, 0, 1, "school", "Superpropulsão", "dash", "Herbívoro veloz que procura companhia para fugir."], [92, 5.25, 1.95, 0.43, 1, "ambush", "Tinta cegante", "ink", "Libera tinta ao ser atacada e pode cegar criaturas por 4 s."], [52, 2.55, 0.83, 0.18, 0, "hunt", "Arrancada curta", "dash", "Caça micro-organismos; é frágil e evita confrontos grandes."], [118, 2.65, 1.25, 0.18, 2, "scavenge", "Contração defensiva", "armor", "Busca carcaças e contrai o corpo sob ameaça."], [186, 4.2, 2.35, 0.73, 2, "ambush", "Agarrão de tentáculo", "claw", "Prende a presa e reduz seu nado por 2,8 s."], [158, 3.35, 2.35, 0.8, 3, "ambush", "Emboscada luminosa", "dash", "Atrai atenção com brilho natural e investe de perto."], [260, 5.65, 3.6, 0.94, 3, "hunt", "Imunidade elétrica", "dash", "Caça exclusivamente carnívoros e ignora eletricidade."], [84, 3.8, 1.2, 0.3, 0, "ambush", "Camuflagem", "hide", "Procura presas menores e se esconde ao ser ameaçado."], [142, 3.6, 1.53, 0.62, 2, "defend", "Espinhos defensivos", "inflate", "Possui espinhos naturais e reage quando encurralado."], [108, 5.15, 2.38, 0.49, 2, "hunt", "Ondulação veloz", "dash", "Persegue criaturas menores com nado alongado."], [125, 2.15, 1.75, 0.28, 2, "scavenge", "Carapaça dura", "armor", "Carniçeiro blindado que prefere evitar confrontos."], [98, 1.65, 1.2, 0.35, 2, "territory", "Tentáculos urticantes", "electric", "Move-se pouco e defende sua região contra intrusos."], [380, 6.4, 8.2, 0.95, 4, "ambush", "Abraço devastador", "claw", "Predador colossal que captura presas distantes e as tritura com seus tentáculos."], [780, 7.4, 16.0, 1.0, 4, "hunt", "Investida colossal", "dash", "Predador dominante, veloz para o seu tamanho."], [600, 5.8, 11.5, 0.95, 4, "ambush", "Emboscada abissal", "dash", "Caçador de aproximação lenta e ataque repentino."], [1050, 4.4, 23, 0.98, 4, "territory", "Tentáculos colossais", "claw", "Grito grave que puxa presas; os tentáculos as levam à boca."], [38, 2.0, 0.57, 0, 0, "filter", "Filtração", "filter", "Presa fácil; reúne alimento próximo."], [86, 4.1, 1.05, 0, 0, "school", "Arrancada de fuga", "dash", "Herbívoro social que se dispersa sob ameaça."], [38, 3.6, 0.64, 0, 0, "filter", "Remada de fuga", "dash", "Pequena e frágil; nada com apêndices em forma de asas."], [108, 3.7, 1.26, 0, 1, "graze", "Bico mineralizador", "dash", "Possui bico natural para comer plâncton resistente."], [76, 4.8, 0.93, 0, 0, "school", "Nado rápido", "dash", "Busca alimento em cardume e foge com rapidez."], [38, 1.8, 0.73, 0, 0, "filter", "Filtração pulsante", "filter", "Medusa pequena e passiva, libera toxinas enquanto foge."], [38, 2.4, 0.62, 0, 1, "filter", "Bioluminescência / filtração", "filter", "Brilha naturalmente e atrai microalimento."], [26, 1.6, 0.48, 0, 0, "filter", "Filtração", "filter", "A menor e mais frágil das presas comuns."]].map(([hp, swim, body, aggression, rarity, tactic, skill, kind, description])=>({
  hp, swim, body, aggression, rarity, tactic, skill, kind, description
}
));
const skillUpdates={
  6: ['Camuflagem', 'Invisível por 4 s sob ameaça; o martelo consegue detectá-lo.'], 7: ['Pinças de contenção', 'Prende a presa por 3 s e aperta a pinça a cada segundo (9 de dano-base por aperto). Onívoro: prioriza carcaças e microalimento disponível.'], 10: ['Frenesi sanguinário', 'Visão de curto alcance. Rastreia sangue a médias distâncias (até 40 unidades), mesmo em presas imóveis ou camufladas; aceleração moderada na perseguição.'], 11: ['Ferrão venenoso', 'Golpe de cauda, mais forte contra ataques traseiros; choque e paralisia.'], 14: ['Superpropulsão extrema', 'Fuga extrema de 2,5 s seguida de 3 s de lentidão; encolhe temporariamente para escapar de perigo.'], 15: ['Tinta e propulsão', 'Cega inimigos por 4 s e foge com uma arrancada.'], 16: ['Bicada relâmpago', 'Investida curta com o focinho, bicada e retirada rápida.'], 17: ['Retração', 'Recolhe-se na concha até o perigo passar.'], 18: ['Constrição', 'Acompanha a presa, envolvendo-a com tentáculos e causando dano. Dash: 50% de fuga; defesa ou choque: 100%.'], 19: ['Isca mortal', 'Luz atrai pequenas criaturas. Uma pulsação ativa também atrai o jogador por 2 s; recarga de 30 s contra jogadores.'], 20: ['Sonar do caçador cego', 'Cego: detecta movimento, arrancadas, sangue e o início da camuflagem. Fique imóvel e sem sangrar para passar despercebido. Prefere carnívoros; imune à eletricidade e resistente a empurrões.'], 23: ['Linguada predatória', 'Projeta a língua à frente: 16 de dano-base e 25% de lentidão por 2 s. Recarga de 6 s. Mantém a mordida normal.'], 24: ['Fortaleza móvel', 'Gira na carapaça fechada, causa dano e empurra inimigos. Prioriza carcaças.'], 25: ['Campo urticante', 'Tentáculos individuais causam dano e paralisia por contato.'], 26: ['Abraço das profundezas', 'Tentáculos de longo alcance puxam a presa com força e causam dano devastador até soltá-la.'], 27: ['Investida devastadora', 'Rastreia sangue, prepara e executa investida com dano de colisão.'], 28: ['Mandíbula extensível', 'Ataque de alcance ampliado apaga temporariamente a bioluminescência.'], 29: ['Domínio abissal', 'Grito grave que ecoa na água e puxa criaturas; 8 tentáculos prendem uma presa cada e a levam à boca. Pequenas são engolidas; as maiores recebem dano até morrer. Cause dano para se soltar.'], 31: ['Reprodução acelerada', 'Cardume unido; 3–4 filhotes por reprodução e fuga em direções distintas.'], 32: ['Esquiva lateral', 'Evita mordidas com uma esquiva rápida.'], 33: ['Bico triturador', 'Quebra plâncton resistente e se defende com o bico.'], 35: ['Filtração contínua', 'Atrai pequenos alimentos continuamente; deixa um rastro de pequenas esferas venenosas ao fugir e libera toxinas ao ser atacada.'], 36: ['Clarão de repulsão', 'Clarão força inimigos a recuar por alguns segundos.'], 37: ['Contato defensivo', 'Presa fácil; causa dano baixo ao contato.']
};
for(let [id, [skill, description]] of Object.entries(skillUpdates))Object.assign(speciesProfiles[id], {
  skill, description
}
);
for(let sp of [10, 20, 27, 28])speciesProfiles[sp].description+=' Solitário; reprodução rara e alianças temporárias somente contra ameaças maiores.';
// ===== Balanceamento das espécies · valores reais de gameplay =====
// Nado: velocidade normal com a anatomia natural, sem impulso, genes ou habilidades.
// Resistência: redução de dano direto; não substitui carapaça, imunidades ou habilidades.
// Mordida: multiplicador separado da agressividade; agressividade controla decisões da IA.
// Metabolismo: fator de consumo energético. Porte, raridade e habilidades ficam preservados.
const speciesBalance = {
  0: {hp: 76, swim: 4.10, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.94, turn: 205, mobilityEfficiency: 1.0, role: "Coletor ágil"},
  3: {hp: 100, swim: 3.95, aggression: 0.63, resistance: 0, biteFactor: 1.05, metabolism: 0.9, turn: 190, mobilityEfficiency: 1.0, role: "Caçador equilibrado"},
  4: {hp: 145, swim: 3.45, aggression: 0, resistance: 0.2, biteFactor: 1, metabolism: 0.9, turn: 138, mobilityEfficiency: 0.7, role: "Tanque defensivo"},
  5: {hp: 82, swim: 3.70, aggression: 0.35, resistance: 0, biteFactor: 0.72, metabolism: 0.9, turn: 170, mobilityEfficiency: 0.85, role: "Controle e evasão"},
  6: {hp: 64, swim: 3.55, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.86, turn: 175, mobilityEfficiency: 0.85, role: "Sobrevivente furtivo"},
  7: {hp: 150, swim: 3.55, aggression: 0.48, resistance: 0.12, biteFactor: 0.93, metabolism: 0.93, turn: 115, mobilityEfficiency: 0.75, role: "Onívoro resistente"},
  10: {hp: 230, swim: 5.05, aggression: 0.9, resistance: 0.06, biteFactor: 1.08, metabolism: 0.95, turn: 142, mobilityEfficiency: 0.82, role: "Predador solitário"},
  11: {hp: 138, swim: 4.25, aggression: 0.48, resistance: 0.04, biteFactor: 0.92, metabolism: 0.92, turn: 130, mobilityEfficiency: 0.95, role: "Contra-ataque venenoso"},
  12: {hp: 105, swim: 3.55, aggression: 0.32, resistance: 0.04, biteFactor: 0.76, metabolism: 0.9, turn: 180, mobilityEfficiency: 0.82, role: "Defesa por espinhos"},
  14: {hp: 66, swim: 5.65, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 1.04, turn: 235, mobilityEfficiency: 1.0, role: "Especialista em fuga"},
  15: {hp: 100, swim: 4.35, aggression: 0.54, resistance: 0, biteFactor: 0.94, metabolism: 0.92, turn: 185, mobilityEfficiency: 0.9, role: "Predador evasivo"},
  16: {hp: 54, swim: 3.90, aggression: 0.28, resistance: 0, biteFactor: 0.66, metabolism: 0.85, turn: 215, mobilityEfficiency: 0.8, role: "Batedor de investida"},
  17: {hp: 110, swim: 3.25, aggression: 0.2, resistance: 0.15, biteFactor: 0.75, metabolism: 0.84, turn: 100, mobilityEfficiency: 0.7, role: "Sobrevivente blindado"},
  18: {hp: 160, swim: 3.65, aggression: 0.7, resistance: 0, biteFactor: 0.91, metabolism: 0.9, turn: 178, mobilityEfficiency: 0.85, role: "Predador de constrição"},
  19: {hp: 148, swim: 3.60, aggression: 0.83, resistance: 0, biteFactor: 1.16, metabolism: 0.87, turn: 112, mobilityEfficiency: 0.8, role: "Predador de emboscada"},
  20: {hp: 260, swim: 5.00, aggression: 0.94, resistance: 0.07, biteFactor: 1.06, metabolism: 0.95, turn: 170, mobilityEfficiency: 0.82, role: "Caçador sensorial"},
  23: {hp: 112, swim: 4.40, aggression: 0.62, resistance: 0, biteFactor: 0.95, metabolism: 0.94, turn: 130, mobilityEfficiency: 0.9, role: "Predador de alcance médio"},
  24: {hp: 152, swim: 3.30, aggression: 0.27, resistance: 0.22, biteFactor: 0.78, metabolism: 0.85, turn: 100, mobilityEfficiency: 0.7, role: "Fortaleza onívora"},
  25: {hp: 104, swim: 2.95, aggression: 0.36, resistance: 0, biteFactor: 0.6, metabolism: 0.86, turn: 75, mobilityEfficiency: 0.7, role: "Defesa territorial"},
  26: {hp: 380, swim: 3.80, aggression: 0.95, resistance: 0.16, biteFactor: 1.0, metabolism: 0.9, turn: 85, mobilityEfficiency: 0.75, role: "Colossal de agarrão"},
  27: {hp: 780, swim: 4.85, aggression: 1.0, resistance: 0.1, biteFactor: 1.1, metabolism: 1.0, turn: 88, mobilityEfficiency: 0.72, role: "Predador supremo"},
  28: {hp: 600, swim: 4.45, aggression: 0.95, resistance: 0.04, biteFactor: 1.12, metabolism: 0.93, turn: 112, mobilityEfficiency: 0.75, role: "Emboscador colossal"},
  29: {hp: 1050, swim: 2.85, aggression: 0.98, resistance: 0.12, biteFactor: 1.0, metabolism: 0.88, turn: 52, mobilityEfficiency: 0.65, role: "Domínio abissal"},
  30: {hp: 38, swim: 3.25, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.84, turn: 90, mobilityEfficiency: 0.7, role: "Filtrador frágil"},
  31: {hp: 78, swim: 4.55, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.94, turn: 190, mobilityEfficiency: 1.0, role: "Cardume reprodutivo"},
  32: {hp: 40, swim: 4.45, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.9, turn: 225, mobilityEfficiency: 0.95, role: "Esquiva ágil"},
  33: {hp: 115, swim: 4.05, aggression: 0, resistance: 0.06, biteFactor: 1, metabolism: 0.94, turn: 155, mobilityEfficiency: 0.9, role: "Pastador robusto"},
  34: {hp: 72, swim: 4.60, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.97, turn: 210, mobilityEfficiency: 1.0, role: "Nadador ágil"},
  35: {hp: 46, swim: 3.20, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.85, turn: 100, mobilityEfficiency: 0.75, role: "Filtradora tóxica"},
  36: {hp: 44, swim: 3.55, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.88, turn: 140, mobilityEfficiency: 0.75, role: "Repulsão defensiva"},
  37: {hp: 30, swim: 3.05, aggression: 0, resistance: 0, biteFactor: 1, metabolism: 0.84, turn: 90, mobilityEfficiency: 0.7, role: "Microfauna defensiva"},
};
for (const [id, balance] of Object.entries(speciesBalance)) {
  Object.assign(speciesProfiles[id], balance);
}
// Raridade ecológica: a microfauna sustenta a cadeia alimentar; predadores de topo
// mantêm suas restrições de densidade. O bestiário usa a mesma tabela.
for(const [sp, rarity] of [[16,1],[17,1],[25,2],[36,1],[19,3],[20,3]])speciesProfiles[sp].rarity=rarity;
function profile(m){
  return speciesProfiles[typeof m==='number'?m: m.species];
}
// ============================================================================
// PERSONALIDADE INDIVIDUAL E ESTRESSE — configuração e comportamento
// ============================================================================
// Pesos em porcentagem: tranquilo, moderado, agressivo. Dieta e personalidade
// são independentes. Cada nascimento sorteia um perfil permanente.
const temperamentWeights = {
  0: [93, 6, 1],    // Célula ancestral
  3: [12, 58, 30],  // Peixe de recife
  4: [76, 21, 3],   // Trilobita
  5: [55, 40, 5],   // Água-viva
  6: [96, 3, 1],    // Verme marinho
  7: [18, 65, 17],  // Crustáceo
  10: [1, 3, 96],   // Tubarão primitivo
  11: [35, 57, 8],  // Raia
  12: [43, 47, 10], // Baiacu
  14: [93, 6, 1],   // Peixe veloz
  15: [20, 60, 20], // Lula
  16: [12, 55, 33], // Cavalo-marinho
  17: [78, 19, 3],  // Náutilo
  18: [8, 42, 50],  // Polvo abissal
  19: [3, 17, 80],  // Peixe-pescador
  20: [1, 2, 97],   // Tubarão-martelo
  23: [12, 55, 33], // Peixe-fita
  24: [44, 48, 8],  // Isópode gigante
  25: [23, 59, 18], // Anêmona errante
  26: [2, 13, 85],  // Lula gigante
  27: [1, 1, 98],   // Megalodon
  28: [1, 2, 97],   // Tubarão-duende
  29: [1, 9, 90],   // Kraken
  30: [98, 1, 1],   // Salpa
  31: [91, 8, 1],   // Peixe-coelho
  32: [96, 3, 1],   // Borboleta-do-mar
  33: [68, 27, 5],  // Peixe-papagaio
  34: [65, 29, 6],  // Peixe-cirurgião
  35: [92, 7, 1],   // Medusa filtradora
  36: [87, 11, 2],  // Ctenóforo
  37: [97, 2, 1]    // Larva de estrela-do-mar
};
const temperamentLabels = ['Tranquilo', 'Moderado', 'Agressivo'];
// Moderados são os mais voláteis; tranquilos recuperam a calma mais rápido.
const temperamentRules = [
  {threshold: 86, sensitivity: .65, recovery: 5.0, impulse: .001, duration: [3, 6]},
  {threshold: 56, sensitivity: 1.35, recovery: 3.0, impulse: .025, duration: [5, 10]},
  {threshold: 32, sensitivity: 1.1, recovery: 1.8, impulse: .075, duration: [7, 13]}
];
const stressSettings = {
  foodLoss: 31,
  crowding: 12,
  personalGap: 3.2,
  proximityTolerance: [8, 3.5, 2], // orçamento de pressão, não duração fixa
  proximityDecay: .85,
  wound: 34,
  scanInterval: [.35, .55],
  impulseInterval: [5, 9],
  calmHunger: 58,
  cooldown: [8, 15]
};
function rollTemperament(species, roll = Math.random() * 100){
  const weights = temperamentWeights[species] || [20, 60, 20];
  return roll < weights[0] ? 0 : roll < weights[0] + weights[1] ? 1 : 2;
}

