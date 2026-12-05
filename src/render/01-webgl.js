// ── 01 · WebGL: shaders e malhas ─────────────────────────────────────────
function shader(type, src){
  const s=gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if(!gl.getShaderParameter(s, gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  return s;
}
const vs=`attribute vec3 aPos,aNormal;uniform mat4 uVP,uModel;uniform vec3 uScale;uniform vec4 uSp1,uSp2,uSp3;varying vec3 vN,vW,vSkin;void main(){vSkin=aPos;vec4 p=uModel*vec4(aPos,1.);if(uSp2.w>.5){float ca=cos(uSp1.z),sa=sin(uSp1.z);vec2 d=p.xz-uSp1.xy;float lx=ca*d.x-sa*d.y,lz=sa*d.x+ca*d.y;float zr=max(0.,(.3*uSp1.w-lz)/max(uSp1.w,.01));float k=clamp(zr/2.6,0.,1.);float wv=pow(k,1.4)*uSp2.y*sin(uSp2.x-1.7*zr);float bd=uSp2.z*zr*zr/5.2,lw=pow(k,1.2)*uSp3.y*sin(uSp3.x-2.3*zr);lx+=uSp1.w*(wv+bd+lw);lz+=uSp3.z;p.x=uSp1.x+ca*lx+sa*lz;p.z=uSp1.y-sa*lx+ca*lz;}vW=p.xyz;vN=normalize(mat3(uModel)*(aNormal/max(uScale*uScale,vec3(.0001))));gl_Position=uVP*p;}`;
const fs=`precision highp float;varying vec3 vN,vW,vSkin;uniform vec3 uColor,uCam;uniform float uMode,uTime;uniform vec2 uFocus;uniform vec3 uBio;uniform float uGhost,uDeep,uAbyss,uAbyssLayer,uMobile;uniform vec4 uToothPaint[8];uniform float uToothCount;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){if(uMobile>.5)return .67*noise(p)+.33*noise(p*2.07);return .55*noise(p)+.27*noise(p*2.07)+.12*noise(p*4.2)+.06*noise(p*8.4);}
float caustic(vec2 p,float t){vec2 q=p*.39+vec2(sin(p.y*.22+t*.48),cos(p.x*.19-t*.42))*.73;float a=sin(q.x*2.3+sin(q.y*2.1+t*.7)*1.7);float b=sin(q.y*2.4+sin(q.x*2.0-t*.62)*1.5);return pow(1.-abs(a*b),13.);}
void main(){vec3 n=normalize(vN),L=normalize(vec3(-.48,.85,.28)),V=normalize(uCam-vW);float diff=max(dot(n,L),0.),rim=pow(1.-max(dot(n,V),0.),2.5),spec=pow(max(dot(n,normalize(L+V)),0.),27.);float d=length(vW.xz-uFocus),depth=max(0.,-vW.y);float t=uTime;vec2 p=vW.xz;float cst=caustic(p,t);float cloudy=fbm(p*.048+vec2(t*.013,-t*.009));vec3 water=mix(vec3(.004,.022,.034),vec3(.013,.064,.066),cloudy);vec3 c=uColor*(.38+.63*diff)+rim*vec3(.045,.14,.17)+spec*vec3(.36,.52,.56);
if(uMode>1.5&&uMode<2.5){float relief=fbm(p*.12),fine=uMobile>.5?.5:fbm(p*.92);float rip=.5+.5*sin(p.x*.79+p.y*.37+relief*7.);vec3 sand=mix(vec3(.03,.06,.06),vec3(.09,.15,.12),relief);sand*=.72+.22*rip+.18*fine;float patches=smoothstep(.49,.70,fbm(p*.055+4.));c=mix(sand,vec3(.028,.071,.068),patches*.7);c+=vec3(.03,.10,.09)*cst*(.35+cloudy*.65);c=mix(c,water,.74);}
else if(uMode>.5&&uMode<1.5){c=uColor*(.76+.27*diff)+rim*uColor*.15;}
else {if(max(uColor.r,max(uColor.g,uColor.b))<.035)c=uColor*(.55+.35*diff)+spec*vec3(.035,.045,.05);float mottling=fbm(p*2.7+vW.y*.71);c*=.76+.39*mottling;float scales=uMobile>.5?0.:sin(p.x*42.+sin(p.y*23.)*1.1)*sin(p.y*36.+vW.y*26.);c*=1.+.065*scales;c+=spec*vec3(.12,.20,.23)*smoothstep(.035,.15,max(uColor.r,max(uColor.g,uColor.b)));c+=vec3(.035,.09,.09)*cst*diff;}
// The Megalodon has permanent scar tissue in its actual skin.
if(uMode>2.5&&uMode<3.5){float x=vSkin.x,y=vSkin.y,z=vSkin.z;float scars=0.;for(int i=0;i<3;i++){float j=float(i);float center=-.20+j*.12+.16*y+.025*sin(y*15.+j);float mark=(1.-smoothstep(.012,.028,abs(z-center)))*smoothstep(.04,.24,y)*(1.-smoothstep(.66,.88,y));scars=max(scars,mark);}float slash=(1.-smoothstep(.012,.026,abs(z-.32+.32*y+.03*sin(y*19.))))*smoothstep(-.25,.02,y)*(1.-smoothstep(.36,.61,y));scars=max(scars,slash);c=mix(c,vec3(.36,.23,.23)*(.55+.45*diff),scars*.87);c*=mix(.86,1.12,smoothstep(-.55,.35,-y));}
if(uMode>3.5&&uMode<4.5){float h=length(vSkin);vec3 q=vSkin*(uMobile>.5?26.:40.);vec3 fq=fract(q+vec3(.5*step(.5,fract(q.y*.5)),0.,.5*step(.5,fract(q.x*.5))))-.5;float dots=1.-smoothstep(.20,.36,length(fq));vec3 lt=clamp(uColor*1.9+vec3(.08,.06,.02),0.,1.);c=mix(c,lt*(.55+.55*diff)+spec*vec3(.10,.09,.07),dots*.7*smoothstep(.93,1.02,h));c*=mix(.46,1.10,smoothstep(.90,1.07,h));}
// Anatomical skin coordinates: only the selected head mesh receives the mouth.
if(uToothCount>.5){vec4 p=uToothPaint[0],sty=uToothPaint[1],ani=uToothPaint[2];
float az=atan(vSkin.x,vSkin.z-p.w);float delta=atan(sin(az-p.x),cos(az-p.x));float u=delta/max(p.y,.01);float edge=clamp(1.-u*u,0.,1.);float taper=pow(edge,sty.w);float line=p.z+sty.z*u*u;float opening=sty.x*taper;float yy=vSkin.y-line;float mask=(1.-smoothstep(.92,1.,abs(u)));float aa=.014;float lip=(1.-smoothstep(opening+.018,opening+.038,abs(yy)))*mask;float inside=(1.-smoothstep(opening,opening+aa,abs(yy)))*mask;c=mix(c,c*.55,lip*.66);c=mix(c,vec3(.033,.012,.018)*(.72+.28*diff),inside*.98);
float pos=(u*.5+.5)*sty.y;float tu=1.-abs(fract(pos)*2.-1.);float tl=1.-abs(fract(pos+.5)*2.-1.);float toothT=pow(tu,ani.x);float toothB=pow(tl,ani.x);float top=smoothstep(opening*(.94-ani.y*toothT)-aa,opening*(.94-ani.y*toothT)+aa,yy);float bot=1.-smoothstep(-opening*(.94-ani.z*toothB)-aa,-opening*(.94-ani.z*toothB)+aa,yy);float teeth=max(top,bot)*inside*smoothstep(.08,.35,edge)*smoothstep(.032,.074,sty.x);vec3 ivory=mix(vec3(.81,.76,.62),vec3(.96,.94,.84),ani.w);c=mix(c,ivory*(.68+.32*diff),teeth);}
float fog=1.-exp(-depth*mix(.13,.025,uAbyss)-d*mix(.095+.055*uDeep,.020,uAbyss)-pow(d*.018,2.)*(1.-uAbyss*.8));c=mix(c,water,min(mix(.985,.66,uAbyss),fog));c*=1.-uDeep*(.30+.32*smoothstep(1.,10.,d));c=mix(c,c*.42,uAbyss);c=mix(c,water*.39,uAbyss*uAbyssLayer*.35);float glow=uBio.z*exp(-length(vW.xz-uBio.xy)*(.48/(1.+uBio.z*.22))-depth*.24);c+=vec3(.025,.25,.42)*glow;if(uGhost>.5){if(hash(floor(gl_FragCoord.xy))<.57)discard;c=mix(c,vec3(.12,.52,.66),.55);}gl_FragColor=vec4(c*(.92+.08*sin(t*.7+sin(t*2.9)*2.)),clamp(max(depth*.045,d*.045),0.,1.));}`;
const pr=gl.createProgram();
gl.attachShader(pr, shader(gl.VERTEX_SHADER, vs));
gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, fs));
gl.linkProgram(pr);
if(!gl.getProgramParameter(pr, gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
gl.useProgram(pr);
const loc={
};
for(const k of ['uVP', 'uModel', 'uScale', 'uColor', 'uCam', 'uMode', 'uTime', 'uFocus', 'uBio', 'uGhost', 'uDeep', 'uAbyss', 'uAbyssLayer', 'uMobile', 'uToothCount', 'uSp1', 'uSp2', 'uSp3'])loc[k]=gl.getUniformLocation(pr, k);
loc.uToothPaint=gl.getUniformLocation(pr, 'uToothPaint[0]');
const pos=gl.getAttribLocation(pr, 'aPos'), normal=gl.getAttribLocation(pr, 'aNormal');
gl.enableVertexAttribArray(pos);
gl.enableVertexAttribArray(normal);
gl.enable(gl.DEPTH_TEST);
gl.clearColor(.004, .02, .03, 1);
function mesh(v, n, idx){
  const vb=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  const data=[];
  for(let i=0; i<v.length; i+=3)data.push(...v.slice(i, i+3), ...n.slice(i, i+3));
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const ib=gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  return{
    vb, ib, count: idx.length
  };
}
function sphere(rows=10, cols=16){
  let v=[], n=[], ix=[];
  for(let i=0; i<=rows; i++){
    let t=i/rows*PI;
    for(let j=0; j<=cols; j++){
      let p=j/cols*TAU, x=Math.sin(t)*Math.cos(p), y=Math.cos(t), z=Math.sin(t)*Math.sin(p);
      v.push(x, y, z);
      n.push(x, y, z);
    }
  }
  for(let i=0; i<rows; i++)for(let j=0; j<cols; j++){
    let a=i*(cols+1)+j, b=a+cols+1;
    ix.push(a, b, a+1, b, b+1, a+1);
  }
  return mesh(v, n, ix);
}
function cone(){
  let v=[], n=[], ix=[];
  for(let i=0; i<13; i++){
    let t=i/12*TAU, x=Math.cos(t), z=Math.sin(t);
    v.push(x, -.5, z, 0, .5, 0);
    n.push(x, .7, z, x, .7, z);
    if(i<12)ix.push(i*2, i*2+1, i*2+2);
  }
  return mesh(v, n, ix);
}
function ring(){
  let v=[], n=[], ix=[];
  for(let i=0; i<=40; i++){
    let t=i/40*TAU;
    for(let r of [.94, 1]){
      v.push(Math.cos(t)*r, 0, Math.sin(t)*r);
      n.push(0, 1, 0);
    }
    if(i<40){
      let a=i*2;
      ix.push(a, a+1, a+2, a+1, a+3, a+2);
    }
  }
  return mesh(v, n, ix);
}
function fishMesh(){
  let v=[], n=[], ix=[];
  for(let i=0; i<=24; i++){
    let z=-1+2*i/24, q=(z+1)/2, r=Math.pow(Math.sin(PI*q), .82)*(.28+1.05*q)+.003;
    for(let j=0; j<=24; j++){
      let a=j/24*TAU;
      v.push(Math.cos(a)*r, Math.sin(a)*r, z);
      n.push(Math.cos(a), Math.sin(a), -.35*Math.cos(PI*q));
    }
  }
  for(let i=0; i<24; i++)for(let j=0; j<24; j++){
    let a=i*25+j, b=a+25;
    ix.push(a, b, a+1, b, b+1, a+1);
  }
  return mesh(v, n, ix);
}
function finMesh(){
  let v=[], n=[], ix=[], U=12, V=8;
  for(let i=0; i<=U; i++){
    let f=i/U, w=(.65+.35*Math.sin(Math.PI*f))*Math.pow(1-f, .65), sweep=-.76*f*f;
    for(let j=0; j<=V; j++){
      let q=j/V*2-1;
      v.push(f, .14*Math.sin(Math.PI*f)*Math.cos(q*Math.PI/2), sweep+q*w);
      n.push(0, 1, 0);
    }
  }
  for(let i=0; i<U; i++)for(let j=0; j<V; j++){
    let a=i*(V+1)+j, b=a+V+1;
    ix.push(a, b, a+1, b, b+1, a+1, a, a+1, b, b, a+1, b+1);
  }
  return mesh(v, n, ix);
}
function tailMesh(){
  // Cauda integrada: raiz fina (nasce dentro do corpo), pescoço lenticular que se abre em leque bifurcado.
  let v=[], n=[], ix=[], U=18, V=14, N=(U+1)*(V+1);
  for(let layer=0; layer<2; layer++){
    let sg=layer?-1:1;
    for(let i=0; i<=U; i++){
      let f=i/U;
      for(let j=0; j<=V; j++){
        let q=j/V*2-1, aq=Math.abs(q);
        let w=(.10+.90*Math.pow(f, 1.7))*q, edge=.44+.55*Math.pow(aq, 1.5);
        let round=Math.sqrt(Math.max(0, 1-q*q));
        let thick=(.06+.62*Math.pow(Math.max(0, 1-f/.5), 2))*round*(1-.7*f);
        let camber=.10*Math.sin(Math.PI*f)*Math.cos(q*Math.PI/2);
        v.push(w, camber+sg*thick, -f*edge);
        n.push(0, sg, 0);
      }
    }
  }
  for(let layer=0; layer<2; layer++)for(let i=0; i<U; i++)for(let j=0; j<V; j++){
    let a=layer*N+i*(V+1)+j, b=a+V+1;
    ix.push(a, b, a+1, b, b+1, a+1, a, a+1, b, b, a+1, b+1);
  }
  return mesh(v, n, ix);
}
function bellMesh(){
  let v=[], n=[], ix=[];
  for(let i=0; i<=16; i++){
    let th=i/16*PI*.57;
    for(let j=0; j<=32; j++){
      let a=j/32*TAU;
      v.push(Math.sin(th)*Math.cos(a), Math.cos(th), Math.sin(th)*Math.sin(a));
      n.push(Math.sin(th)*Math.cos(a), Math.cos(th), Math.sin(th)*Math.sin(a));
    }
  }
  for(let i=0; i<16; i++)for(let j=0; j<32; j++){
    let a=i*33+j, b=a+33;
    ix.push(a, b, a+1, b, b+1, a+1);
  }
  return mesh(v, n, ix);
}
function organicFish(kind=0,rows=38,cols=36){
  let v=[], n=[], ix=[];
  for(let i=0; i<=rows; i++){
    let q=i/rows, z=q*2-1;
    let r=Math.pow(Math.sin(PI*q), .68)*(.37+.91*q);
    if(kind===1)r*=.94+.18*Math.sin(q*PI);
    if(kind===2)r=Math.pow(Math.sin(PI*q), .43)*(.82+.12*q);
    for(let j=0; j<=cols; j++){
      let a=j/cols*TAU;
      let x=Math.cos(a)*r, y=Math.sin(a)*r*(.87+.13*Math.sin(PI*q));
      v.push(x, y, z);
      n.push(Math.cos(a), Math.sin(a), -.45*Math.cos(PI*q));
    }
  }
  for(let i=0; i<rows; i++)for(let j=0; j<cols; j++){
    let a=i*(cols+1)+j, b=a+cols+1;
    ix.push(a, b, a+1, b, b+1, a+1);
  }
  return mesh(v, n, ix);
}
function organicAppendage(kind){
  let v=[], n=[], ix=[], rows=14, cols=14;
  for(let i=0; i<=rows; i++){
    let u=i/rows, rad=Math.pow(1-u, .77)*(.85+.15*Math.sin(u*PI))+.004;
    for(let j=0; j<=cols; j++){
      let a=j/cols*TAU;
      let x=Math.cos(a)*rad, y=Math.sin(a)*rad;
      v.push(x*(kind==='beak'?1.0: .74)+.28*u*u, y*(kind==='beak'?.45: .74)-.18*u*u, u);
      n.push(Math.cos(a), Math.sin(a), .35);
    }
  }
  for(let i=0; i<rows; i++)for(let j=0; j<cols; j++){
    let a=i*(cols+1)+j, b=a+cols+1;
    ix.push(a, b, a+1, b, b+1, a+1);
  }
  return mesh(v, n, ix);
}
function webFin(){
  let v=[], n=[], ix=[];
  for(let i=0; i<=12; i++){
    let u=i/12;
    for(let j=0; j<=8; j++){
      let q=j/8*2-1;
      let width=Math.sin(PI*(.12+.88*u))*.82;
      v.push(q*width, -.17*u*u+.12*Math.cos(q*PI/2)*Math.sin(u*PI), u);
      n.push(0, 1, 0);
    }
  }
  for(let i=0; i<12; i++)for(let j=0; j<8; j++){
    let a=i*9+j, b=a+9;
    ix.push(a, b, a+1, b, b+1, a+1);
  }
  return mesh(v, n, ix);
}
function sharkTail(){
  return mesh([0, 0, 0, 0, 1.0, -.76, 0, .36, -.58, 0, 0, -.32, 0, -.29, -.50, 0, -.66, -.80], [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
}
function fleshMesh(){
  let v=[], n=[], ix=[], rows=7, cols=11;
  for(let i=0; i<=rows; i++){
    let q=i/rows*PI;
    for(let j=0; j<=cols; j++){
      let a=j/cols*TAU, r=1+Math.sin(a*3+q*4)*.19+Math.cos(a*5-q*2)*.12, xx=Math.sin(q)*Math.cos(a), yy=Math.cos(q), zz=Math.sin(q)*Math.sin(a);
      v.push(xx*r, yy*r, zz*r);
      n.push(xx, yy, zz);
    }
  }
  for(let i=0; i<rows; i++)for(let j=0; j<cols; j++){
    let a=i*(cols+1)+j, b=a+cols+1;
    ix.push(a, b, a+1, b, b+1, a+1);
  }
  return mesh(v, n, ix);
}
const meshes={
  flesh: fleshMesh(), sharkTail: sharkTail(), horn: organicAppendage('horn'), beak: organicAppendage('beak'), webfin: webFin(), organic: organicFish(), shark: organicFish(1), puffer: organicFish(2), tail: tailMesh(), bell: bellMesh(), fish: fishMesh(), fin: finMesh(), ball: sphere(18, 28), small: sphere(5, 8), cone: cone(), ring: ring(), plane: mesh([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 1, 2, 0, 2, 3])
};
const mobileLowMeshes=new Map([[meshes.ball,sphere(9,14)],[meshes.organic,organicFish(0,18,18)],[meshes.shark,organicFish(1,20,18)],[meshes.puffer,organicFish(2,18,18)]]);
let mobileWorldRender=false,mobilePixelsPerUnit=0;
function mul(a, b){
  let o=new Float32Array(16);
  for(let c=0; c<4; c++)for(let r=0; r<4; r++)for(let k=0; k<4; k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];
  return o;
}
function model(x, y, z, sx, sy, sz, ang=0, tilt=0){
  let c=Math.cos(ang), s=Math.sin(ang), t=Math.cos(tilt), u=Math.sin(tilt);
  return new Float32Array([c*sx, 0, -s*sx, 0, s*u*sy, t*sy, c*u*sy, 0, s*t*sz, -u*sz, c*t*sz, 0, x, y, z, 1]);
}
function norm(v){
  let l=Math.hypot(...v)||1;
  return v.map(x=>x/l);
}
function cross(a, b){
  return[a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
}
function dot(a, b){
  return a.reduce((s, x, i)=>s+x*b[i], 0);
}
function view(eye, target){
  let z=norm(eye.map((v, i)=>v-target[i])), x=norm(cross([0, 1, 0], z)), y=cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
const post=gl.createProgram();
gl.attachShader(post, shader(gl.VERTEX_SHADER, `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`));
gl.attachShader(post, shader(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 uv;uniform sampler2D scene;uniform vec2 pixel;uniform float time;uniform float dive;uniform float mobile;uniform vec4 rip[6];uniform vec2 ripDir[6];uniform vec4 sn[8];uniform vec2 snB[8];uniform vec4 sm[4];uniform vec4 smStyle[4];uniform vec2 smTip[4];
float wkCaustic(vec2 p,float t){vec2 q=p*.39+vec2(sin(p.y*.22+t*.48),cos(p.x*.19-t*.42))*.73;float a=sin(q.x*2.3+sin(q.y*2.1+t*.7)*1.7);float b=sin(q.y*2.4+sin(q.x*2.0-t*.62)*1.5);return pow(1.-abs(a*b),9.);}
vec3 wkAdd=vec3(0.0);
vec4 wkSmoke=vec4(0.0);
vec2 waterPush(vec2 coord){
  wkAdd=vec3(0.0);
  wkSmoke=vec4(0.0);
  vec2 asp=vec2(pixel.y/pixel.x,1.0);
  vec2 offs=vec2(0.0);
  float arcs=0.0;
  float live=0.0;
  float sl=0.0;
  float si=0.0;
  for(int j=0;j<8;j++){
    vec4 sp=sn[j];
    if(sp.z<=0.0)continue;
    live=1.0;
    vec2 d=(uv-sp.xy)*asp;
    vec2 dn=d;
    d.y*=snB[j].x;
    float s=length(d);
    float R=sp.z;
    float age=clamp(sp.w,0.0,1.0);
    float ang=atan(d.y,d.x);
    float wob=1.0+0.045*sin(ang*5.0+time*1.1+float(j)*2.1)+0.03*sin(ang*9.0-time*1.6+float(j));
    float e=1.0-(1.0-age)*(1.0-age)*(1.0-age);
    float rad=R*(0.05+0.95*e)*wob;
    float k=s-rad;
    float kk=k/R;
    float front=exp(-(kk*kk)/0.0016);
    float back=exp(-(kk*kk)/0.030)*(1.0-smoothstep(-0.02,0.03,kk));
    float env=front*0.8+back;
    float osc=cos(kk*52.0-age*3.0);
    float fade=smoothstep(0.0,0.10,age)*(1.0-smoothstep(0.35,1.0,age));
    float amp=clamp(R*0.020,0.0018,0.0055);
    offs+=normalize(dn+vec2(0.00001))/asp*amp*osc*env*fade*snB[j].y;
    sl+=osc*env*fade*snB[j].y;
    float inside=(1.0-smoothstep(rad*0.35,rad,s))*fade;
    si+=inside*0.35*step(0.9,snB[j].y);
    offs+=vec2(sin(uv.y*60.0+time*1.4),cos(uv.x*52.0-time*1.2))*0.0009*inside*step(0.9,snB[j].y);
  }
  for(int i=0;i<6;i++){
    vec4 rp=rip[i];
    if(rp.z<=0.0)continue;
    live=1.0;
    vec2 d=(uv-rp.xy)*asp;
    float R=rp.z;
    float age=clamp(rp.w,0.0,1.0);
    vec2 dir=normalize(ripDir[i]);
    float s=length(d);
    float behind=dot(d,-dir)/max(s,0.0001);
    float fan=smoothstep(mix(0.45,-0.10,age),mix(0.85,0.40,age),behind);
    float vis=smoothstep(0.0,0.14,age)*(1.0-smoothstep(0.42,1.0,age));
    float rad=R*(0.20+1.15*age);
    float lw=clamp(R*0.06,0.004,0.011)*(1.0+0.9*age);
    float x1=(s-rad)/lw;
    float x2=(s-rad+R*0.30)/lw;
    float ln=(exp(-x1*x1)+0.4*exp(-x2*x2))*fan*vis;
    arcs+=ln;
    offs-=(d/max(s,0.0001))/asp*(clamp(R*0.025,0.0015,0.005)*ln);
  }
  // Continuous scent ribbons: one field per bleeding creature, not particles.
  float smk=0.0;
  for(int m=0;m<4;m++){
    vec4 sq=sm[m], st=smStyle[m];
    if(st.x<=0.0||st.y<=0.0)continue;
    vec2 origin=sq.xy*asp, axis=(sq.zw-sq.xy)*asp;
    float len=length(axis);
    if(len<0.0005)continue;
    live=1.0;
    vec2 forward=axis/len, side=vec2(-forward.y,forward.x);
    vec2 d=uv*asp-origin;
    float along=dot(d,forward), u=along/len;
    if(u< -0.025||u>1.02||abs(dot(d,side))>st.x*7.0)continue;
    float v=clamp(u,0.0,1.0);
    float seed=st.z;
    float wave=sin(v*7.0-time*1.4+seed)*0.58+sin(v*15.0-time*2.1+seed)*0.25;
    float width=st.x*(0.72+0.6*sin(v*3.14159));
    float bend=wave*st.x*sin(v*3.14159);
    // A geometria não é reescalada: só o final se curva junto ao focinho.
    float cutoff=clamp(st.w,0.0,1.0);
    float feather=clamp(st.x*1.8/len,0.015,0.35);
    float nearNose=smTip[m].y*smoothstep(cutoff-max(feather*2.2,0.045),cutoff,u);
    bend=mix(bend,smTip[m].x,nearNose);
    float lateral=dot(d,side)-bend;
    float noseFeather=mix(feather,feather*0.35,smTip[m].y);
    float mask=smoothstep(-0.025,0.06,u)*(1.0-smoothstep(cutoff-noseFeather,cutoff+noseFeather*0.25,u));
    mask*=smoothstep(0.0,feather,cutoff);
    float crossflow=lateral/max(width,0.0005);
    float edge=exp(-crossflow*crossflow*2.2);
    float current=0.82+0.18*sin(v*24.0-time*3.0+crossflow*2.0+seed);
    float thread=(crossflow-0.22*sin(v*18.0-time*2.5+seed))*2.4;
    float filament=exp(-thread*thread);
    smk+=mask*(edge*0.73+filament*0.27)*current*st.y*(1.0-0.24*v);
  }
  if(live<0.5)return coord;
  arcs=min(arcs,1.2);
  float seaHere=smoothstep(0.5,0.85,texture2D(scene,coord).a);
  if(seaHere<=0.0)return coord;
  wkSmoke=vec4(mix(vec3(0.46,0.02,0.05),vec3(0.80,0.08,0.10),clamp(smk-0.35,0.0,1.0)),clamp(smk,0.0,1.0)*0.66*seaHere);
  vec2 shifted=clamp(coord+offs,vec2(0.002),vec2(0.998));
  float sea=seaHere*smoothstep(0.5,0.85,texture2D(scene,shifted).a);
  float cs=wkCaustic((coord*asp+offs*asp*10.0)*38.0,mod(time,64.0)*1.6);
  wkAdd=vec3(0.018,0.055,0.055)*arcs*(0.65+1.2*cs)*seaHere;
  wkAdd+=(vec3(0.026,0.036,0.034)*sl*(0.6+0.8*cs)+vec3(0.020,0.030,0.028)*si*cs)*seaHere;
  return mix(coord,shifted,sea);
}
void main(){vec2 delta=uv-vec2(.5,.52);float radial=length(delta);vec2 q=clamp(uv-delta*dive*.035+delta*dive*.014*sin(radial*24.-time*3.),vec2(.002),vec2(.998))+vec2(sin(uv.y*18.+time*.8),cos(uv.x*16.-time*.7))*.0018;if(mobile>.5){q=waterPush(clamp(uv-delta*dive*.025,vec2(.002),vec2(.998)));vec3 o=texture2D(scene,q).rgb+wkAdd;o=mix(o,wkSmoke.rgb,wkSmoke.a);float vg=1.-smoothstep(.28,.85,radial);o*=.42+.58*vg;o=mix(o,vec3(dot(o,vec3(.3,.5,.2))),.18);o=mix(o,o*vec3(.49,.83,1.05)+vec3(.004,.035,.052),dive*.56);o+=vec3(.01,.055,.067)*dive*pow(max(0.,1.-radial),2.);gl_FragColor=vec4(o,1.);return;}q=waterPush(q);vec4 a=texture2D(scene,q);float blur=smoothstep(.15,.9,a.a);vec3 c=a.rgb;if(blur>0.0){vec2 r=pixel*(.35+blur*5.);c=a.rgb*.28;c+=texture2D(scene,q+r*vec2(1,0)).rgb*.12;c+=texture2D(scene,q-r*vec2(1,0)).rgb*.12;c+=texture2D(scene,q+r*vec2(0,1)).rgb*.12;c+=texture2D(scene,q-r*vec2(0,1)).rgb*.12;c+=texture2D(scene,q+r).rgb*.06;c+=texture2D(scene,q-r).rgb*.06;c+=texture2D(scene,q+r*vec2(1,-1)).rgb*.06;c+=texture2D(scene,q+r*vec2(-1,1)).rgb*.06;}float vg=1.-smoothstep(.28,.85,length(uv-vec2(.5,.52)));vec3 o=mix(a.rgb,c,blur*.92)+wkAdd;o=mix(o,wkSmoke.rgb,wkSmoke.a);o*=.38+.62*vg;o=mix(o,vec3(dot(o,vec3(.3,.5,.2))),.22);o=mix(o,o*vec3(.49,.83,1.05)+vec3(.004,.035,.052),dive*.56);o+=vec3(.01,.055,.067)*dive*pow(max(0.,1.-radial),2.);gl_FragColor=vec4(o,1.);}`));
gl.linkProgram(post);
if(!gl.getProgramParameter(post, gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(post));
const quad=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const fb=gl.createFramebuffer(), tex=gl.createTexture(), depthBuffer=gl.createRenderbuffer();
// Renderização adaptativa: resolução em pixels reais, com limite de carga.
const postLoc=Object.fromEntries(['scene','pixel','time','dive','mobile','rip','ripDir','sn','snB','sm','smStyle','smTip'].map(k=>[k,gl.getUniformLocation(post,k==='rip'||k==='ripDir'||k==='sn'||k==='snB'||k==='sm'||k==='smStyle'||k==='smTip'?k+'[0]':k)]));
const postPos=gl.getAttribLocation(post,'p');
const mobileQuality={scale:1.65,min:1,max:1.85,ema:16.7,count:0,lastChange:0};
function mobileRenderDpr(w,h,dpr=devicePixelRatio||1){return Math.max(.65,Math.min(dpr,mobileQuality.scale,Math.sqrt(1350000/Math.max(1,w*h))));}
function tuneMobileQuality(ms,now){
  if(!Number.isFinite(ms)||ms<=0||ms>250)return;
  mobileQuality.ema=mobileQuality.ema*.94+ms*.06;mobileQuality.count++;
  if(mobileQuality.count<60||now-mobileQuality.lastChange<2500)return;
  const prev=mobileQuality.scale;
  if(mobileQuality.ema>24)mobileQuality.scale=Math.max(mobileQuality.min,prev-.15);
  else if(mobileQuality.ema<18.5)mobileQuality.scale=Math.min(mobileQuality.max,prev+.10);
  if(prev!==mobileQuality.scale){mobileQuality.lastChange=now;mobileQuality.count=0;}
}
let fw=0, fh=0;
function beginScene(w, h){
  if(fw!==w||fh!==h){
    fw=w;
    fh=h;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuffer);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.useProgram(pr);
  gl.uniform1f(loc.uMobile,controlMode==='mobile'?1:0);
  gl.enable(gl.DEPTH_TEST);
  gl.enableVertexAttribArray(pos);
  gl.enableVertexAttribArray(normal);
  bound=null;
  gl.viewport(0, 0, w, h);
  gl.clearColor(.004, .02, .03, 1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
}
// 1.2.3: dash vibrates the real sea of the scene (displacement + caustic light), following the fish while it dashes.

