
'use strict';
// Versão única para o título, HUD e menus.
const GAME_VERSION='1.5.0';
document.title='AQUATICA — Protótipo '+GAME_VERSION;
document.querySelector('#hud .brand').textContent='AQUATICA / '+GAME_VERSION;
const $=x=>document.getElementById(x), canvas=$('game'), gl=canvas.getContext('webgl', {
  antialias: true, alpha: false
}
);
if(!gl){
  $('modal').innerHTML='<h1>WebGL indisponível</h1><p>Abra este arquivo em um navegador com aceleração gráfica habilitada.</p>';
  throw Error('WebGL indisponível');
}
// ===== Core setup & utilities =====
const PI=Math.PI, TAU=PI*2, rand=(a, b)=>a+Math.random()*(b-a), clamp=(v, a, b)=>Math.max(a, Math.min(b, v)), dist=(a, b)=>Math.hypot(a.x-b.x, a.z-b.z), mix=(a, b, t)=>a+(b-a)*t;
// 1.2.0 — game feel: exponential damping, independent of display refresh.
const damp=(a,b,rate,dt)=>mix(a,b,-Math.expm1(-rate*dt));
const smooth01=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
// Seleção estável em uma passagem: preserva o primeiro candidato em caso de empate.
function bestBy(items,accept,score){
  let best, bestScore=Infinity;
  for(const item of items){
    if(!accept(item))continue;
    const value=score(item);
    if(best===undefined||value<bestScore){best=item;bestScore=value;}
  }
  return best;
}
const W=225, CAP=130, food=[], mobs=[], particles=[], carcasses=[], patches=[], reef=[], pulses=[], keys=new Set();
let damageText=[], player, generation=1, dna=0, paused=true, mode='start', sim=0, last=0, uid=0, noticeTime=0, cam={
  x: 0, z: 0, zoom: 8
},
pointer={
  down: false, x: .5, y: .5, active: false
},
dead=false, mutation='', attackRequest=false, mateRequest=false, court=null, previewKey=null, previewClock=0, boostRequest=false;
const dying=[];
let deathScene=null;
const DEATH_LENGTH=5.5;

