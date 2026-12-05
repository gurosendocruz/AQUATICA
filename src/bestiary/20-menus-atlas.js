// ── 20 · Menu, bestiário e prévias ─────────────────────────────────────────
function showMain(){
  let ongoing=gameStarted&&!dead;
  overlay(`<div class="menuHome"><div><div class="eyebrow">UM OCEANO SEM FIM</div><h1>AQUATICA</h1><p class="subtitle">Sobreviva. Evolua. Desça às profundezas.<br>Nem tudo o que se move na escuridão quer ser encontrado.</p><div class="menuFooter">PROTÓTIPO ${GAME_VERSION} · ${activeSpecies.length} ESPÉCIES · ECOSSISTEMA VIVO</div></div><nav class="menuNav">${ongoing?'<button class="primary" id="mainContinue"><b>Continuar</b><small>Voltar à sua linhagem atual</small></button>':''}<button class="${ongoing?'':'primary'}" id="mainPlay"><b>Nova linhagem</b><small>Escolha uma das seis origens</small></button><button id="mainCatalog"><b>Bestiário</b><small>${activeSpecies.length} espécies · modelos 3D e atributos</small></button><button id="mainOptions"><b>Opções e controles</b><small>Comandos e instruções</small></button>${controlModeHTML()}</nav></div>`, 'main');
  if(ongoing)$('mainContinue').onclick=resume;
  $('mainPlay').onclick=showStart;
  $('mainCatalog').onclick=()=>showBestiary('main');
  $('mainOptions').onclick=()=>showOptions('main');
  bindControlMode(showMain);
}
function showStart(afterDeath=false){
  overlay(`${menuHeader('Escolha sua origem',afterDeath===true?`Sua linhagem chegou à geração ${
    generation
  }
  . O oceano continua.`:'Seis caminhos para uma nova linhagem.')}<div class="choices starterChoices">${STARTERS.map(sp=>{let p=profile(sp);return `<button class="choice" data-sp="${sp}"><b>${
    speciesNames[sp]
  }
  </b><small>${
    dietLabel({species:sp},false)
  }
  · ${
    p.hp
  }
  de vida · ${initialSwim(sp).toFixed(2).replace('.',',')} de nado<br>${p.role}<br>${
    p.skill
  }
  </small></button>`;}).join('')}</div><p><button class="primary" id="start">Origem aleatória</button></p>`, 'start');
  $('menuBack').onclick=showMain;
  function start(sp){
    init(sp);
    gameStarted=true;
    resume();
  }
  document.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>start(+b.dataset.sp));
  $('start').onclick=()=>start(null);
}
function showOptions(from='main'){
  overlay(`${menuHeader('Opções e controles','Personalize a experiência nas profundezas.')}<div class="menuOptions">${controlModeHTML()}${controlMode==='mobile'?'<p><b>Joystick esquerdo</b> · Nadar e direcionar<br><b>Botões à direita</b> · Impulso, ataque e habilidades desbloqueadas<br><b>DNA / Reproduzir / Pausa</b> · Canto superior. No editor, arraste para girar, use dois dedos para zoom e toque no encaixe. Para jogar com mais espaço, gire o celular na horizontal.</p>':''}<p><b>Movimento</b> · Mouse ou WASD / setas<br><b>Botão esquerdo</b> · Habilidade de movimento<br><b>Botão direito</b> · Habilidade natural / carapaça<br><b>Shift + botão direito</b> · Carapaça quando houver conflito<br><b>Espaço</b> · Mordida (carnívoros e onívoros)<br><b>Q / Shift + Q</b> · Choque / sonar<br><b>R</b> · Repulsão (mutação herbívora)<br><b>F</b> · Faro de Sangue (carnívoros e onívoros)<br><b>E</b> · Reproduzir<br><b>G</b> · Evoluir com DNA<br><b>Esc</b> · Menu<br><b>M</b> · Silenciar / restaurar áudio</p><p>Comer aumenta a maturidade. Onívoros comem fitoplâncton, diatomáceas, zooplâncton, copépodes e carne, inclusive após a geração 3. Carnes maiores rendem mais maturidade (1 a 8 pontos por pedaço). A cada evolução, três adaptações são sorteadas; cada peça instalada tem 15% de chance de mutação. A genética dos parceiros pode ser herdada.</p></div>`, 'options');
  $('menuBack').onclick=()=>from==='pause'?showPause(): showMain();
  bindControlMode(()=>showOptions(from));
}
function showBestiary(from='main'){
  $('fx').getContext('2d').clearRect(0, 0, $('fx').width, $('fx').height);
  bestiaryReturn=from;
  overlay(`<header class="atlasHeader"><div><div class="tag">AQUATICA · ARQUIVO DE CAMPO</div><h1>Bestiário marinho</h1><p>Atlas de espécies e observações do ecossistema · ${activeSpecies.length} registros</p></div><button id="menuBack">← Voltar</button></header><div class="catalog"><aside class="catalogAside"><div class="atlasEyebrow">Índice de espécies</div><div class="catalogFilters"><input id="catalogSearch" placeholder="Buscar espécie…" aria-label="Buscar espécie"><select id="catalogFilter" aria-label="Filtrar espécies"><option value="all">Todas as espécies</option><option value="starter">Iniciais</option><option value="herb">Herbívoros</option><option value="carn">Carnívoros</option><option value="omn">Onívoros</option><option value="colossal">Colossais</option><option value="rare">Raras e muito raras</option></select></div><div id="catalogCount" class="atlasCount" aria-live="polite"></div><div id="catalogList" class="catalogList"></div></aside><section class="catalogDetail" id="catalogDetail"><div id="catalogEmptyState" class="atlasEmpty" hidden>Nenhuma espécie corresponde à busca. Experimente outro nome ou filtro.</div><div id="catalogSpeciesHead" class="atlasSpeciesHead"></div><div id="catalogHero" class="atlasHero"><div class="catalogPreview"><canvas id="catalogCanvas" aria-label="Modelo tridimensional interativo da espécie"></canvas><span class="tag">ESPÉCIME · MODELO 3D</span><span class="rotateHint">${controlMode==='mobile'?'Arraste para girar · pinça para zoom':'Arraste para girar · roda para zoom'}</span><div class="demoBtns"><button class="skillBtn" id="skillPreview">▶ Ver habilidade</button><button class="skillBtn" id="breedPreview" hidden>▶ Ver reprodução</button></div></div><aside id="catalogQuick" class="atlasQuick"></aside></div><div id="catalogInfo" class="catalogInfo"></div></section></div>`, 'bestiary');
  $('menuBack').onclick=()=>from==='pause'?showPause(): showMain();
  $('catalogSearch').oninput=refreshCatalog;
  $('catalogFilter').onchange=refreshCatalog;
  let cv=$('catalogCanvas');
  cv.onpointerdown=e=>{
    catalogDrag={
      x: e.clientX, y: e.clientY
    };
    cv.setPointerCapture(e.pointerId);
  };
  cv.onpointermove=e=>{
    if(!catalogDrag)return;
    catalogAngle+=(e.clientX-catalogDrag.x)*.012;
    catalogPitch=clamp(catalogPitch+(e.clientY-catalogDrag.y)*.012, -1.35, 1.35);
    catalogDrag={
      x: e.clientX, y: e.clientY
    };
  };
  cv.onpointerup=cv.onpointercancel=()=>catalogDrag=null;
  cv.onwheel=e=>{
    e.preventDefault();
    catalogZoom=clamp(catalogZoom*Math.exp(-e.deltaY*.0015), .65, profile(catalogSpecies).rarity===4?1.25: 2.7);
  };
  bindPinchZoom(cv,f=>catalogZoom=clamp(catalogZoom*f,.65,profile(catalogSpecies).rarity===4?1.25:2.7),()=>catalogDrag=null);
  cv.oncontextmenu=e=>e.preventDefault();
  $('skillPreview').onclick=()=>toggleSkillDemo(catalogSpecies, 'skill');
  $('breedPreview').onclick=()=>toggleSkillDemo(catalogSpecies, 'breed');
  catalogModel=null;
  catalogDemo=null;
  refreshCatalog();
}
function normalizedName(v){
  return v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function refreshCatalog(){
  let q=normalizedName($('catalogSearch').value), f=$('catalogFilter').value, ids=activeSpecies.filter(i=>normalizedName(speciesNames[i]).includes(q)&&(f==='all'||f==='starter'&&STARTERS.includes(i)||f==='herb'&&herb({species:i})||f==='carn'&&CARNIVORES.has(i)||f==='omn'&&OMNIVORES.has(i)||f==='colossal'&&profile(i).rarity===4||f==='rare'&&[2, 3].includes(profile(i).rarity)));
  $('catalogCount').textContent=`${ids.length} de ${activeSpecies.length} registros`;
  for(const id of ['catalogSpeciesHead','catalogHero','catalogInfo'])$(id).hidden=!ids.length;
  $('catalogEmptyState').hidden=!!ids.length;
  if(!ids.length){
    $('catalogList').innerHTML='<div class="catalogEmpty">Nenhuma espécie encontrada.</div>';
    $('catalogInfo').innerHTML='<p>Altere os filtros para continuar explorando.</p>';
    catalogModel=null;
    catalogDemo=null;
    updateDemoButtons();
    return;
  }
  if(!ids.includes(catalogSpecies))catalogSpecies=ids[0];
  $('catalogList').innerHTML=ids.map(i=>`<button data-catalog="${i}" class="${i===catalogSpecies?'active':''}" aria-pressed="${i===catalogSpecies}"><span><i class="speciesDot" style="background:${dietColor({species:i})}"></i>${speciesNames[i]}</span><small>${rarityNames[profile(i).rarity]}</small></button>`).join('');
  $('catalogList').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    catalogSpecies=+b.dataset.catalog;
    for(let item of $('catalogList').querySelectorAll('button')){item.classList.toggle('active',item===b);item.setAttribute('aria-pressed',String(item===b));}
    selectCatalog(catalogSpecies);
  }
);
  selectCatalog(catalogSpecies);
  const list=$('catalogList'), selected=list.querySelector('.active');
  if(selected){const a=selected.getBoundingClientRect(),b=list.getBoundingClientRect();if(a.left<b.left||a.right>b.right)list.scrollLeft+=a.left-b.left;if(a.top<b.top||a.bottom>b.bottom)list.scrollTop+=a.top-b.top;}
}
const catalogSkillText={
  0:['Sucção alimentar / impulso','Atrai alimento compatível em volta; impulso separado para se deslocar.'],
  3:['Nado rápido / mordida','Usa uma arrancada curta e mordida; carapaça apenas quando adquirida por mutação.'],
  4:['Carapaça dura / remada rápida','Fecha a carapaça, bloqueando golpes sem perfuração e reduzindo danos perfurantes. A remada é uma habilidade separada.'],
  5:['Choque elétrico / intangibilidade','Descarga elétrica defensiva; intangibilidade por 1,25 s no comando de movimento.'],
  10:['Frenesi sanguinário','Visão de curto alcance. Rastreia sangue a médias distâncias, mesmo em presas imóveis ou camufladas. Acelera moderadamente durante a perseguição.'],
  11:['Ferrão venenoso','Contra-ataca com a cauda: 12 de dano-base pela frente ou 20 por trás; paralisia de 0,85 ou 1,5 s e lentidão por veneno de 3 s. O dano do ferrão cresce levemente por geração. O martelo é imune ao choque.'],
  12:['Inflar / Corpo Leve','Infla por até 2,8 s, reduz danos e repele criaturas em contato; libera agarrões. O impulso permanece separado.'],
  18:['Constrição / nado rápido','Agarra a presa com tentáculos, acompanha seu movimento e causa dano periódico; impulso separado.'],
  20:['Sonar do caçador cego','Detecta movimento, arrancadas, sangue e sinais de camuflagem. A cada 3,8–5,2 s emite uma onda visual na própria água; o pulso sinaliza sua presença, enquanto a detecção é contínua. Prefere carnívoros, é imune à eletricidade e resiste a empurrões. Fique imóvel e sem sangrar para reduzir a detecção.'],
  26:['Abraço das profundezas','Puxa presas com tentáculos de longo alcance e causa dano durante o agarrão. Golpes de terceiros podem forçar a soltura.'],
  27:['Investida devastadora','Rastreia sangue, prepara uma investida e causa dano de colisão durante a arrancada.'],
  28:['Mandíbula extensível','Ataque de alcance ampliado com 55 de dano-base; apaga a bioluminescência da vítima por 5 s.'],
  35:['Filtração tóxica','Libera esferas de veneno ao ser ameaçada e durante a fuga. As toxinas causam dano periódico por 3 s e lentidão breve; o dano cresce levemente por geração.'],
  29:['Domínio abissal','Grito grave que puxa criaturas; cada tentáculo prende uma presa e a leva à boca. Pequenas são engolidas, as maiores são trituradas. Não deixa carne.'],
};
// Observações sobre a fauna simulada; não alteram as regras da IA.
const catalogFieldNotes={
  "0": "Organismo coletor de pequeno porte. Procura plâncton e usa a sucção para reunir alimento nas imediações.",
  "3": "Caçador de pequeno porte que acompanha indivíduos da própria espécie e procura presas menores. A mobilidade favorece a perseguição.",
  "4": "O exoesqueleto é sua principal proteção. Sob ameaça, fecha a carapaça para resistir aos ataques em vez de depender apenas da fuga.",
  "5": "Corpo gelatinoso e defesa elétrica. Usa a descarga e a intangibilidade para escapar de encontros perigosos.",
  "6": "Herbívoro furtivo que procura plâncton. A camuflagem é sua principal resposta a predadores; não o protege de todos os sentidos do martelo.",
  "7": "Onívoro de corpo resistente. Prefere carcaças e microalimento disponível; as pinças permitem conter presas próximas.",
  "10": "Predador predominantemente solitário e agressivo. Persiste na perseguição de presas e reconhece sinais de sangue mesmo quando a visão não é suficiente.",
  "11": "Caçadora de temperamento geralmente moderado. Pode contra-atacar quando ameaçada, especialmente se um agressor se aproxima por trás.",
  "12": "A defesa depende de espinhos e da inflação do corpo. Sob pressão, a expansão afasta criaturas em contato e dificulta agarrões.",
  "14": "Herbívoro veloz e social. A fuga é sua principal estratégia diante de predadores, com uma arrancada intensa seguida de recuperação.",
  "15": "Predadora evasiva de corpo flexível. A tinta permite interromper a visão do agressor e ganhar distância rapidamente.",
  "16": "Pequeno caçador de micro-organismos. O focinho permite ataques curtos; seu baixo porte favorece evitar confrontos maiores.",
  "17": "Animal protegido por uma concha. Procura alimento e carcaças compatíveis e recolhe o corpo quando ameaçado.",
  "18": "Predador de emboscada. Os tentáculos permitem prender a presa e acompanhar seus movimentos durante a constrição.",
  "19": "Predador de emboscada que usa a luz como isca. Atrai pequenas criaturas para perto antes de atacar.",
  "20": "Predador sensorial e predominantemente solitário. Dá preferência a outros carnívoros e percebe movimento e sangue sem depender de visão convencional.",
  "23": "Predador de corpo alongado. Persegue criaturas menores e pode alcançá-las com a língua projetada à frente.",
  "24": "Onívoro blindado que prioriza carcaças. A carapaça permite resistir a ataques e realizar uma rotação defensiva.",
  "25": "Criatura territorial de deslocamento lento. Os tentáculos urticantes tornam perigosa a aproximação e o contato direto.",
  "26": "Predador colossal de emboscada. Seus tentáculos permitem capturar presas distantes e sustentam a constrição durante o confronto.",
  "27": "Predador colossal de grande porte. Rastreia sangue e combina perseguição com uma investida de alto impacto.",
  "28": "Caçador colossal de emboscada. A extensão da mandíbula aumenta o alcance do ataque e pode apagar a luz da vítima temporariamente.",
  "29": "Colossal territorial de oito tentáculos. O grito atrai criaturas para seu alcance; os tentáculos transportam as presas em direção à boca.",
  "30": "Filtradora de corpo translúcido e frágil. Reúne microalimento e constitui uma presa de baixo porte na cadeia alimentar.",
  "31": "Herbívoro social. A reprodução numerosa e a dispersão durante a fuga favorecem a sobrevivência do cardume.",
  "32": "Herbívora pequena e ágil. Os apêndices em forma de asas favorecem a locomoção; a esquiva lateral é sua defesa característica.",
  "33": "Herbívoro pastador de constituição robusta. O bico permite triturar plâncton resistente e também atua na defesa.",
  "34": "Herbívoro de cardume, com nado ágil. Procura alimento em companhia e usa a velocidade para escapar de ameaças.",
  "35": "Filtradora geralmente tranquila. Quando ameaçada, libera toxinas e deixa um rastro venenoso durante a fuga.",
  "36": "Filtrador de pequeno porte. O clarão defensivo repele criaturas próximas, favorecendo a evasão.",
  "37": "Microfauna de pequeno porte e baixa resistência. Sua defesa é limitada ao dano leve de contato."
};
function selectCatalog(sp){
  catalogDemo=null;
  let p=profile(sp), g=genome(sp, false);
  g.size=p.body;
  g.length=sp===10||sp===14?1.35: sp===19||sp===23?1.24: 1;
  g.width=[11, 13].includes(sp)?1.4: 1;
  g.hue=0;
  g.growth=0;
  g.pattern=.45;
  catalogModel={
    id: 2000+sp, species: sp, g: cloneGenome(g), angle: 0, x: 0, z: 0, gen: 1, age: 100, nut: 99, hp: p.hp, renderSize: p.body, guard: 0, shellAnim: 0, depth: 0, flash: 0, stun: 0, boost: 0, hidden: 0
  };
  catalogAngle=.65;
  catalogPitch=.35;
  catalogZoom=1;
  const weights=temperamentWeights[sp], ag=temperamentLabels[weights.indexOf(Math.max(...weights))], zone=abyssZones.find(z=>z.species===sp);
  const fmt=(n,d=0)=>n.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
  const skill=catalogSkillText[sp]||[p.skill,p.description];
  const color=['#80b8a6','#d4b475','#c48077'];
  const diet=OMNIVORES.has(sp)?'Plâncton, microfauna e carne. Caça por oportunidade.':carn({species:sp})?'Microfauna e carne, conforme o porte e as condições da criatura.':'Plâncton e outros alimentos vegetais compatíveis.';
  const stat=(label,value,unit='')=>`<div><small>${label}</small><b>${value}</b>${unit?`<em>${unit}</em>`:''}</div>`;
  $('catalogSpeciesHead').innerHTML=`<div><div class="atlasEyebrow">Registro ${String(activeSpecies.indexOf(sp)+1).padStart(2,'0')} / ${activeSpecies.length} · ${zone?'Encontro abissal':'Fauna marinha'}</div><h2>${speciesNames[sp]}</h2><p>${p.role}</p></div><div class="catalogTags"><span>${dietLabel({species:sp})}</span><span>${rarityNames[p.rarity]}</span><span>${behaviorNames[p.tactic]}</span>${STARTERS.includes(sp)?'<span>Origem jogável</span>':''}</div>`;
  $('catalogQuick').innerHTML=`<div class="atlasEyebrow">Dados do espécime</div><div class="catalogStats">${stat('Vitalidade',fmt(p.hp),'vida-base')}${stat('Nado',fmt(baseSwim(sp,true)+mobilityBonus(catalogModel),2),'unid./s')}${stat('Porte adulto',p.body.toLocaleString('pt-BR',{maximumFractionDigits:2})+'×','escala corporal')}${stat('Resistência',fmt(p.resistance*100)+'%','dano direto')}</div><div class="atlasTemperament"><div class="atlasEyebrow">Temperamento típico</div><strong>${ag}</strong><div class="atlasTemperamentBar" aria-hidden="true">${weights.map((v,i)=>`<i style="width:${v}%;background:${color[i]}"></i>`).join('')}</div><div class="atlasTemperamentLegend">${weights.map((v,i)=>`<span>${temperamentLabels[i]} <b>${v}%</b></span>`).join('')}</div></div>`;
  $('catalogInfo').innerHTML=`<div class="atlasNotes"><article class="atlasArticle"><div class="atlasEyebrow">01 / Ecologia e comportamento</div><h3>Observações de campo</h3><p>${catalogFieldNotes[sp]||p.role}</p><p class="atlasRule"><b>Alimentação.</b> ${diet}</p><p class="atlasSubtle">O temperamento é individual. Estresse, ferimentos e competição podem modificar a reação a outras criaturas.</p></article><article class="atlasArticle"><div class="atlasEyebrow">02 / Adaptações naturais</div><h3>${skill[0]}</h3><p>${skill[1]}</p>${zone?'<p class="atlasSubtle atlasRule">O radar indica o encontro de combate. A derrota do colossal, pelo jogador ou por NPCs, libera a progressão seguinte.</p>':''}${STARTERS.includes(sp)?'<p class="atlasSubtle atlasRule">Origem jogável: novas adaptações podem ser adquiridas com DNA.</p>':''}</article></div><details class="atlasTech"><summary>Ficha técnica e condições de observação</summary><div class="catalogStats">${stat('Rotação',fmt(turnDegrees[sp])+'°/s')}${stat('Metabolismo',fmt(p.metabolism*100)+'%')}${carn({species:sp})?stat('Mordida-base',fmt((12+8*g.teeth)*p.biteFactor,1),'porte igual, antes da defesa'):''}${STARTERS.includes(sp)?stat('Nado inicial',fmt(initialSwim(sp),2),'unid./s · jogador'):''}${zone?stat('Porte exigido',fmt(zone.gate,2)+'×')+stat('Geração mínima',zone.minGen||1):''}</div><p>Valores de referência do jogo, não medidas biológicas reais. Nado selvagem inclui a anatomia natural, sem bônus temporários. Resistência não inclui habilidades defensivas. Genes, porte e habilidades podem modificar os valores durante a partida.</p></details>`;
  $('catalogDetail').scrollTop=0;
  updateDemoButtons();
}
/* ===== Prévia de habilidades no bestiário ===== */
let catalogDemo=null;
function demoEntity(sp, scale, id){
  let p=profile(sp), g=genome(sp, false);
  g.size=p.body;
  g.length=sp===10||sp===14?1.35: sp===19||sp===23?1.24: 1;
  g.width=[11, 13].includes(sp)?1.4: 1;
  g.hue=0;
  g.growth=0;
  return {
    id: id, species: sp, g: cloneGenome(g), angle: 0, x: 0, z: 0, gen: 1, age: 100, nut: 99, hp: p.hp, renderSize: p.body*scale, guard: 0, shellAnim: 0, depth: 0, flash: 0, stun: 0, boost: 0, hidden: 0
  };
}
const demoKinds={
  0: 'filter', 3: 'dash', 4: 'armor', 5: 'electric', 6: 'hide', 7: 'crab', 10: 'blood', 11: 'sting', 12: 'inflate', 15: 'ink', 14: 'shrink', 16: 'peck', 17: 'armor', 18: 'tentacle', 19: 'lure', 20: 'sonar', 23: 'tongue', 24: 'spin', 25: 'contact', 26: 'tentacle', 27: 'charge', 28: 'jaw', 29: 'kraken', 30: 'filter', 31: 'breed', 32: 'dodge', 33: 'beak', 35: 'toxin', 36: 'clarion', 37: 'contact'
};
function demoKind(sp){
  return demoKinds[sp]||null;
}
function updateDemoButtons(){
  let b=$('skillPreview'), c=$('breedPreview');
  if(!b)return;
  let kind=catalogModel?demoKind(catalogModel.species): null;
  b.hidden=!kind||kind==='breed';
  b.textContent=catalogDemo&&catalogDemo.kind==='skill'?'■ Parar prévia': '▶ Ver habilidade';
  if(c){
    c.hidden=kind!=='breed';
    c.textContent=catalogDemo&&catalogDemo.kind==='breed'?'■ Parar prévia': '▶ Ver reprodução';
  }
}
function stopSkillDemo(){
  if(catalogDemo&&catalogModel){
    let m=catalogModel;
    if(catalogDemo.originalSize!==undefined)m.renderSize=catalogDemo.originalSize;
    m.x=m.z=0;
    m.boost=m.guard=m.shellAnim=m.shock=m.hidden=m.phaseTime=m.tailAnim=m.jawAnim=m.biteAnim=m.gripTime=0;
    m.shellClosed=false;
    m.gripTarget=null;
    m.demoPrey=false;
    m.demoRoll=0;
    m.chargeWind=m.chargeTime=m.darkTime=0;
    m.extraGrips=[];
    // Limpa a pose do Kraken inclusive ao encerrar ou cancelar a demonstração.
    m.krGrips=[];
    m.krCry=m.krJaw=0;
    m._hf=m._cl=m._hd=0;
    catalogAngle=m.angle-previewClock*.18;
    if(catalogDemo.save){
      m.g.hardShell=catalogDemo.save.hardShell;
      m.g.inflate=catalogDemo.save.inflate;
    }
  }
  catalogDemo=null;
  updateDemoButtons();
}
function toggleSkillDemo(sp, kind){
  if(!catalogModel||catalogModel.species!==sp||!demoKind(sp)||(kind==='breed')!==(demoKind(sp)==='breed'))return;
  if(catalogDemo&&catalogDemo.kind===kind){
    stopSkillDemo();
    return;
  }
  stopSkillDemo();
  let m=catalogModel, type=kind==='breed'?'breed': demoKind(sp);
  catalogAngle=m.angle;
  catalogDemo={
    kind, t0: null, save: {
      hardShell: m.g.hardShell||0, inflate: m.g.inflate||0
    },
    prey: null, babies: null, partner: null
  };
  if(type==='armor')m.g.hardShell=Math.max(1, m.g.hardShell||0);
  if(type==='inflate')m.g.inflate=Math.max(1, m.g.inflate||0);
  updateDemoButtons();
}
function stepDemo(m, ss, t){
  let d=catalogDemo;
  if(d.t0==null)d.t0=t;
  let sp=m.species, p=profile(sp), type=d.kind==='breed'?'breed': demoKind(sp), cf=({
    dash: [.5, 2.4], filter: [.3, 2.8], armor: [0, 3.4], inflate: [0, 2.4], hide: [0, 4.1], electric: [.4, 2.6], sonar: [.3, 3.4], ink: [.3, 3.2], crab: [0, 4.7], tentacle: [0, 4.4], jaw: [0, 3.2], breed: [0, 7], clarion: [0, 3.8], sting: [0, 3.2], tongue: [0, 3.2], blood: [0, 4.4], lure: [0, 4.4], contact: [0, 3.2], charge: [0, 4.2], kraken: [0, 7.2], dodge: [0, 2.8], beak: [0, 3.2], shrink: [0, 4.4], peck: [0, 3.5], spin: [0, 4.3], toxin: [0, 4.5]
  }
)[type]||[0, 3];
  if(t-d.t0>cf[1]){
    stopSkillDemo();
    return null;
  }
  if(d.originalSize===undefined)d.originalSize=ss;
  ss=d.originalSize;
  m.renderSize=ss;
  let u=t-d.t0+cf[0], sm=x=>{
    x=clamp(x, 0, 1);
    return x*x*(3-2*x);
  },
  out={
    extras: [], grip: false, zoom: 1, overlay: null, caption: p.skill
  },
  a=m.angle, fx=Math.sin(a), fz=Math.cos(a);
  m.x=m.z=0;
  m.boost=m.guard=m.shellAnim=m.shock=m.hidden=m.phaseTime=m.tailAnim=m.jawAnim=m.biteAnim=m.gripTime=0;
  m.shellClosed=false;
  m.gripTarget=null;
  m.demoPrey=false;
  m.demoRoll=0;
  m.tongueActive=false;
  m.chargeWind=m.chargeTime=m.darkTime=0;
  m.extraGrips=[];
  m.krGrips=[];
  m.krCry=0;
  m.krJaw=0;
  function preyEnt(){
    if(!d.prey)d.prey=demoEntity(3, ss*.55/profile(3).body, 3000);
    return d.prey;
  }
  function placePrey(v, dist, ang){
    v.x=fx*dist;
    v.z=fz*dist;
    v.angle=ang;
  }
  function demoRings(c, P, R, x, z, r, phase, col, number=3){
    let o=P(x, .05*ss, z);
    for(let j=0; j<number; j++){
      let q=phase-j*.15;
      if(q<=0||q>=1)continue;
      let rr=R(r)*q;
      c.globalAlpha=(1-q)*.88;
      c.strokeStyle=col;
      c.lineWidth=2.4;
      c.beginPath();
      c.ellipse(o[0], o[1], rr, Math.max(1, rr*.68), 0, 0, TAU);
      c.stroke();
    }
  }
  function sidePrey(v, forward, side, angle=a+PI){
    v.x=ss*(fx*forward+fz*side);
    v.z=ss*(fz*forward-fx*side);
    v.angle=angle;
    v.flash=0;
  }
  if(type==='clarion'){
    let v=preyEnt(), q=sm((u-.65)/1.65);
    out.zoom=1.55;
    sidePrey(v, 1.6+q*2.0, .18, a+(u>.65?0: PI));
    out.extras=[v];
    out.caption=u<.65?'Clarão de repulsão': 'Clarão · recuo involuntário';
    out.overlay=(c, P, R)=>{
      let p=(u-.55)/1.25;
      if(p<=0||p>=1.35)return;
      let o=P(0, .65*ss, 0), r=R(ss*2.0);
      if(p<.38){
        let gr=c.createRadialGradient(o[0], o[1], 0, o[0], o[1], Math.max(1, r));
        gr.addColorStop(0, 'rgba(246,245,255,.85)');
        gr.addColorStop(.35, 'rgba(150,222,255,.65)');
        gr.addColorStop(1, 'rgba(86,218,255,0)');
        c.globalAlpha=1-p/.38;
        c.fillStyle=gr;
        c.fillRect(o[0]-r, o[1]-r, r*2, r*2);
      }
      demoRings(c, P, R, 0, 0, ss*4, p, '#bdf3ff', 3);
    };
  }
  else if(type==='tongue'){
    const v=preyEnt(),r=ribbonTongueRules, elapsed=u-.65;
    out.zoom=1.9;
    sidePrey(v,2.8,0,a+PI);
    m.tongueActive=elapsed>=0&&elapsed<r.windup+r.extend+r.retract;
    m.tongueElapsed=Math.max(0,elapsed);
    m.tongueAngle=a;
    if(elapsed>.32&&elapsed<.66)v.flash=.3;
    out.extras=[v];
    out.caption=elapsed<.18?'Linguada predatória':elapsed<.42?'Ataque à distância':'Lentidão · 2 s';
  }
  else if(type==='sting'){
    let v=preyEnt(), q=sm((u-.65)/1.25), hit=u>.65&&u<1.0;
    out.zoom=1.4;
    sidePrey(v,-1.7-q*.55,.25,a+PI);
    if(hit)v.flash=.3;
    if(u>.45&&u<1.2)m.tailAnim=1.2-u;
    out.extras=[v];
    out.caption='Ferrão · choque e paralisia';
    out.overlay=(c, P, R)=>{
      if(u<.55||u>1.25)return;
      let o=P(v.x, .65*size(v), v.z);
      c.strokeStyle='#94ecff';
      c.lineWidth=2.5;
      c.globalAlpha=1-(u-.55)/.7;
      for(let i=0; i<5; i++){
        let ang=i*TAU/5+u*6;
        c.beginPath();
        c.moveTo(...o);
        c.lineTo(o[0]+Math.cos(ang)*R(ss*.45), o[1]+Math.sin(ang)*R(ss*.45));
        c.stroke();
      }
    };
  }
  else if(type==='blood'||type==='charge'){
    let v=preyEnt(), q=sm((u-1.15)/1.4);
    out.zoom=1.65;
    sidePrey(v, 2.7, 0, a+PI);
    m.x=fx*ss*1.35*q;
    m.z=fz*ss*1.35*q;
    if(u>1.15&&u<2.55)m.boost=.7;
    if(type==='charge'){
      m.chargeWind=u>.35&&u<1.15?1.15-u: 0;
      m.chargeTime=u>1.15&&u<2.55?2.55-u: 0;
    }
    if(u>2.3&&u<2.65){
      m.biteAnim=.3;
      v.flash=.4;
    }
    out.extras=[v];
    out.caption=type==='blood'?'Frenesi · segue o rastro de sangue na água': 'Investida devastadora · segue o sangue e ataca';
    out.scent=[{source:v,observer:m,anchor:{x:0,z:0},strength:sm(u/.35)*(1-sm((u-3.0)/.8))}];

  }
  else if(type==='shrink'){
    if(!d.prey)d.prey=demoEntity(10, ss*1.02/profile(10).body, 3014);
    let v=d.prey, q=sm((u-.65)/.4)-sm((u-3.6)/.55), run=sm((u-1.05)/2.25);
    m.renderSize=ss*(1-.43*q);
    m.x=-fx*ss*1.35*run;
    m.z=-fz*ss*1.35*run;
    m.angle=a+(u>1.05?PI*sm((u-1.05)/.45): 0);
    m.boost=q*run;
    v.renderSize=ss*1.02;
    sidePrey(v, 2.0, .2, a+PI);
    out.extras=[v];
    out.zoom=1.65;
    out.caption=u<.65?'Peixe veloz · tamanho normal': u<3.6?'Peixe veloz · encolhe e escapa': 'Peixe veloz · recupera o tamanho';
    out.overlay=(c, P, R)=>{
      c.globalAlpha=1;
      c.font='600 11px system-ui';
      c.textAlign='center';
      c.shadowColor='#000';
      c.shadowBlur=5;
      let a1=P(m.x, 1.0*ss, m.z), a2=P(v.x, 1.05*ss, v.z);
      c.fillStyle='#a8f6dd';
      c.fillText('Peixe veloz · '+Math.round(100*(1-.43*q))+'%', a1[0], a1[1]-12);
      c.fillStyle='#e4c7bf';
      c.fillText('Predador', a2[0], a2[1]-12);
    };
  }
  else if(type==='peck'){
    let v=preyEnt(), dash=sm((u-.55)/.55), ret=sm((u-1.2)/1.15);
    m.x=fx*ss*(1.65*dash-2.1*ret);
    m.z=fz*ss*(1.65*dash-2.1*ret);
    m.boost=u>.55&&u<1.2?.6: 0;
    sidePrey(v, 2.55+.35*ret, 0, a+PI);
    if(u>1.03&&u<1.4){
      m.biteAnim=.25;
      v.flash=.3;
    }
    out.extras=[v];
    out.zoom=1.65;
    out.caption=u<1.2?'Bicada relâmpago · investida': 'Bicada relâmpago · retirada';
  }
  else if(type==='spin'){
    let v=preyEnt(), q=sm(u/.8)-sm((u-3.4)/.7), travel=sm((u-.8)/1.6);
    m.shellAnim=q;
    m.shellClosed=q>.5;
    m.demoRoll=u>.8&&u<3.3?1: 0;
    m.x=fx*ss*1.25*travel;
    m.z=fz*ss*1.25*travel;
    sidePrey(v, 2.05+1.55*sm((u-1.8)/.8), 0, a+PI);
    v.flash=u>1.8&&u<2.1?.3: 0;
    out.extras=[v];
    out.zoom=1.75;
    out.caption='Fortaleza móvel · rotação e impacto';
  }
  else if(type==='toxin'){
    let v=preyEnt(), q=sm((u-.7)/1.7);
    sidePrey(v, 2.5-.9*q, 0, a+PI);
    out.extras=[v];
    out.zoom=1.6;
    out.caption='Filtração tóxica · esferas de veneno';
    out.overlay=(c, P, R)=>{
      if(u<.55)return;
      for(let i=0; i<3; i++){
        let an=a+(i-1)*.9, rr=ss*(.5+q*1.5), o=P(Math.sin(an)*rr, .45*ss, Math.cos(an)*rr), r=Math.max(4, R(ss*.19));
        c.fillStyle='#65c64e';
        c.globalAlpha=.85;
        c.beginPath();
        c.arc(...o, r, 0, TAU);
        c.fill();
        c.fillStyle='#c3ff9e';
        c.beginPath();
        c.arc(o[0]-r*.25, o[1]-r*.3, r*.25, 0, TAU);
        c.fill();
      }
    };
  }
  else if(type==='lure'){
    let v=preyEnt(), q=sm((u-.3)/2.1);
    out.zoom=1.45;
    sidePrey(v, 3.1-2*q, .24, a+PI);
    if(u>2.3&&u<2.8){
      m.biteAnim=.36*(1-(u-2.3)/.5);
      v.flash=.3;
    }
    out.extras=[v];
    out.caption=u<2.3?'Isca mortal · atração hipnótica (também no jogador)': 'Isca mortal · emboscada';
    out.overlay=(c, P, R)=>{
      let pos=lanternPath(m, u, slotsFor(m.g, 'glow')[0]||organMount('glow', m.g))(1), o=P(...pos), r=R(ss*.62), gr=c.createRadialGradient(o[0], o[1], 0, o[0], o[1], Math.max(1, r));
      gr.addColorStop(0, 'rgba(165,255,232,.7)');
      gr.addColorStop(1, 'rgba(75,220,210,0)');
      c.fillStyle=gr;
      c.fillRect(o[0]-r, o[1]-r, 2*r, 2*r);
    };
  }
  else if(type==='contact'||type==='beak'||type==='dodge'){
    let v=preyEnt(), q=sm(u/.8);
    out.zoom=1.35;
    sidePrey(v, 2.2-q*(sp===25?.85: 1.35), .05, a+PI);
    if(type==='dodge'){
      let n=sm((u-.65)/.55);
      m.x=fz*ss*n;
      m.z=-fx*ss*n;
      v.biteAnim=u>.55&&u<.9?.3: 0;
    }
    else if(u>.7&&u<1.25){
      v.flash=.35;
      if(type==='beak')m.biteAnim=.25;
      if(sp===25)v.stun=.5;
    }
    out.extras=[v];
    out.caption=p.skill;
    out.overlay=(c, P, R)=>{
      if(u<.7||u>1.3||type==='dodge')return;
      let o=P(v.x, .65*size(v), v.z);
      c.globalAlpha=1-(u-.7)/.6;
      c.strokeStyle=sp===25?'#c9a3ef': '#f4ce98';
      c.lineWidth=2;
      let r=R(ss*.35)*(1+(u-.7));
      c.beginPath();
      c.arc(...o, r, 0, TAU);
      c.stroke();
    };
  }
  else if(type==='kraken'){
    out.zoom=1.9;
    const v=preyEnt(), slotOf=ang=>Math.round((((ang%TAU)+TAU)%TAU)/(TAU/8))%8;
    if(!d.partner)d.partner=demoEntity(12, ss*.14/profile(12).body, 3070);
    const b=d.partner;
    // v: presa grande (é triturada) · b: presa pequena (é engolida)
    const pullA=sm((u-.4)/3.2), pullB=sm((u-.6)/3.0);
    let fa=3.6-2.5*pullA, sa=1.9-.9*pullA, fb=-.5-.0*pullB, sb=-3.3+2.05*pullB;
    const mouth=.70;
    const reelA=sm((u-4.2)/1.4), reelB=sm((u-3.8)/1.0);
    fa=mix(fa, mouth+.18, reelA);
    sa=mix(sa, 0, reelA);
    fb=mix(fb, mouth+.04, reelB);
    sb=mix(sb, 0, reelB);
    sidePrey(v, fa, sa, a+PI);
    sidePrey(b, fb, sb, a+PI);
    m.krCry=sm((u-.2)/.5)*(1-sm((u-3.6)/.5));
    m.krJaw=Math.max(m.krCry*.8, u>4.5&&u<5.2?.8: 0, u>5.6&&u<6.4?(.45+.3*Math.sin(u*9))*(1-sm((u-6.1)/.3)): 0);
    const gA=clamp((u-3.8)/.35,0,1)*(1-sm((u-6.4)/.65));
    const gB=clamp((u-3.8)/.35,0,1)*(1-sm((u-5.1)/.55));
    // Os mesmos tentáculos seguram as presas do início ao fim, como no combate.
    // Posições no instante do agarrão (u=3.8), não na boca ao final.
    const slotA=slotOf(Math.atan2(1,1.1)), slotB=slotOf(Math.atan2(-1.25,-.5));
    m.krGrips=[];
    if(u>=3.8){
      if(gA>0)m.krGrips.push({v, slot:slotA, ext:gA, state:u>5.6?'chew':'reel'});
      if(gB>0)m.krGrips.push({v:b, slot:slotB, ext:gB, state:u>4.8?'swallow':'reel'});
    }
    if(u>5.6&&u<6.4&&Math.floor(u*2)%2===0)v.flash=.28;
    out.extras=u<5.1?[v,b]:u<6.4?[v]:[];
    out.sonar=[];
    for(let k=0; k<11; k++){
      const tk=.35+.3*k;
      if(tk>3.4)break;
      if(u>tk&&u-tk<2.0)out.sonar.push({kind:'krakenCry', x:0, z:0, r:ss*4.8, t:u-tk, life:2.0});
    }
    out.caption=u<3.7?'Grito abissal · puxa as criaturas': u<5.1?'Tentáculos prendem, um por presa, e levam à boca':u<6.4?'Engole as pequenas · tritura as grandes':'Tentáculos retornam à posição natural';
  }
  else if(type==='dash'){
    let T=3.4, ph=u%T, surge=ph<.5?0: ph<1.1?sm((ph-.5)/.6): 1-sm((ph-1.1)/1.8);
    if(ph>.5&&ph<1.2)m.boost=.65;
    if(carn(m)&&ph>.5&&ph<.86)m.biteAnim=.86-ph;
    m.x=fx*ss*.7*surge;
    m.z=fz*ss*.7*surge;
    out.ripples=[];
    for(let k=0;k<5;k++){
      const tk=.5+.09*k;
      if(ph<tk||tk>.95)break;
      const sk=sm((tk-.5)/.6), back=.94*ss;
      out.ripples.push({x:fx*ss*.7*sk-Math.sin(a)*back,z:fz*ss*.7*sk-Math.cos(a)*back,angle:a,r:ss*1.8,t:ph-tk,life:2.6});
    }
  }
  else if(type==='filter'){
    let T=3.4, ph=u%T;
    out.overlay=(c, P, R)=>{
      let o=sp===16?P(fx*ss*.72, .95*ss, fz*ss*.72): P(0, .5*ss, 0), q=clamp((ph-.3)/2.4, 0, 1);
      c.fillStyle=sp===16?'#d8a7b3': '#83e6b7';
      for(let i=0; i<10; i++){
        let an=i*TAU/10+q*2.2, rr=R(ss*3.7)*(1-q)+R(ss*.4)*q;
        c.globalAlpha=(1-q)*.9+.1;
        c.beginPath();
        c.arc(o[0]+Math.cos(an)*rr, o[1]+Math.sin(an)*rr*.75, 3, 0, TAU);
        c.fill();
      }
    };
  }
  else if(type==='armor'){
    let T=4.2, ph=u%T, f=sm(ph/.9)-sm((ph-2.4)/.9);
    m.shellAnim=f;
    m.shellClosed=f>.5;
    if(f>.5)m.guard=2;
    if(sp===24){
      let d2=ss*.15*(clamp(ph, .5, 2.6)-.5);
      m.x=fx*d2;
      m.z=fz*d2;
      m.demoRoll=ph>.5&&ph<2.6?1: 0;
    }
  }
  else if(type==='inflate'){
    let T=4.2, ph=u%T;
    if(ph<2.8)m.guard=Math.max(0,2.8-ph);
    if(sp===12){
      const v=preyEnt(),push=sm((ph-.25)/.7);
      out.zoom=1.45;placePrey(v,ss*(1.05+2.1*push),a+PI);out.extras=[v];
      out.caption=ph<.25?'Inflar · Corpo Leve':'Inflar · repele a criatura';
    }
    out.overlay=(c, P, R)=>{
      if(ph>.6)return;
      let o=P(0, .5*ss, 0), q=ph/.6;
      c.strokeStyle='#f0d99b';
      c.globalAlpha=1-q;
      c.lineWidth=2;
      for(let i=0; i<12; i++){
        let an=i*TAU/12;
        c.beginPath();
        c.moveTo(o[0]+Math.cos(an)*R(ss*1.2)*q*.6, o[1]+Math.sin(an)*R(ss*1.2)*q*.45);
        c.lineTo(o[0]+Math.cos(an)*R(ss*1.9)*q, o[1]+Math.sin(an)*R(ss*1.9)*q*.75);
        c.stroke();
      }
    };
  }
  else if(type==='hide'){
    let T=4.4, ph=u%T, on=ph>.5&&ph<3.2;
    if(on){
      out.camouflage=1-.95*Math.min(sm((ph-.5)/.35), sm((3.2-ph)/.35));
    }
    out.overlay=(c, P, R)=>{
      if(!on)return;
      let o=P(0, .4*ss, 0);
      c.strokeStyle='#76b6a5';
      c.lineWidth=2;
      c.globalAlpha=.35+.25*Math.sin(u*6);
      c.beginPath();
      c.ellipse(o[0], o[1], R(ss*1.5), R(ss*1.5)*.75, 0, 0, TAU);
      c.stroke();
    };
  }
  else if(type==='electric'){
    let T=3.2, ph=u%T;
    if(ph>.4&&ph<1.7)m.shock=1;
    if(sp===5&&ph>1.7&&ph<2.9)m.phaseTime=1;
    out.overlay=(c, P, R)=>{
      if(!(ph>.4&&ph<1.7))return;
      let o=P(0, .5*ss, 0), r=R(ss*2.8), q=(ph-.4)/1.3;
      c.strokeStyle='#8ceaff';
      c.lineWidth=2;
      c.globalAlpha=1-q*.7;
      for(let i=0; i<7; i++){
        let an=i*TAU/7+u*5;
        c.beginPath();
        c.moveTo(o[0], o[1]);
        for(let j=1; j<=5; j++){
          let rr=r*j/5, off=Math.sin(j*7+i*3+u*28)*r*.12;
          c.lineTo(o[0]+Math.cos(an)*rr-Math.sin(an)*off, o[1]+Math.sin(an)*rr*.75+Math.cos(an)*off);
        }
        c.stroke();
      }
    };
  }
  else if(type==='sonar'){
    let T=3.6, ph=u%T;
    if(sp===20){
      let v=preyEnt(), q=sm((ph-.75)/1.3);
      out.zoom=1.55;
      sidePrey(v, 2.35-q*.9, .65, a+PI);
      if(ph>.75&&ph<2.05){
        v.boost=.45;
        m.biteAnim=ph>1.75?.24: 0;
      }
      out.extras=[v];
      out.caption=ph<.75?'Sonar do caçador cego · presa imóvel': ph<2.05?'Sonar · movimento e sangue detectados': 'Sonar · sinal perdido';
      if(ph>.75&&ph<2.85)out.scent=[{source:v,observer:m,strength:sm((ph-.75)/.3)*(1-sm((ph-2.3)/.55))}];
    }
    if(sp===20){
      if(ph>.75)out.sonar=[{kind:'hammerSonar',x:0,z:0,r:ss*5.94,t:ph-.75,life:2.3}];
    }else out.overlay=(c, P, R)=>{
      let o=P(0, .5*ss, 0), q=clamp((ph-.75)/2.3, 0, 1);
      if(ph<.75)return;
      c.strokeStyle=sp===20?'#a2e4ff': '#80e8da';
      c.lineWidth=sp===20?3:2;
      for(let i=0; i<3; i++){
        let rr=R(ss*(sp===20?5.94:3.6))*Math.max(.05, q-i*.17);
        c.globalAlpha=(sp===20?clamp((1-q)*2.2,0,1):clamp(1-q,0,1))*(1-i*.25);
        c.beginPath();
        c.ellipse(o[0], o[1], rr, rr*.75, 0, 0, TAU);
        c.stroke();
      }
    };
  }
  else if(type==='ink'){
    let T=4, ph=u%T;
    if(ph>.3&&ph<.9)m.boost=.65;
    out.overlay=(c, P, R)=>{
      if(ph<.3)return;
      let o=P(-fx*ss*.6, .5*ss, -fz*ss*.6), q=clamp((ph-.3)/2.6, 0, 1), r=R(ss*2.4);
      c.fillStyle='#0a1016';
      c.strokeStyle='#3b566b';
      c.lineWidth=1.5;
      c.globalAlpha=1-q*.8;
      for(let i=0; i<12; i++){
        let an=i*2.4, rr=r*(.15+q*.8)*(.4+(i%4)*.2);
        c.beginPath();
        c.arc(o[0]+Math.cos(an)*rr, o[1]+Math.sin(an)*rr*.7, r*(.18+q*.17), 0, TAU);
        c.fill();
        c.stroke();
      }
    };
  }
  else if(type==='crab'||type==='tentacle'){
    let T=type==='crab'?4.8: 5.4, ph=u%T, v=preyEnt(), gA=.6, gB=type==='crab'?3.6: 3.0, rel=ph-gB, Dh=type==='crab'?Math.hypot(clawHoldPoint(m, v)[0], clawHoldPoint(m, v)[1]): ss*1.85;
    out.zoom=type==='crab'?1.55: 1.7;
    if(ph<gA){
      let q=sm(ph/gA);
      placePrey(v, ss*3.4+(Dh-ss*3.4)*q, a+PI);
      if(type==='crab')m.demoPrey=true;
      out.extras=[v];
    }
    else if(ph<gB){
      let jit=Math.sin(ph*38)*ss*.03;
      placePrey(v, (sp===26?mix(ss*3.4, ss*.9, sm((ph-gA)/(gB-gA))): Dh)+jit, a+PI+Math.sin(ph*17)*.5);
      if(sp===18){
        let mov=ss*.5*Math.sin((ph-gA)*1.8);
        v.x+=fz*mov;
        v.z-=fx*mov;
        m.x=fz*mov;
        m.z=-fx*mov;
      }
      m.gripTarget=v;
      m.gripTime=1;
      out.grip=type==='tentacle';
      out.extras=[v];
      out.caption=type==='crab'?'Pinças · prende a presa': p.skill+' · prende a presa';
      if(type==='crab'&&clawHoldPoint(m, v)){
        let hp=clawHoldPoint(m, v);
        v.x=hp[0]+fz*jit;
        v.z=hp[1]-fx*jit;
      }
    }
    else if(rel<1.1){
      placePrey(v, Dh+rel*ss*5, a);
      out.extras=[v];
    }
    if(type==='crab'&&ph>=gA&&ph<gB){
      let sq=ph-gA;
      out.overlay=(c, P, R)=>{
        if(sq>.5)return;
        let hp=clawHoldPoint(m, v), o=P(hp[0], .5*ss, hp[1]), q=sq/.5;
        c.strokeStyle='#eac38b';
        c.lineWidth=2;
        c.globalAlpha=1-q;
        c.beginPath();
        c.ellipse(o[0], o[1], R(ss*.9)*(.4+q), R(ss*.9)*(.4+q)*.75, 0, 0, TAU);
        c.stroke();
      };
    }
  }
  else if(type==='jaw'){
    let T=4.8, ph=u%T, v=preyEnt(), bite=.5;
    v.flash=0;
    v.g.glow=1;
    v.darkTime=ph>=bite?4: 0;
    out.zoom=1.35;
    if(ph<bite){
      placePrey(v, ss*2.1-sm(ph/bite)*ss*.15, a+PI);
      out.extras=[v];
    }
    else if(ph<bite+1.6){
      let r=ph-bite;
      m.jawAnim=Math.max(0, .7-r);
      placePrey(v, ss*1.9+r*ss*.25, a+PI+r*.9);
      v.flash=r<.5?.6: 0;
      out.extras=[v];
      out.overlay=(c, P, R)=>{
        let o=P(v.x, 1.2*ss+r*ss*.5, v.z);
        c.fillStyle='#ff8f7a';
        c.font='bold 18px system-ui';
        c.textAlign='center';
        c.globalAlpha=clamp(1-r/1.3, 0, 1);
        c.fillText('Luz apagada', o[0], o[1]);
      };
    }
  }
  else if(type==='breed'){
    let T=8.5, ph=u%T, eb=sm(ph/2.2), dd=ss*(2.4-1.85*eb);
    out.zoom=1.4;
    out.caption='Reprodução · ninhada de 3 a 4 filhotes (aqui: 4)';
    if(!d.partner)d.partner=demoEntity(31, 1, 3050);
    let B=d.partner;
    m.x=-fx*dd;
    m.z=-fz*dd;
    B.x=fx*dd;
    B.z=fz*dd;
    B.angle=a+PI;
    out.extras=[B];
    if(!d.babies){
      d.babies=[];
      for(let i=0; i<4; i++)d.babies.push(demoEntity(31, .42, 3100+i));
    }
    let bornAt=3.4;
    if(ph>bornAt){
      let q=sm((ph-bornAt)/1.0), gr=sm((ph-bornAt)/.7);
      d.babies.forEach((b, i)=>{
        let an=i*PI/2+.6, rr=ss*1.15*q;
        b.x=Math.cos(an)*rr;
        b.z=Math.sin(an)*rr*.9;
        b.renderSize=ss*.42*(.2+.8*gr);
        b.angle=Math.atan2(Math.cos(an), Math.sin(an))+(ph>bornAt+1?Math.sin(ph*1.7+i)*.4: 0);
        out.extras.push(b);
      }
);
    }
    out.overlay=(c, P, R)=>{
      let o=P(0, .5*ss, 0);
      if(ph>1.8&&ph<4.2){
        let q=(ph-1.8)/2.4;
        c.fillStyle='#7dffc2';
        for(let i=0; i<12; i++){
          let an=i*TAU/12+q*2, rr=R(ss*(.3+q*1.5));
          c.globalAlpha=clamp(1-q, 0, 1);
          c.beginPath();
          c.arc(o[0]+Math.cos(an)*rr, o[1]+Math.sin(an)*rr*.7, 3.2, 0, TAU);
          c.fill();
        }
      }
      if(ph>bornAt+.8){
        c.globalAlpha=clamp((ph-bornAt-.8)/.6, 0, 1);
        c.fillStyle='#d7f6ec';
        c.font='bold 22px system-ui';
        c.textAlign='center';
        c.fillText('×4', o[0], o[1]-R(ss*1.9));
      }
    };
  }
  return out;
}
function renderCatalog(t){
  mobileWorldRender=false;
  let cv=$('catalogCanvas');
  if(!cv)return;
  let cw=Math.max(1, cv.clientWidth), ch=Math.max(1, cv.clientHeight);
  if(cv.width!==cw||cv.height!==ch){
    cv.width=cw;
    cv.height=ch;
  }
  let cx=cv.getContext('2d');
  if(!catalogModel){
    cx.clearRect(0, 0, cw, ch);
    return;
  }
  let w=Math.max(1, canvas.width), h=Math.max(1, canvas.height);
  beginScene(w, h);
  let m=catalogModel, ss=catalogDemo?.originalSize??size(m);
  m.angle=catalogAngle+(catalogDemo?0: t*.18);
  let dm=catalogDemo?stepDemo(m, ss, t): null;
  let cy=.65*ss, giant=profile(m).rarity===4, reach=({
    26: 4.4, 27: 3.7, 28: 3.2, 29: 3.15
  }
)[m.species]||([23].includes(m.species)?3.6: 2.1), distance=Math.max(10, ss*8), eye=[0, cy+Math.sin(catalogPitch)*distance, Math.cos(catalogPitch)*distance], target=[0, cy, 0], ratio=cw/ch, sw=Math.min(w, h*ratio), sh=sw/ratio, z=ss*reach/(giant?Math.min(catalogZoom, 1.25): catalogZoom)*(dm?.zoom||1)/Math.min(1, ratio), vp=mul(ortho(z*w/sh, z*h/sh), view(eye, target));
  gl.uniformMatrix4fv(loc.uVP, false, vp);
  gl.uniform3fv(loc.uCam, eye);
  gl.uniform2f(loc.uFocus, 0, 0);
  gl.uniform3f(loc.uBio, 0, 0, 0);
  gl.uniform1f(loc.uDeep, 0);
  gl.uniform1f(loc.uAbyss, 0);
  gl.uniform1f(loc.uTime, t);
  if(dm&&(m.species===20||dm.scent?.length))draw(meshes.plane,0,-Math.max(24,ss*2.5),0,Math.max(100,ss*25),1,Math.max(100,ss*25),[.04,.2,.2],0,2);
  renderCreature(m, t);
  if(dm){
    for(let e of dm.extras)renderCreature(e, t);
    if(dm.grip){
      renderGrip(m, t);
      for(let v of m.extraGrips||[])renderGrip({
        ...m, gripTarget: v
      },
      t);
    }
  }
  finishScene(w, h, t, packRipples(dm?.ripples,vp,w,h),packSonarWaves(dm?.sonar,vp,w,h),packScentTrails(dm?.scent,vp,w,h,t));
  cx.clearRect(0, 0, cw, ch);
  cx.globalAlpha=dm?.camouflage??1;
  cx.drawImage(canvas, (w-sw)/2, (h-sh)/2, sw, sh, 0, 0, cw, ch);
  cx.globalAlpha=1;
  if(dm){
    let P=(x, y, z)=>{
      let X=(vp[0]*x+vp[4]*y+vp[8]*z+vp[12]+1)*w/2, Y=(1-vp[1]*x-vp[5]*y-vp[9]*z-vp[13])*h/2;
      return [(X-(w-sw)/2)*cw/sw, (Y-(h-sh)/2)*ch/sh];
    },
    R=r=>{
      let a=P(0, 0, 0), b=P(r, 0, 0);
      return Math.hypot(b[0]-a[0], b[1]-a[1]);
    };
    cx.save();
    if(dm.overlay)dm.overlay(cx, P, R, cw, ch);
    cx.restore();
    cx.save();
    cx.font='600 13px system-ui';
    cx.textAlign='right';
    cx.fillStyle='#d7f6ec';
    cx.shadowColor='#000c';
    cx.shadowBlur=5;
    cx.fillText(dm.caption, cw-14, cw<580?58:26, Math.max(100,cw-28));
    cx.restore();
  }
}
function evolutionInheritanceData(){
  const raw=(mutation||'').trim();
  const empty=!raw||/Nenhuma característica nova herdada/i.test(raw);
  const clean=raw.replace(/^Herdado do parceiro:\s*/i,'').replace(/\.$/,'');
  const genes=empty?[]:clean.split(/\s*,\s*/).filter(Boolean);
  return {raw, empty, genes};
}
function evolutionInheritanceHTML(){
  const info=evolutionInheritanceData();
  const count=info.genes.length;
  const headline=info.empty?'Sem novos traços herdados':`${count} traço${count===1?'':'s'} herdado${count===1?'':'s'}`;
  const lead=info.empty?'Nesta geração, a linhagem manteve sua base atual. Você pode moldar o filhote pelas adaptações escolhidas abaixo.':'O filhote puxou características do parceiro. Esses traços já chegam integrados à nova linhagem.';
  const chips=info.empty?'<span class="geneChip empty">Base genética estável</span>':info.genes.map(g=>`<span class="geneChip">${g}</span>`).join('');
  const badge=info.empty?'0':`+${count}`;
  const note=info.raw||'Nenhuma característica nova herdada do parceiro.';
  return `<section class="heritageCard"><div class="heritageHead"><div><div class="tag">HERANÇA GENÉTICA</div><h3>${headline}</h3></div><div class="heritageBadge">${badge}</div></div><p class="heritageLead">${lead}</p><div class="geneChips">${chips}</div><div class="heritageNote">${note}</div></section>`;
}

