(function(){
var svg=document.querySelector('.hero svg.ha');if(!svg||window.innerWidth<=720)return;
var stage=document.createElement('div');stage.id='bee3d';stage.setAttribute('aria-hidden','true');
var sty=document.createElement('style');sty.textContent='#bee3d{position:absolute!important;right:0;top:0;z-index:0;display:block!important;width:400px!important;height:240px!important;pointer-events:none;overflow:hidden}#bee3d canvas{display:block!important;width:100%!important;height:100%!important;position:static!important}@media(max-width:900px){#bee3d{opacity:.45}}@media(max-width:720px){#bee3d{display:none!important}}';document.head.appendChild(sty);
svg.parentNode.insertBefore(stage,svg);
function go(){
var renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){stage.remove();svg.style.opacity='1';return;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.2;
renderer.domElement.style.cssText='opacity:0;transition:opacity .9s ease';stage.appendChild(renderer.domElement);
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(30,16/9,.1,200);
camera.position.set(0,1.2,19);camera.lookAt(0,.3,0);

/* ortam yansıması: yumuşak ışık panelleri */
var env=new THREE.Scene();
env.add(new THREE.Mesh(new THREE.BoxGeometry(60,60,60),new THREE.MeshBasicMaterial({color:0x03060a,side:THREE.BackSide})));
function panel(w,h,pos,col,k){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(pos[0],pos[1],pos[2]);m.lookAt(0,0,0);env.add(m);}
panel(34,10,[0,22,6],0xffffff,5);
panel(5,30,[-22,2,6],0x6fd3ff,6);
panel(5,30,[22,2,4],0xffc97a,5);
panel(40,6,[0,-4,-24],0x2dff6a,3);
panel(24,3,[0,-18,10],0x88aaff,1.4);
panel(8,8,[0,6,26],0xffffff,3);
var pm=new THREE.PMREMGenerator(renderer);
scene.environment=pm.fromScene(env,0.03).texture;

/* dokular */
function streaks(){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,256,256);g.globalAlpha=.35;for(var i=0;i<1400;i++){var y=Math.random()*256,x=Math.random()*256,l=20+Math.random()*90,v=100+Math.random()*80|0;g.strokeStyle='rgb('+v+','+v+','+v+')';g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y);g.stroke();}var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function eyeTex(){var c=document.createElement('canvas');c.width=c.height=512;var g=c.getContext('2d');var gr=g.createRadialGradient(200,180,10,256,256,330);gr.addColorStop(0,'#c9ffd9');gr.addColorStop(.3,'#35f07a');gr.addColorStop(.75,'#087a30');gr.addColorStop(1,'#02210d');g.fillStyle=gr;g.fillRect(0,0,512,512);g.strokeStyle='rgba(0,40,15,.8)';g.lineWidth=2;var r=16,h=r*Math.sqrt(3);for(var row=-1;row<512/h+1;row++)for(var col=-1;col<512/(r*1.5)+1;col++){var x=col*r*1.5,y=row*h+(col%2?h/2:0);g.beginPath();for(var k=0;k<6;k++){var a=Math.PI/3*k;g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));}g.closePath();g.stroke();}var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
var st=streaks();
var chrome=new THREE.MeshStandardMaterial({color:0xd5dde3,metalness:1,roughness:.2,bumpMap:st,bumpScale:.4});
var gun=new THREE.MeshStandardMaterial({color:0x6a767e,metalness:1,roughness:.3,bumpMap:st,bumpScale:.6});
var dark=new THREE.MeshStandardMaterial({color:0x15181b,metalness:.9,roughness:.26,side:THREE.DoubleSide});
var gold=new THREE.MeshStandardMaterial({color:0xe6a817,metalness:1,roughness:.24,side:THREE.DoubleSide});
var rubber=new THREE.MeshStandardMaterial({color:0x0c0e10,metalness:0,roughness:.7});
var glowY=new THREE.MeshStandardMaterial({color:0xffd54a,emissive:0xffc400,emissiveIntensity:2.2,roughness:.3});
var glowG=new THREE.MeshStandardMaterial({color:0x2dff6a,emissive:0x2dff6a,emissiveIntensity:2.4,roughness:.3});
var et=eyeTex();
var eyeM=new THREE.MeshPhysicalMaterial({map:et,emissive:0x1fe060,emissiveMap:et,emissiveIntensity:.55,metalness:.2,roughness:.12,clearcoat:1,clearcoatRoughness:.05});

var bee=new THREE.Group();scene.add(bee);
function add(geo,mat,x,y,z,parent){var m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(parent||bee).add(m);return m;}

/* kafa */
var head=add(new THREE.SphereGeometry(1,48,32),gun,-2.5,.15,0);head.scale.set(1.05,1,1);
[1,-1].forEach(function(s){
  var e=add(new THREE.SphereGeometry(.78,48,32),eyeM,-2.65,.25,.62*s);e.scale.set(.9,1.15,.7);e.rotation.y=s*.25;
  var ring=add(new THREE.TorusGeometry(.66,.05,12,48),chrome,-2.68,.25,.9*s);ring.scale.set(.95,1.2,1);ring.rotation.y=s*.22;
  add(new THREE.ConeGeometry(.12,.75,10),chrome,-3.5,-.75,.32*s).rotation.z=.5;
});
var face=add(new THREE.SphereGeometry(.5,32,24),chrome,-3.25,-.3,0);face.scale.set(.7,.95,.95);
/* anten */
[1,-1].forEach(function(s){
  var pts=[[-2.8,.95,.3],[-3.3,1.8,.5],[-4,2.4,.8],[-4.6,2.5,1.05]].map(function(p){return new THREE.Vector3(p[0],p[1],p[2]*s);});
  var curve=new THREE.CatmullRomCurve3(pts);
  add(new THREE.TubeGeometry(curve,40,.045,8,false),chrome,0,0,0);
  pts.slice(1,3).forEach(function(p){add(new THREE.SphereGeometry(.1,16,12),chrome,p.x,p.y,p.z);});
  var tip=pts[3];add(new THREE.SphereGeometry(.15,16,12),glowY,tip.x,tip.y,tip.z);
});
/* boyun */
add(new THREE.CylinderGeometry(.55,.55,.6,24).rotateZ(Math.PI/2),rubber,-1.4,.1,0);
[-1.6,-1.4,-1.2].forEach(function(x){add(new THREE.TorusGeometry(.56,.05,10,32).rotateY(Math.PI/2),gun,x,.1,0);});

/* göğüs */
var th=add(new THREE.SphereGeometry(1.3,64,48),gun,-.1,.1,0);th.scale.set(1.05,.95,.98);
[[-.1,1.28],[.5,1.18],[-.7,1.18]].forEach(function(p){add(new THREE.TorusGeometry(p[1],.028,10,64).rotateY(Math.PI/2),dark,p[0],.1,0);});
add(new THREE.TorusGeometry(1.3,.028,10,64),dark,-.1,.1,0).scale.set(1.05,.95,1);
for(var i=0;i<10;i++){var a=i/10*Math.PI*2;add(new THREE.SphereGeometry(.05,10,8),chrome,-.1+.5,.1+Math.cos(a)*1.16,Math.sin(a)*1.16);}
function flagTex(){var c=document.createElement('canvas');c.width=c.height=512;var g=c.getContext('2d');g.fillStyle='#E30A17';g.fillRect(0,0,512,512);g.fillStyle='#fff';g.beginPath();g.arc(190,256,120,0,Math.PI*2);g.fill();g.fillStyle='#E30A17';g.beginPath();g.arc(222,256,96,0,Math.PI*2);g.fill();g.fillStyle='#fff';g.beginPath();for(var i=0;i<10;i++){var a=Math.PI+i*Math.PI/5,r=i%2?26:62;g.lineTo(340+r*Math.cos(a),256+r*Math.sin(a));}g.closePath();g.fill();var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;}
var ft=flagTex();
var flagM=new THREE.MeshPhysicalMaterial({map:ft,metalness:0,roughness:.4,clearcoat:1,clearcoatRoughness:.1,emissive:0xffffff,emissiveMap:ft,emissiveIntensity:.18});
[1,-1].forEach(function(s){
  add(new THREE.TorusGeometry(.4,.07,14,40),chrome,-.1,.1,1.27*s);
  var fd=add(new THREE.CircleGeometry(.36,64),flagM,-.1,.1,1.285*s);if(s<0)fd.rotation.y=Math.PI;
});

/* karın: bölmeli zırh halkaları */
var ab=new THREE.Group();ab.position.set(.9,.2,0);ab.rotation.z=-.32;bee.add(ab);
var L=5.2;
function R(u){return 1.4*Math.pow(Math.sin(Math.PI*(.12+.8*u)),.8);}
for(var s=0;s<5;s++){
  var u0=s/5,u1=(s+1)/5,pts=[];
  for(var j=0;j<=14;j++){var t=j/14,u=u0+(u1-u0)*t;pts.push(new THREE.Vector2(R(u)*(1-.045*Math.pow(Math.abs(2*t-1),8)),u*L));}
  var g=new THREE.LatheGeometry(pts,64);g.rotateZ(-Math.PI/2);
  add(g,s%2===0?gold:dark,0,0,0,ab);
  var ur=u1,rr=R(ur);
  if(s<4)add(new THREE.TorusGeometry(rr,.04,10,64).rotateY(Math.PI/2),chrome,ur*L,0,0,ab);
}
for(var k=1;k<=12;k++){var uu=k/13;add(new THREE.SphereGeometry(.045,10,8),chrome,uu*L,R(uu)*.995,0,ab);}
[.28,.52,.76].forEach(function(uu){var b=add(new THREE.BoxGeometry(.2,.06,.04),glowG,uu*L,-R(uu)*.3,R(uu)*.94,ab);b.rotation.y=.2;});
var sting=add(new THREE.ConeGeometry(.17,1.2,20).rotateZ(-Math.PI/2),chrome,L+.45,0,0,ab);
add(new THREE.SphereGeometry(.3,20,16),gun,L-.05,0,0,ab);

/* bacaklar: pistonlu, eklemli */
function seg(a,b,r,m){var A=new THREE.Vector3(a[0],a[1],a[2]),B=new THREE.Vector3(b[0],b[1],b[2]),d=B.clone().sub(A),len=d.length();var mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,16),m);mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());bee.add(mesh);}
function ball(p,r,m){add(new THREE.SphereGeometry(r,18,14),m,p[0],p[1],p[2]);}
var legs=[
 [[-1,-.85,.55],[-1.9,-1.9,1.3],[-2.8,-2.9,1.6],[-3.2,-3.6,1.7]],
 [[-.2,-1.05,.7],[-.4,-2.3,1.6],[0,-3.3,2.0],[.1,-4.0,2.1]],
 [[.8,-1.0,.6],[1.5,-2.0,1.5],[2.1,-3.1,1.8],[2.4,-3.9,1.8]]];