// Gestos com dois dedos para as prévias 3D; o toque simples continua usando os encaixes.
function bindPinchZoom(cv,onZoom,onStart,onEnd){const touches=new Map();let lastDist=0,pinching=false;
 const distance=()=>{const [a,b]=touches.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
 const stop=e=>{if(e.pointerType!=='touch')return;touches.delete(e.pointerId);if(pinching){e.stopImmediatePropagation();if(!touches.size){pinching=false;lastDist=0;onEnd?.();}}};
 cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size>=2){e.preventDefault();e.stopImmediatePropagation();cv.setPointerCapture(e.pointerId);pinching=true;lastDist=distance();onStart?.();}},true);
 cv.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinching){e.preventDefault();e.stopImmediatePropagation();const d=distance();if(d>0&&lastDist>0)onZoom(d/lastDist);lastDist=d;}},true);
 cv.addEventListener('pointerup',stop,true);cv.addEventListener('pointercancel',stop,true);cv.addEventListener('lostpointercapture',stop,true);
}
function showEvolution(){
  if(!evolutionOffers)evolutionOffers=shuffleOffers(player.g, player.species);
  else evolutionOffers=evolutionOffers.filter(([k])=>upgradeAllowed(k, player.species)&&player.g[k]<upgradeLimit(k,player.species));
  previewKey=null;
  previewMount=null;
  previewAngle=EDITOR_ANGLE;
  previewPitch=EDITOR_PITCH;
  editorZoom=1;
  editorRay=null;
  previewDrag=null;
  previewPoints=[];
  grab=null;
  placed=false;
  overlay(`<div class="tag">GERAÇÃO ${generation} · ${dna} DNA</div><h1>Uma nova vida</h1><div class="evolveLayout"><div><div class="previewWrap"><canvas id="babyPreview"></canvas><span class="tag" id="previewLabel">FILHOTE · CONSTRUÇÃO</span></div><div id="mountTools" class="buildPanel"><div class="evolveTipBar"><span>Arraste para girar</span><span>${controlMode==='mobile'?'Pinça para zoom':'Role para dar zoom'}</span><span>${controlMode==='mobile'?'Toque para encaixar':'Clique para encaixar'}</span></div><div class="previewControls" hidden><span>Zoom</span><input id="zoomModel" type="range" min="0.65" max="3.6" step="0.05" value="1"><button id="resetModel">Centralizar</button><button id="moveParts">Mover existentes</button></div><div class="mountRow" hidden><label for="rotModel">Rotação</label><input id="rotModel" type="range" min="0" max="360" value="270"></div><div class="mountRow" hidden><label for="pitchModel">Inclinação</label><input id="pitchModel" type="range" min="-80" max="80" step="1" value="80"></div><label class="mirrorToggle"><input type="checkbox" id="mirrorBox"> <span>Simetria ativada</span> <em>par espelhado · 2 DNA</em></label><small id="mountHint">Escolha um encaixe anatômico da espécie. Quando todos os encaixes forem preenchidos, as próximas melhorias aumentam apenas a velocidade. A Célula Ancestral continua sendo a mais livre para posicionar seus flagelos.</small></div><div class="evolveSectionTitle">Construção do filhote</div><p class="evolveSectionSub">Selecione uma adaptação, visualize no corpo e encaixe diretamente no modelo. ${controlMode==='mobile'?'Arraste com o dedo para girar e use dois dedos para aproximar.':'A câmera é controlada pelo mouse.'}</p>${evolutionInheritanceHTML()}<p id="previewDesc">Escolha entre três adaptações aleatórias. Cada peça instalada tem 15% de chance de mutação.</p><div class="adaptControls"><button class="primary" id="confirmAdapt" disabled>Confirmar</button><button id="reroll" ${dna<2?'disabled':''}>Rolar de novo · 1 DNA</button><button id="skip">Continuar sem gastar</button></div></div><div class="choices">${evolutionOffers.map(([k,icon,name,desc])=>`<button class="choice" data-k="${k}" ${
    player.g[k]>=upgradeLimit(k,player.species)||dna<=0?'disabled': ''
  }
  >${
    partIcon(k==='caudal'&&player.g.caudal<2?'fins': k)
  }
  <b>${
    adaptationName(k, player.g)
  }
  ${
    player.g[k]
  }
  → ${
    Math.min(upgradeLimit(k,player.species), player.g[k]+1)
  }
  ${
    k==='caudal'&&player.g.caudal===7?' · MAX': ''
  }
  </b><small>${
    adaptationDescription(k, player.g)
  }
  ${
    k==='teeth'?` Sangramento: ${Math.round(bleedChance(Math.min(geneLimit,player.g[k]+1))*100)}%.`: k==='glow'?` Alcance base: ${sonarBase(player.g[k]+1)} unidades.`: ''
  }
  </small></button>`).join('')}</div></div>`, 'evolve');
  mirror=$('mirrorBox').checked=false;
  let cv=$('babyPreview'), pos=e=>{
    let r=cv.getBoundingClientRect();
    return {
      x: (e.clientX-r.left)*cv.width/r.width, z: (e.clientY-r.top)*cv.height/r.height
    };
  };
  function choose(b){
    previewKey=b.dataset.k;
    previewMount=null;
    grab=null;
    placed=false;
    document.querySelectorAll('.choice').forEach(x=>x.classList.toggle('selected', x===b));
    let u=upgrades.find(x=>x[0]===previewKey);
    $('previewLabel').textContent='PRÉVIA · '+adaptationName(previewKey, player.g).toUpperCase();
    let auto=automaticOrgan(previewKey, player.g);
    $('mirrorBox').disabled=auto||(!mobility.includes(previewKey)&&uniqueOrgans.has(previewKey));
    if($('mirrorBox').disabled){mirror=false;$('mirrorBox').checked=false;}
    if(auto){
      previewMount=player.g[previewKey]>0?organMount(previewKey,player.g):attachmentSlots(player.species,previewKey)[0];
      placed=true;
      $('previewDesc').textContent=mobility.includes(previewKey)?adaptationDescription(previewKey, player.g): u[3]+(player.g[previewKey]>0?' · Melhoria do órgão existente, sem nova peça.': previewKey==='teeth'?' · Boca no encaixe anatômico padrão.': ' · Lanterna sobre a cabeça.');
      $('confirmAdapt').disabled=false;
    }
    else{
      $('previewDesc').textContent=adaptationDescription(previewKey,player.g);
      const free=availableAttachments(player.species,previewKey,player.g);
      if(mobility.includes(previewKey)&&free.length===1){previewMount=free[0];placed=true;$('confirmAdapt').disabled=false;}
      else $('confirmAdapt').disabled=true;
    }
  }
  function place(q){
    if(previewKey&&automaticOrgan(previewKey, player.g))return true;
    if(previewPitch<0&&!freeEditorMount(player.species,grab?.k||previewKey)){
      $('previewDesc').textContent='Vista inferior: apenas inspeção. Incline para cima ou centralize para instalar a peça.';
      return false;
    }
    let p=pickMount(q);
    if(!p){
      $('previewDesc').textContent=(grab?.k||previewKey)==='spikes'?'Toque no contorno horizontal do corpo (frente, laterais ou traseira), afastado de outros espinhos.':'Escolha um encaixe livre próprio da espécie.';
      return false;
    }
    previewMount=p;
    placed=true;
    $('confirmAdapt').disabled=!!grab;
    return true;
  }
  document.querySelectorAll('.choice').forEach(b=>{
    b.onclick=()=>choose(b);
    b.draggable=controlMode==='pc';
    b.ondragstart=e=>{
      choose(b);
      e.dataTransfer.setData('text/plain', b.dataset.k);
      e.dataTransfer.effectAllowed='copy';
    };
  }
);
  cv.ondragover=e=>{
    e.preventDefault();
    e.dataTransfer.dropEffect='copy';
    if(previewKey&&automaticOrgan(previewKey, player.g))return;
    let p=pickMount(pos(e));
    previewMount=p;
    placed=false;
    $('confirmAdapt').disabled=true;
  };
  cv.ondrop=e=>{
    e.preventDefault();
    place(pos(e));
  };
  cv.oncontextmenu=e=>e.preventDefault();
  cv.onwheel=e=>{
    e.preventDefault();
    editorZoom=clamp(editorZoom*Math.exp(-e.deltaY*.0016), .65, 3.6);
    $('zoomModel').value=editorZoom;
  };
  $('zoomModel').oninput=e=>editorZoom=+e.target.value;
  $('moveParts').onclick=()=>{
    previewKey=null;
    previewMount=null;
    placed=false;
    grab=null;
    document.querySelectorAll('.choice').forEach(x=>x.classList.remove('selected'));
    $('confirmAdapt').disabled=true;
    $('previewLabel').textContent='MOVER PEÇAS';
  };
  function setEditorPitch(p){
    previewPitch=clamp(p, MIN_EDITOR_PITCH, EDITOR_PITCH);
    $('pitchModel').value=Math.round(previewPitch*180/PI);
    $('previewLabel').textContent=previewPitch<0?'FILHOTE · INSPEÇÃO INFERIOR': previewPitch<.55?'FILHOTE · VISTA LATERAL': 'FILHOTE · VISTA SUPERIOR';
    if(previewPitch<0&&!freeEditorMount(player.species,previewKey)&&!placed&&!grab&&!automaticOrgan(previewKey, player.g)){
      previewMount=null;
      $('confirmAdapt').disabled=true;
    }
  }
  $('resetModel').onclick=()=>{
    editorZoom=1;
    previewAngle=EDITOR_ANGLE;
    setEditorPitch(EDITOR_PITCH);
    $('zoomModel').value=1;
    $('rotModel').value=270;
  };
  $('pitchModel').oninput=e=>setEditorPitch(+e.target.value*PI/180);
  cv.onpointerdown=e=>{
    if(e.button!==0&&e.button!==2)return;
    let q=pos(e), own=previewPoints.map(p=>({
      ...p, d: Math.hypot(p.x-q.x, p.z-q.z)
    }
)).sort((a, b)=>a.d-b.d)[0];
    let type='rotate';
    if(e.button===0&&own&&(previewPitch>=0||freeEditorMount(player.species,own.k))&&own.d<Math.max(13, cv.clientWidth*.025)&&!previewKey){
      grab={
        k: own.k, i: own.i
      };
      previewMount=slotsFor(player.g, own.k)[own.i];
      type='grab';
    }
    else if(e.button===0&&previewKey&&!automaticOrgan(previewKey, player.g)&&pickMount(q)){
      type='place';
      place(q);
    }
    previewDrag={
      x: e.clientX, y: e.clientY, type, moved: false
    };
    cv.setPointerCapture(e.pointerId);
  };
  cv.onpointermove=e=>{
    if(previewDrag){
      let dx=e.clientX-previewDrag.x, dy=e.clientY-previewDrag.y;
      previewDrag.x=e.clientX;
      previewDrag.y=e.clientY;
      if(previewDrag.type==='rotate'){
        previewAngle+=dx*.012;
        setEditorPitch(previewPitch+dy*.009);
        $('rotModel').value=((previewAngle*180/PI%360)+360)%360;
      }
      else {
        let p=pickMount(pos(e));
        if(p){
          previewMount=p;
          placed=true;
          if(!grab)$('confirmAdapt').disabled=false;
        }
        else if(!grab){
          previewMount=null;
          placed=false;
          $('confirmAdapt').disabled=true;
        }
      }
      return;
    }
    if(previewKey&&!placed&&!automaticOrgan(previewKey, player.g)){
      previewMount=pickMount(pos(e));
    }
  };
  cv.onpointerup=e=>{
    if(!previewDrag)return;
    let type=previewDrag.type;
    previewDrag=null;
    if(type==='grab'&&grab){
      let p=pickMount(pos(e));
      if(p){
        let arr=slotsFor(player.g, grab.k);
        let q=isModularSwim(player.species,grab.k)?freeCellMount(p):cleanMount(grab.k, p);
        if(['caudal', 'fins'].includes(grab.k)&&arr.length===2&&Math.sin(q.phi)*Math.sin(arr[1-grab.i].phi)>0)q.phi=(TAU-q.phi)%TAU;
        arr[grab.i]=q;
        player.g.mounts={
          ...(player.g.mounts||{
          }
), [grab.k]: arr
        };
      }
      grab=null;
      previewMount=null;
      placed=false;
    }
    if(type==='place'&&!place(pos(e))){
      previewMount=null;
      placed=false;
      $('confirmAdapt').disabled=true;
    }
  };
  cv.onpointercancel=()=>{
    previewDrag=null;
    grab=null;
    if(!placed)previewMount=null;
  };
  bindPinchZoom(cv,f=>{editorZoom=clamp(editorZoom*f,.65,3.6);$('zoomModel').value=editorZoom;},()=>{previewDrag=null;grab=null;if(previewKey&&!automaticOrgan(previewKey,player.g)){previewMount=null;placed=false;$('confirmAdapt').disabled=true;}});
  $('rotModel').oninput=e=>previewAngle=+e.target.value*PI/180;
  $('mirrorBox').onchange=e=>mirror=e.target.checked;
  $('reroll').onclick=()=>{
    if(dna>=2){
      dna--;
      evolutionOffers=null;
      showEvolution();
      updateHUD();
    }
  };
  $('confirmAdapt').onclick=()=>{
    let k=previewKey;
    if(!k||!upgradeAllowed(k, player.species)||dna<1||player.g[k]>=upgradeLimit(k,player.species))return;
    let sp=spatial.has(k);
    if(sp&&!automaticOrgan(k, player.g)&&!(previewMount&&placed&&validEditorMount(k, previewMount)))return;
    let twin=sp&&wantsTwin(), m0=previewMount;
    addPart(player.g, k, sp?m0: undefined);
    dna--;
    if(twin){
      addPart(player.g, k, {
        t: m0.t, phi: (TAU-m0.phi)%TAU
      }
);
      dna--;
    }
    normalizeGenomeMounts(player.species,player.g);
    evolutionOffers=null;
    let oldMax=maxHP(player), results=[rollMutation(player.g)];
    if(twin)results.push(rollMutation(player.g));
    player.hp+=maxHP(player)-oldMax;
    results=results.filter(Boolean);
    if(results.length){
      let mutationResult=results.join(' · ');
      overlay(`<div class="tag">ALTERAÇÃO GENÉTICA</div><h1>MUTAÇÃO</h1><div class="mut">${mutationResult}</div><button class="primary" id="mutationNext">Continuar</button>`, 'mutation');
      $('mutationNext').onclick=()=>dna>0?showEvolution(): resume();
    }
    else if(dna>0)showEvolution();
    else resume();
    updateHUD();
  };
  $('skip').onclick=resume;
}

function showPause(){
  overlay(`<div class="menuHead"><div><div class="tag">OCEANO EM REPOUSO</div><h1>Jogo pausado</h1><p>Geração ${generation} · ${speciesNames[player.species]} · ${dna} DNA</p></div></div><div class="menuNav"><button class="primary" id="continue"><b>Continuar</b><small>Retornar ao oceano</small></button>${dna>0?'<button id="menuDNA"><b>Evoluir</b><small>Usar DNA disponível</small></button>':''}<button id="pauseCatalog"><b>Bestiário</b><small>Consultar espécies e atributos</small></button><button id="pauseOptions"><b>Opções e controles</b><small>Comandos e instruções</small></button><button id="pauseMain"><b>Menu principal</b><small>A partida permanece pausada</small></button>${controlModeHTML()}</div><div class="menuFooter">${mobs.filter(n=>n.hp>0).length} CRIATURAS VIVAS · ${eco.births} NASCIMENTOS · ${eco.mutations} MUTAÇÕES · ${eco.killed+eco.starved} MORTES</div>`, 'pause');
  $('continue').onclick=resume;
  if(dna>0)$('menuDNA').onclick=showEvolution;
  $('pauseCatalog').onclick=()=>showBestiary('pause');
  $('pauseOptions').onclick=()=>showOptions('pause');
  $('pauseMain').onclick=showMain;
  bindControlMode(showPause);
}
function togglePause(){
  if(mode==='play')showPause();
  else if(mode==='pause')resume();
  else if(mode==='bestiary'){
    bestiaryReturn==='pause'?showPause(): showMain();
  }
  else if(mode==='options')$('menuBack')?.click();
  else if(mode==='start')showMain();
}
$('menuBtn').onclick=togglePause;
window.addEventListener('keydown', e=>{
  let k=e.key.toLowerCase();
  if(!paused&&!court&&!dead&&[' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))e.preventDefault();
  if(e.target?.matches?.('input, textarea, select, [contenteditable=true]')&&k!=='escape')return;
  if(k==='escape'&&!e.repeat){
    togglePause();
    return;
  }
  if(k==='m'&&!e.repeat){
    ambOn=!ambOn;
    syncAmbience();
  }
  if(paused||court||dead)return;
  keys.add(k);
  if(k==='e'&&!e.repeat)mateRequest=true;
  if(['q', 'r', 'f'].includes(k)&&!e.repeat)interact(k, e.shiftKey);
  if(k==='g'&&!e.repeat&&dna>0){
    showEvolution();
    return;
  }
  if(k===' '&&!e.repeat)attackRequest=true;
}
);
window.addEventListener('keyup', e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', ()=>{
  keys.clear();
  pointer.down=false;pointer.active=false;resetMobileInput();
}
);
canvas.addEventListener('contextmenu', e=>e.preventDefault());
canvas.addEventListener('pointerdown', e=>{
  if(controlMode==='mobile'||paused||court||dead)return;
  if(e.button===2){
    e.preventDefault();
    if(!useRight(player, e.shiftKey)){
      if(player.species===3&&!player.g.hardShell)say('Nenhuma habilidade secundária adquirida.');
    }
    return;
  }
  if(e.button!==0)return;
  setPointer(e);
  boostRequest=true;
}
);
canvas.addEventListener('pointermove', e=>{
  if(controlMode==='pc'&&!paused&&!court&&!dead)setPointer(e);
}
);
canvas.addEventListener('pointerleave', ()=>pointer.active=false);
function setPointer(e){
  let r=canvas.getBoundingClientRect();
  pointer.x=(e.clientX-r.left)/r.width;
  pointer.y=(e.clientY-r.top)/r.height;
  pointer.active=true;
}
bindMobileControls();
init();
showMain();
let hudTime=0, lastMobileRender=-Infinity, previousRenderMode=null;
// ===== Main game loop =====