[1,-1].forEach(function(s){
  legs.forEach(function(lg){
    var p=lg.map(function(q){return [q[0],q[1],q[2]*s];});
    seg(p[0],p[1],.12,chrome);
    var mid=[p[0][0]+(p[1][0]-p[0][0])*.55,p[0][1]+(p[1][1]-p[0][1])*.55,p[0][2]+(p[1][2]-p[0][2])*.55];
    seg(p[0],mid,.2,dark);seg(mid,[mid[0]+(p[1][0]-mid[0])*.15,mid[1]+(p[1][1]-mid[1])*.15,mid[2]+(p[1][2]-mid[2])*.15],.16,chrome);
    seg(p[1],p[2],.1,chrome);seg(p[2],p[3],.075,gun);
    ball(p[0],.2,chrome);ball(p[1],.16,chrome);ball(p[2],.12,chrome);
    add(new THREE.ConeGeometry(.07,.3,8),chrome,p[3][0],p[3][1]-.12,p[3][2]);
  });
});

/* kanatlar */
var wingMat=new THREE.MeshPhysicalMaterial({color:0xbfe6ff,transparent:true,opacity:.34,roughness:.05,metalness:0,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.8});
var ghostMat=wingMat.clone();ghostMat.opacity=.1;
var veinMat=new THREE.LineBasicMaterial({color:0x2a343a});
function wingShape(sc){
  var sh=new THREE.Shape();sh.moveTo(0,0);
  sh.bezierCurveTo(-.6,1.5,-.5,3.6,.3,5.4);
  sh.bezierCurveTo(1.6,4.6,2.6,2.4,1.9,.4);
  sh.lineTo(.8,0);sh.closePath();
  var g=new THREE.ShapeGeometry(sh,24);g.rotateX(Math.PI/2);g.scale(sc,1,sc);
  var grp=new THREE.Group();
  grp.add(new THREE.Mesh(g,wingMat));
  var pts=sh.getPoints(40).map(function(p){return new THREE.Vector3(p.x*sc,0,p.y*sc);});
  grp.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),veinMat));
  var veins=[[[0,0],[-.2,2],[.1,4.2],[.3,5.2]],[[0,0],[.6,1.8],[1.1,3.6],[.9,4.9]],[[0,0],[1.2,1.2],[1.9,2.4],[2.1,3.4]],[[.5,0],[1.4,.8],[1.9,.4]]];
  veins.forEach(function(v){var vp=new THREE.CatmullRomCurve3(v.map(function(q){return new THREE.Vector3(q[0]*sc,0,q[1]*sc);})).getPoints(24);grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(vp),veinMat));});
  return grp;
}
var wings=[];
[1,-1].forEach(function(s){
  [[-.15,1.2,.2,1,0],[.5,1.1,.2,.68,.9]].forEach(function(cfg){
    var wrap=new THREE.Group();wrap.position.set(cfg[0],cfg[1],0);wrap.scale.z=s;bee.add(wrap);
    var w=new THREE.Group();w.rotation.order='YXZ';w.position.z=cfg[2];wrap.add(w);
    w.add(wingShape(cfg[3]));
    var gh=wingShape(cfg[3]);gh.traverse(function(o){if(o.isMesh)o.material=ghostMat;if(o.isLine||o.isLineLoop)o.visible=false;});w.add(gh);
    wings.push({w:w,gh:gh,ph:cfg[4],big:cfg[3]});
  });
});
/* sabit yuvarlak kanat bağlantı servoları */
[1,-1].forEach(function(s){add(new THREE.CylinderGeometry(.22,.22,.18,20).rotateX(Math.PI/2),chrome,-.15,1.2,.2*s);});

/* ışıklar */
var d1=new THREE.DirectionalLight(0xffffff,.8);d1.position.set(5,8,8);scene.add(d1);
var d2=new THREE.DirectionalLight(0x44c8ff,1.2);d2.position.set(-8,3,-6);scene.add(d2);
var p1=new THREE.PointLight(0x2dff6a,1.4,14);p1.position.set(-3,.5,4);scene.add(p1);

/* zemin gölgesi */
(function(){var c=document.createElement('canvas');c.width=c.height=128;var g=c.getContext('2d');var gr=g.createRadialGradient(64,64,2,64,64,62);gr.addColorStop(0,'rgba(0,0,0,.65)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
var m=new THREE.Mesh(new THREE.PlaneGeometry(12,5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.position.set(-.5,-5.2,0);scene.add(m);})();

bee.position.x=-1.2;bee.scale.setScalar(1);
var base=.5,mx=0,my=0,tx=0,ty=0;
window.addEventListener('pointermove',function(e){tx=(e.clientX/window.innerWidth-.5)*2;ty=(e.clientY/window.innerHeight-.5)*2;});
document.addEventListener('pointerleave',function(){tx=0;ty=0;});
function resize(){var w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);else window.addEventListener('resize',resize);
resize();
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var clock=new THREE.Clock();
var vis=true;if(window.IntersectionObserver)new IntersectionObserver(function(en){vis=en[0].isIntersecting;}).observe(stage);
var shown=false;
function frame(){
  if(!vis||document.hidden){requestAnimationFrame(frame);return;}
  var t=clock.getElapsedTime();
  mx+=(tx-mx)*.06;my+=(ty-my)*.06;
  bee.rotation.y=base+mx*.45+Math.sin(t*.4)*.06;
  bee.rotation.x=my*.12;
  bee.rotation.z=Math.sin(t*1.1)*.025;
  bee.position.y=Math.sin(t*1.6)*.22;
  var sp=reduce?10:56;
  wings.forEach(function(o){
    var a=Math.sin(t*sp+o.ph);
    o.w.rotation.x=-(.75+.6*a)*(o.big===1?1:.9);
    o.w.rotation.y=.25+.12*a;
    var b=Math.sin(t*sp+o.ph-.55);
    o.gh.rotation.x=-.18*(b-a);o.gh.rotation.y=.1*(b-a);
  });
  renderer.render(scene,camera);
  if(!shown){shown=true;svg.style.display='none';renderer.domElement.style.opacity='1';}
  requestAnimationFrame(frame);
}
frame();
}
if(window.THREE)go();else{var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onload=go;document.head.appendChild(s);}
})();
