import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {build,uni} from './neon.js';
import {hot,drone,cassette,ghost,Bolts,Notes,boltGeo,noteGeo,Shards,rain} from './actors.js';
import * as snd from './sound.js';
const sfx=snd.sfx, $=id=>document.getElementById(id), touch=document.body.classList.contains('touch'), calmMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), rand=(a,b)=>a+Math.random()*(b-a), clamp=THREE.MathUtils.clamp, damp=(k,dt)=>1-Math.exp(-k*dt), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const UP=V(0,1,0);

// ---------- renderer
const canvas=$('view'), renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}); renderer.toneMapping=THREE.NoToneMapping;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(48,1,.1,600), world=new THREE.Group(), solid=[]; scene.add(world);
const neon=build(world,solid);
scene.add(new THREE.HemisphereLight('#ffd9f4','#5a3aa8',1.5)); const sun=new THREE.DirectionalLight('#ffd0a8',1.6); sun.position.set(2,6,-7); scene.add(sun); const key=new THREE.DirectionalLight('#d8e4ff',1.5); key.position.set(-3,6,7); scene.add(key);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:touch?2:4})), bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.40,.5,1);
composer.addPass(new RenderPass(scene,cam)); composer.addPass(bloom); composer.addPass(new OutputPass());
const post=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},h:{value:800},grey:{value:0},ab:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float t,h,grey,ab;varying vec2 u;float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 c=u-.5;float d=dot(c,c);vec2 o=c*d*.010*ab;vec3 k=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);k*=.97+.03*sin(u.y*h*2.1);k+=(r(u*917.+t)-.5)*.035;k=mix(k,vec3(dot(k,vec3(.3,.6,.1)))*vec3(.86,1.,.90),grey);k*=1.-d*(.55+grey*.7);gl_FragColor=vec4(k,1.);}`}); composer.addPass(post);
let W=0,H=0,quality=1,slowT=0;
function size(force){const w=innerWidth,h=innerHeight;if(w==W&&h==H&&!force)return;W=w;H=h;const pr=Math.min(devicePixelRatio,touch?1.6:1.75)*quality;renderer.setPixelRatio(pr);renderer.setSize(w,h,false);composer.setPixelRatio(pr);composer.setSize(w,h);post.uniforms.h.value=h;cam.aspect=w/h;cam.fov=cam.aspect<.8?60:48;cam.updateProjectionMatrix()}

// ---------- load John, the keytar and the hat
$('how').textContent='Loading';
// John's files are encrypted. The key is the part of the link after the #, which browsers never send to the server.
const locked=t=>{$('bar').hidden=true;$('how').textContent=t;throw new Error('locked')};
const secret=location.hash.slice(1); addEventListener('hashchange',()=>location.reload()); if(!/^[\w-]{22}$/.test(secret))locked("This link isn't complete. Ask for the full link.");
const res=await fetch('../john.dat'); if(!res.ok)throw new Error('load '+res.status); const TOTAL=7872257, parts=[]; let got=0; const rd=res.body.getReader();
for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;$('bar').firstElementChild.style.width=Math.min(100,got/TOTAL*100)+'%'}
const box=await new Blob(parts).arrayBuffer(), plain=await (async()=>{const k=Uint8Array.from(atob(secret.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return crypto.subtle.decrypt({name:'AES-GCM',iv:box.slice(0,12)},await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']),box.slice(12))})().catch(()=>locked("This link isn't right. Ask for the full link."));
const pack=JSON.parse(new TextDecoder().decode(plain))[0], cib=window.createImageBitmap; window.createImageBitmap=undefined; const loader=new GLTFLoader(); window.createImageBitmap=cib;
const open=async k=>{const b=atob(pack[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);pack[k]=null;return loader.parseAsync(u.buffer,'')};
const gJ=await open('john'), gK=await open('keytar'), gH=await open('hat');
const rimmed=(m,c,k)=>{m.onBeforeCompile=s=>{s.uniforms.rimC={value:hot(c,k)};s.uniforms.acid=uni.acid;s.fragmentShader='uniform vec3 rimC;uniform float acid;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float rf=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.7);outgoingLight+=mix(rimC,vec3(.25,.6,.08),acid)*rf;\n#include <opaque_fragment>')};return m};
const john=new THREE.Group(); scene.add(john); john.add(gJ.scene); const arm=gJ.scene.getObjectByName('John'), bone=n=>gJ.scene.getObjectByName('mixamorig'+n);
let low=null; gJ.scene.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;if(o.name=='JohnLow'){low=o;return}const map=o.material.map;map.anisotropy=8;o.material=rimmed(new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:'#fff',emissiveIntensity:.88,color:new THREE.Color().setScalar(.24)}),'#ff5cc0',.20)});
const ghostSrc=clone(gJ.scene); low.removeFromParent();
const keytar=new THREE.Group(); scene.add(keytar); {const o=gK.scene.getObjectByProperty('isMesh',true);const map=o.material.map;o.material=new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:'#fff',emissiveIntensity:.55,color:'#ccc',side:THREE.DoubleSide});o.scale.x=-1;keytar.add(o)} // mirrored, so the painted side faces out with the keys underneath
const jet=new THREE.Group(); {const m=new THREE.MeshBasicMaterial({color:hot('#35e6ff',1.5),transparent:true,opacity:.85});for(const x of[-.06,-.2]){const c=new THREE.Mesh(new THREE.ConeGeometry(.055,.75,10,1,true),m);c.rotation.x=-Math.PI/2;c.position.set(x,-.01,-1.0);jet.add(c)}} keytar.add(jet); jet.visible=false;
const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.16),new THREE.MeshBasicMaterial({color:hot('#8ff3ff',1.9)})); flash.position.set(0,0,.74); keytar.add(flash); flash.visible=false;
const hat=new THREE.Group(); scene.add(hat); gH.scene.traverse(o=>{if(o.isMesh){const map=o.material.map;map.anisotropy=8;o.material=rimmed(new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:new THREE.Color().setScalar(.8),color:new THREE.Color().setScalar(.7),side:THREE.DoubleSide}),'#ffe9a8',.10)}}); hat.add(gH.scene); hat.visible=false;

// ---------- animation
const mixer=new THREE.AnimationMixer(gJ.scene), act={}, leg=/Leg|Foot|Toe/; for(const c of gJ.animations){const a=act[c.name]=mixer.clipAction(c);if(/Knock|GetUp|Jump|Swing/.test(c.name)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}}
let cur=null; const play=(n,fade=.15,rate=1,from=0)=>{const a=act[n];if(cur===a){a.timeScale=rate;return a}a.reset();a.time=from;a.timeScale=rate;a.setEffectiveWeight(1);a.play();if(cur)fade?cur.crossFadeTo(a,fade,false):cur.stop();cur=a;return a};
const hips=bone('Hips'), spine=bone('Spine'), handR=bone('RightHand'), handL=bone('LeftHand'), fingers=[1,2,3].map(i=>bone('LeftHandIndex'+i)), head=bone('Head');
const poseAt=(n,t)=>{mixer.stopAllAction();cur=null;const a=act[n].reset();a.setEffectiveWeight(1).play();a.time=t;mixer.update(0);john.updateMatrixWorld(true)};
// where the keytar sits in his hand for each grip, worked out once from the poses themselves
const grip={}; {const inv=new THREE.Matrix4(), set=(k,m)=>{inv.copy(handR.matrixWorld).invert();grip[k]=inv.multiply(m).clone()}, basis=(x,y,z,p,s)=>new THREE.Matrix4().makeBasis(x,y,z).scale(V(s,s,s)).setPosition(p);
  // held like a rifle: the neck is anchored in his left palm, the body tucks back under his right arm, keys underneath
  poseAt('Aim',0); {const palm=V(-.035,1.315,.49), butt=V(-.17,1.22,-.1), z=palm.clone().sub(butt).normalize(), y=V(-.85,-.5,0).normalize(), x=y.clone().cross(z).normalize(); y.copy(z).cross(x); const k=.76;
    inv.copy(handL.matrixWorld).invert(); grip.gun=inv.multiply(basis(x,y,z,palm.clone().addScaledVector(z,-.21*k).addScaledVector(x,.03*k).addScaledVector(y,.005),k)).clone()}
  poseAt('Idle',0); const q=handR.getWorldQuaternion(new THREE.Quaternion()), hp=handR.getWorldPosition(V()), ff=V(-.2,-1,.25).normalize(), cz=V(.1,-.25,-1).normalize(); // club: he holds the neck, the body swings out ahead of his thumb
  {const zz=cz.clone(), xx=V(0,1,0).cross(zz).normalize(), yy=zz.clone().cross(xx);set('club',basis(xx,yy,zz,hp.clone().addScaledVector(ff,.09).addScaledVector(zz,-.42),.98))}
  poseAt('Surf',0);
}
const curlAx=V(1,0,0), tP=V(), tQ=new THREE.Quaternion(), tS=V(), tM=new THREE.Matrix4();
let grab='gun', kBlend=1;
function setGrab(g){if(g!==grab){grab=g;kBlend=0}}
function placeKeytar(dt,t){let ok=true;if(grab=='gun'||grab=='club'){tM.multiplyMatrices((grab=='gun'?handL:handR).matrixWorld,grip[grab]);tM.decompose(tP,tQ,tS)}
  else if(grab=='board'){tP.set(.13,.055,.36).applyMatrix4(john.matrixWorld);john.getWorldQuaternion(tQ);tS.setScalar(1.15)}
  else if(grab=='float'){const a=t*.9;tP.set(mode=='pray'?-.95:-1.05,1.0+.08*Math.sin(t*1.6),-.35).applyMatrix4(john.matrixWorld);tQ.setFromEuler(new THREE.Euler(-1.25,a,0,'YXZ'));tS.setScalar(.92)}
  kBlend=Math.min(1,kBlend+dt*7);const k=ease(kBlend);keytar.position.lerp(tP,k);keytar.quaternion.slerp(tQ,k);keytar.scale.setScalar(THREE.MathUtils.lerp(keytar.scale.x,tS.x,k))}
const hatM=new THREE.Matrix4(); {poseAt('Idle',0);const m=new THREE.Matrix4().makeRotationX(-.06).scale(V(1.42,1.42,1.42)).setPosition(head.getWorldPosition(V()).add(V(0,.175,.02)));hatM.copy(head.matrixWorld).invert().multiply(m)}
const armUp=UP.clone().applyQuaternion(arm.quaternion.clone().invert()), q1=new THREE.Quaternion(), q2=new THREE.Quaternion(), q3=new THREE.Quaternion();
// turn the legs towards where he runs while his top half keeps aiming; tip his chest up at high targets
function twist(legs,pitch){if(legs){q1.setFromAxisAngle(armUp,legs);q2.copy(hips.quaternion);hips.quaternion.premultiply(q1);q3.copy(hips.quaternion).invert().multiply(q2).multiply(spine.quaternion);spine.quaternion.copy(q3)}
  if(pitch){q2.copy(arm.quaternion).multiply(hips.quaternion).invert();const ax=V(1,0,0).applyQuaternion(q2);spine.quaternion.premultiply(q1.setFromAxisAngle(ax,-pitch))}}

// ---------- afterimages for the rain dodge
const images=[]; {const gm=c=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{a:{value:0},c:{value:hot(c,1)}},vertexShader:'#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 n,v;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nn=transformedNormal;v=-mvPosition.xyz;}',fragmentShader:'varying vec3 n,v;uniform float a;uniform vec3 c;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.5);gl_FragColor=vec4(c*(.35+1.1*f),a*(.22+.75*f));}'});
  const cs=['#4fe6ff','#ff5cc0','#a6ff3d']; for(let i=0;i<7;i++){const r=new THREE.Group(),k=clone(ghostSrc);k.traverse(o=>{if(o.isMesh){if(o.name=='JohnLow'){o.material=gm(cs[i%3]);o.frustumCulled=false;r.userData.m=o.material}else o.visible=false}});r.add(k);r.userData.b=[];k.traverse(o=>{if(o.isBone)r.userData.b.push(o)});r.visible=false;scene.add(r);images.push(r)}}
const myBones=[]; gJ.scene.traverse(o=>{if(o.isBone)myBones.push(o)}); let imgI=0;
function afterimage(a=.9){const r=images[imgI++%images.length];r.position.copy(john.position);r.quaternion.copy(john.quaternion);r.userData.b.forEach((b,i)=>{b.position.copy(myBones[i].position);b.quaternion.copy(myBones[i].quaternion)});r.userData.m.uniforms.a.value=a;r.visible=true}

// ---------- the cast
const bolts=new Bolts(scene,boltGeo(),new THREE.MeshBasicMaterial({color:hot('#5cf0ff',1.7)}),40), notes=new Notes(scene,noteGeo(),new THREE.MeshBasicMaterial({color:hot('#ff5a7a',1.5)}),70), shards=new Shards(scene,220), storm=rain(scene,touch?900:1500);
const drones=[]; for(let i=0;i<6;i++){const g=drone();g.visible=false;scene.add(g);drones.push({g,on:false})}
const boss={g:cassette(),on:false}; boss.g.visible=false; scene.add(boss.g);
const ghosts=[ghost(1),ghost(.86),ghost(.55)]; ghosts.forEach(g=>scene.add(g));
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.5,24),new THREE.MeshBasicMaterial({color:'#02000a',transparent:true,opacity:.5,depthWrite:false})); shadow.rotation.x=-Math.PI/2; scene.add(shadow);
const wave=new THREE.Mesh(new THREE.RingGeometry(.86,1,56),new THREE.MeshBasicMaterial({color:hot('#fff0a0',1.4),transparent:true,side:THREE.DoubleSide,depthWrite:false})); wave.rotation.x=-Math.PI/2; wave.visible=false; scene.add(wave); let waveT=9; const ripple=p=>{wave.position.copy(p);waveT=0;wave.visible=true};

// ---------- state
const BAR=60/126*4, PRAY=4*BAR, POWER=4*BAR, DODGE=8*BAR; // the finale runs on bars of a 126 BPM song
let mode='load', clock=0, T=0, time=0, slow=1, slowTo=1, shake=0, acid=0, acidTo=0, storming=0, stormTo=0, rainClock=0, grey=0, falls=0, started=0;
let hp=100, hurtT=0, face=Math.PI, speed=0, vel=V(), surfing=false, lift=0, bank=0, swingT=-1, swingHit=false, fireT=0, recoil=0, aimT=0, target=null, legYaw=0, pitchNow=0, waveN=0, toSpawn=0, spawnT=0, shootTip=false, legsRev=1;
let yaw=0, pitch=.13, dragT=-9, camMode='play', cineA=0, cineB=0, dodged=0, rainSay=0, hatOn=0, hatFrom=V(), mash=0, safe=0, dodgeEnd=0, wet=0, seen=false, poseI=0, vib=0, closing=false;
const pos=john.position, look=V(0,1.2,0), keys=new Set(), stick={x:0,y:0}, press={shoot:false};
const show=(id,v)=>{$(id).hidden=!v};
let bigTimer=0; function big(t,s='',ms=2000){const b=$('big');clearTimeout(bigTimer);b.className='';b.textContent=t;if(s){const e=document.createElement('small');e.textContent=s;b.append(e)}void b.offsetWidth;b.className='on';if(ms)bigTimer=setTimeout(()=>b.className='off',ms)}
const bigOff=()=>{clearTimeout(bigTimer);$('big').className='off'}, cap=t=>{const c=$('cap');if(t){c.textContent=t;c.className='on'}else c.className=''};
const say=t=>$('say').textContent=t;
function bossBar(n){show('boss',!!n);if(n)$('bname').textContent=n}
let lastHp=-1,lastB=-1; function bars(){if(hp!==lastHp){$('hp').style.width=Math.max(0,hp)+'%';lastHp=hp}const b=mode=='dodge'?1-dodged/2000:['rain','prompt','pray','power'].includes(mode)?1:boss.hp/boss.max;if(b!==lastB){$('bhp').style.width=clamp(b*100||0,0,100)+'%';lastB=b}}
const go=m=>{mode=m;T=0;document.body.classList.toggle('bars',m=='pray'||m=='power');const p=['play','boss','rain'].includes(m);show('pads',p&&touch);if(!p){press.shoot=false;stick.x=stick.y=0;$('stick').firstElementChild.style.transform=''}show('hud',['play','boss','rain','prompt','down','won','power','dodge'].includes(m));show('dodge',m=='prompt')};

function reset(){hp=100;waveN=0;falls=0;boss.on=false;boss.g.visible=false;boss.sideB=false;boss.g.userData.sideA();boss.g.scale.setScalar(1);drones.forEach(d=>{d.on=false;d.g.visible=false});bolts.a=[];notes.a=[];pos.set(-1.2,0,6);face=Math.PI;yaw=0;pitch=.13;surfing=false;lift=0;acidTo=0;stormTo=0;storm.u.len.value=1;hatOn=0;hat.visible=false;ghosts.forEach(g=>g.userData.fade(0));dodged=0;rainSay=0;shootTip=false;slowTo=1;setGrab('gun');grey=0;bossBar();say('');show('count',false);show('end',false);cap('');bigOff();document.body.classList.remove('acid');swingT=-1;target=null;images.forEach(r=>r.visible=false);camMode='play';snd.setRain(0)}
function start(){reset();show('menu',false);started=clock;go('play');keytar.position.set(pos.x+.35,3.1,pos.z-.5);keytar.rotation.set(.5,face,.6);kBlend=-3; // the keytar drops into his hands
  snd.setMusic('play');nextWave();canvas.focus({preventScroll:true})}
function nextWave(){waveN++;if(waveN>3){go('boss');bossIn();return}toSpawn=[0,4,7,9][waveN];spawnT=1.3;big('Wave '+waveN,waveN==1?(touch?'Hold Shoot. He aims by himself.':'Hold Space to shoot. He aims by himself.'):waveN==2?(touch?'Tap Surf to ride the keytar.':'Press L to surf the keytar.'):(touch?'Swing hits hardest up close.':'Press K to swing. It hits hardest.'),2600)}
function spawn(){const d=drones.find(d=>!d.on);if(!d)return false;const a=rand(-1,1);d.on=true;d.hp=3;d.g.visible=true;d.g.position.set(clamp(pos.x+a*12,-16,16),9,pos.z-15-rand(0,6));d.a=rand(0,6.28);d.r=rand(6,9.5);d.h=rand(1.5,2.8);d.shot=rand(1.6,3.2);d.dive=rand(4,8);d.st=0;d.pop=0;d.dir=Math.random()<.5?1:-1;sfx.zap();return true}
function bossIn(){boss.max=boss.hp=110;boss.on=true;boss.sideB=false;boss.g.visible=true;boss.g.position.set(0,24,pos.z-15);boss.fire=2.2;boss.sweep=0;boss.hit=0;bossBar('Mixtape of Doom');say('');snd.setMusic('boss');sfx.slam();big('GIANT EVIL CASSETTE','Shoot its reels or whack it with the keytar',2800)}
function hurt(n,from){if(hurtT>0||!(mode=='play'||mode=='boss'))return;hp-=n;hurtT=.7;shake=.35;sfx.hurt();$('red').style.opacity=.9;if(from)vel.add(V().subVectors(pos,from).setY(0).normalize().multiplyScalar(5));if(hp<=0){hp=0;falls++;swingT=-1;if(surfing)hop(false);const was=mode;go('down');down.was=was;play('Knock',.1,1.25);setGrab('float');big('Ouch','John gets back up. John always gets back up.',2600);slowTo=.9}}
const down={was:'play'};
function hitDrone(d,n,p){d.hp-=n;d.pop=1;shards.burst(p||d.g.position,6,'#ff8ad0',4,.6);sfx.hit();if(d.hp<=0){d.on=false;d.g.visible=false;shards.burst(d.g.position,24,'#ff4fb4',8);shards.burst(d.g.position,10,'#35e6ff',7);sfx.boom();shake=Math.max(shake,.12)}}
function hitBoss(n,p){if(!boss.on||mode!='boss')return;boss.hp-=n;boss.hit=1;shards.burst(p,n>5?20:4,n>5?'#ffe14a':'#ff8ad0',n>5?9:5,n>5?1:.6);sfx.hit();if(!boss.sideB&&boss.hp<=boss.max*.5){boss.sideB=true;boss.flip=1;boss.g.userData.sideB();boss.fire=1.8;notes.a=[];sfx.slam();shake=.5;snd.setMusic('boss2');big('SIDE B','It got angrier',2000)}if(boss.hp<=0)bossDead()}
function bossDead(){boss.hp=0;boss.on=false;notes.a=[];go('won');bossBar();snd.setMusic('off');if(surfing)hop(false);slowTo=.35;const p=boss.g.position;for(let i=0;i<5;i++)shards.burst(p.clone().add(V(rand(-2,2),rand(-1,1),.4)),36,['#ff4fb4','#ffe14a','#35e6ff','#ff2f2f'][i%4],11,1.6);sfx.boom();sfx.slam();shake=.8}
function hop(on){if(on===surfing)return;surfing=on;sfx.surf(on);$('surf').setAttribute('aria-pressed',on);setGrab(on?'board':'gun');jet.visible=on;if(on){swingT=-1;if(mode=='rain')say('It only makes him wetter.')}shards.burst(pos.clone().add(V(0,.2,0)),10,'#35e6ff',4,.6)}
const canFight=()=>mode=='play'||mode=='boss'||mode=='rain';
function doSwing(){if(!canFight())return;if(surfing)hop(false);if(swingT>=0)return;swingT=0;swingHit=false;setGrab('club');cur===act.Swing&&(cur=null);play('Swing',.07,1.75,.44);sfx.swing()}
const doSurf=()=>canFight()&&hop(!surfing);
function rainStart(){go('rain');notes.a=[];bolts.a=[];drones.forEach(d=>{d.on=false;d.g.visible=false});toSpawn=0;document.body.classList.add('acid');acidTo=1;stormTo=1;hp=100;bossBar('ACID RAIN');say('');sfx.thunder();snd.setRain(.16);snd.setMusic('rain');shake=.5;big('ACID RAIN','The real final boss',2600)}
function prompt(){go('prompt');if(surfing)hop(false);slowTo=.05;hp=4;sfx.slow();cap('');say('');$('dkey').textContent=touch?'':'Press E'}
function pray(){if(mode!='prompt')return;go('pray');snd.finale();sfx.choir();$('red').style.opacity=0;swingT=-1;setGrab('float');play('Meditate',.5);camMode='cine';slowTo=1;stormTo=.75;cineA=pos.x;cineB=pos.z;pos.x=clamp(pos.x,-2.6,2.6);look.x+=pos.x-cineA;yaw=wrap(face);bossBar();john.rotation.z=0;pray.s=0;hatFrom.set(0,0,0)}
function powerUp(){go('power');powerUp.n=0;hatOn=1;cap('');sfx.hat();ripple(pos);shards.burst(head.getWorldPosition(V()).add(V(0,.25,0)),18,'#ffe9a8',4,.6);shake=.25;big('+100 HEALTH','from the hat',1700);seen=true;try{localStorage.setItem('john-seen','1')}catch{}}
function dodgeGo(){go('dodge');closing=false;snd.setRain(.24);dodged=0;mash=0;safe=.9;wet=0;dodgeEnd=DODGE;rainSay=0;vib=0;gJ.scene.position.set(0,0,0);hp=100;ghosts.forEach(g=>g.userData.fade(0));sfx.boom();shake=.5;bossBar('ACID RAIN');say('');cineA=pos.x*0;cineB=pos.z;big('RAIN DODGE',touch?'Tap to dodge. Keep tapping.':'Tap any key to dodge. Keep tapping.',1500);stormTo=1}
function calm(){go('calm');acidTo=0;stormTo=0;snd.setRain(0);document.body.classList.remove('acid');bossBar();pos.set(cineA,0,cineB);vib=0;setGrab('float');play('Dance',.35,1,.4);show('count',false);ripple(pos);big('','');bigOff();$('red').style.opacity=0;ghosts.forEach((g,i)=>{const a=[-1.75,1.45,2.35][i],b=[-1.9,-1.8,-1.3][i],c=Math.cos(yaw),n=Math.sin(yaw);g.position.set(pos.x+a*c+b*n,.05,pos.z-a*n+b*c)});face=yaw}
function finish(){const s=Math.round(clock-started);$('stats').textContent=`Finished in ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}. ${falls?`Knocked down ${falls} time${falls>1?'s':''}.`:'Never knocked down.'}`;show('end',true);$('again').focus({preventScroll:true})}

// ---------- input
const MOVE={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(e.target.id=='code'||e.metaKey||e.ctrlKey||e.altKey)return;const c=e.code;if(MOVE[c])keys.add(MOVE[c]);if(e.repeat){if(c=='Space')e.preventDefault();return}
  if(mode=='menu'||mode=='end')return;if(c=='Space'||c.startsWith('Arrow'))e.preventDefault();snd.unlock();
  if(mode=='prompt'&&(c=='KeyE'||c=='Enter'||c=='Space'&&T>1)){e.preventDefault();pray();return}if(mode=='dodge'){mash++;return}if(mode=='pray'&&seen&&T>.4&&T<PRAY-1.2){T=PRAY-1.2;snd.finale(T);cap('');return}
  if(c=='Space'||c=='KeyJ')press.shoot=true;if(c=='KeyK'||c=='KeyF')doSwing();if(c=='KeyL'||c=='ShiftLeft'||c=='ShiftRight')doSurf()});
addEventListener('keyup',e=>{if(MOVE[e.code])keys.delete(MOVE[e.code]);if(e.code=='Space'||e.code=='KeyJ')press.shoot=false}); addEventListener('blur',()=>{keys.clear();press.shoot=false});
const drag=new Map(); canvas.addEventListener('pointerdown',e=>{if(mode=='dodge'){mash++;return}if(mode=='pray'&&seen&&T>.4&&T<PRAY-1.2){T=PRAY-1.2;snd.finale(T);cap('');return}drag.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId)}catch{}});
canvas.addEventListener('pointermove',e=>{const p=drag.get(e.pointerId);if(!p||camMode!='play')return;yaw-=(e.clientX-p[0])*.006;pitch=clamp(pitch+(e.clientY-p[1])*.004,-.05,.8);p[0]=e.clientX;p[1]=e.clientY;dragT=clock});
for(const t of['pointerup','pointercancel'])canvas.addEventListener(t,e=>drag.delete(e.pointerId));
{const el=$('stick'),nub=el.firstElementChild;let id=null;const mv=e=>{const r=el.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/46,y=(e.clientY-r.top-r.height/2)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;nub.style.transform=`translate(${x*40}px,${y*40}px)`},end=()=>{id=null;stick.x=stick.y=0;nub.style.transform=''};
 el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id)}catch{}mv(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});for(const t of['pointerup','pointercancel'])el.addEventListener(t,end)}
const hold=(id,on,off)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch{}on()});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>{b.classList.remove('on');off&&off()})};
hold('shoot',()=>press.shoot=true,()=>press.shoot=false); hold('swing',doSwing); hold('surf',doSurf);
$('dodge').addEventListener('click',()=>{snd.unlock();pray()}); $('start').addEventListener('click',()=>{snd.unlock();start()}); $('again').addEventListener('click',()=>{snd.unlock();start()});
try{seen=localStorage.getItem('john-seen')==='1'}catch{} let muted=false; $('mute').addEventListener('click',()=>{muted=!muted;snd.unlock();snd.mute(muted);$('mute').setAttribute('aria-pressed',!muted);$('waves').style.display=muted?'none':''});
// the soundtrack stays on its owner's computer, which hands it over for the right code. This device then remembers it
const db=f=>new Promise((y,n)=>{const r=indexedDB.open('john2000',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onerror=()=>n(r.error);r.onsuccess=()=>{const q=f(r.result.transaction('f','readwrite').objectStore('f'));q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)}});
const note=t=>{$('note').textContent=t}, songOn=()=>{show('song',false);show('codebox',false);note('Soundtrack on')};
$('song').addEventListener('click',()=>{show('song',false);show('codebox',true);$('code').focus()});
$('codebox').addEventListener('submit',async e=>{e.preventDefault();const c=$('code').value.trim();if(!c||$('codego').disabled)return;snd.unlock();$('codego').disabled=true;note('Checking');let b=null,why='';
  try{const r=await fetch(pack.song,{method:'POST',body:c,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(45000)});if(r.ok){note('Loading soundtrack');b=await r.arrayBuffer()}else why=r.status==403?"That code isn't right. Try again":r.status==429?'Too many wrong tries. Wait 15 minutes':'x'}catch{why='x'}
  if(b)try{await snd.useSong(b);$('code').blur();songOn();if(mode=='menu')snd.setMusic('menu');db(o=>o.put(b,'song')).catch(()=>{})}catch{why='x'}
  if(why)note(why=='x'?"The soundtrack isn't available right now. You can still play":why);$('codego').disabled=false});
try{db(o=>o.get('song')).then(b=>{if(b)snd.useSong(b).then(songOn).catch(()=>{})}).catch(()=>{})}catch{}
document.addEventListener('visibilitychange',()=>snd.pause(document.hidden)); for(const t of['contextmenu','gesturestart','dblclick'])document.addEventListener(t,e=>e.preventDefault());

// ---------- update
const tip=V(), tmp=V(), tmp2=V();
function pickTarget(){let best=null,bd=1e9;for(const d of drones)if(d.on){const l=d.g.position.distanceTo(pos);if(l<bd){bd=l;best=d.g.position}}if(boss.on&&mode=='boss'){best=boss.g.position}return best}
function control(dt){let mx=(keys.has('r')?1:0)-(keys.has('l')?1:0)+stick.x,mz=(keys.has('d')?1:0)-(keys.has('u')?1:0)+stick.y,m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m;m=1}if(m<.14)m=0;
  const free=canFight(), c=Math.cos(yaw),s=Math.sin(yaw), wx=(mx*c+mz*s), wz=(-mx*s+mz*c), top=!free?0:surfing?11.5:swingT>=0?1.8:4.6; if(!free)m=0;
  tmp.set(m?wx*top:0,0,m?wz*top:0); vel.lerp(tmp,damp(surfing?2.6:m?10:12,dt)); if(surfing&&!m&&free){tmp.set(Math.sin(face)*5,0,Math.cos(face)*5);vel.lerp(tmp,damp(1.5,dt))}
  pos.x+=vel.x*dt;pos.z+=vel.z*dt; if(free)for(const[x,z,r]of solid){if(surfing&&r>.9)continue;const dx=pos.x-x,dz=pos.z-z,l=Math.hypot(dx,dz)||1,n=r+.34;if(l<n){pos.x=x+dx/l*n;pos.z=z+dz/l*n}} pos.x=clamp(pos.x,-16.5,16.5);pos.z=clamp(pos.z,-92,24);
  speed=Math.hypot(vel.x,vel.z);target=free?pickTarget():null;
  // shooting
  if(press.shoot&&free){if(surfing)hop(false);aimT=.5}aimT-=dt;fireT-=dt;recoil*=Math.exp(-dt*16);
  let want=face,tw=0,pi=0;const mdir=Math.atan2(vel.x,vel.z);
  if(aimT>0&&swingT<0){if(target)want=Math.atan2(target.x-pos.x,target.z-pos.z);else if(mode=='rain')want=yaw+Math.PI;else if(m)want=mdir;if(target){pi=clamp(Math.atan2(target.y-1.3,Math.hypot(target.x-pos.x,target.z-pos.z)),-.3,.75)}else if(mode=='rain')pi=.7}
  else if(swingT>=0&&target&&target.distanceTo(pos)<7)want=Math.atan2(target.x-pos.x,target.z-pos.z);else if(m||(surfing&&speed>1))want=mdir;
  const df=wrap(want-face);face=wrap(face+df*damp(aimT>0?16:surfing?6:11,dt));bank+=((surfing?clamp(-df*1.6,-.5,.5):0)-bank)*damp(6,dt);pitchNow+=(pi-pitchNow)*damp(10,dt);
  if(speed>.6&&aimT>0){tw=wrap(mdir-face);if(Math.abs(tw)>1.75){tw=wrap(tw+Math.PI);legsRev=-1}else legsRev=1}else legsRev=1;legYaw+=(clamp(tw,-1.2,1.2)-legYaw)*damp(9,dt);
  if(press.shoot&&free&&swingT<0&&fireT<=0&&kBlend>.6&&Math.abs(df)<.5){fireT=.15;tip.set(0,0,.72).applyMatrix4(keytar.matrixWorld);if(target)tmp.copy(target).sub(tip).normalize();else tmp.set(Math.sin(face)*Math.cos(pi),Math.sin(pi),Math.cos(face)*Math.cos(pi));tmp.x+=rand(-.012,.012);tmp.y+=rand(-.012,.012);bolts.fire(tip,tmp.clone().multiplyScalar(44),1.4);flash.visible=true;flash.rotation.z=Math.random()*3;recoil=1;sfx.shoot();if(mode=='rain'&&!shootTip&&T>1){shootTip=true;say("You can't shoot rain, John.")}}
  else if(fireT<.09)flash.visible=false;
  // swinging
  if(swingT>=0){swingT+=dt;if(swingT>.24&&!swingHit){swingHit=true;const f=V(Math.sin(face),0,Math.cos(face));let any=false;for(const d of drones)if(d.on&&d.g.position.distanceTo(pos)<3.7){hitDrone(d,9);any=true}if(boss.on&&mode=='boss'){tmp.copy(boss.g.position).sub(pos);if(Math.hypot(tmp.x,tmp.z)<4.6){hitBoss(12,pos.clone().add(V(0,1.7,0)).addScaledVector(f,1.7));any=true}}notes.a=notes.a.filter(b=>{if(b.p.distanceTo(pos)<3){shards.burst(b.p,4,'#ff8ad0',4,.6);return false}return true});if(any){sfx.bonk();shake=Math.max(shake,.3)}else if(mode=='rain')say("You can't hit rain either.")}if(swingT>.62){swingT=-1;setGrab('gun')}}
  // pose
  lift+=((surfing?.5+.07*Math.sin(clock*3):0)-lift)*damp(7,dt);pos.y=lift;
  if(free&&swingT<0){if(surfing)play('Surf',.18);else if(speed>.7)play('RunAim',.16,clamp(speed/4.3,.5,1.3)*legsRev);else play('Aim',.2)}}
function enemies(dt){for(const d of drones){if(!d.on)continue;const g=d.g,p=g.position;d.a+=dt*.45*d.dir;d.pop=Math.max(0,d.pop-dt*7);d.shot-=dt;d.dive-=dt;
    if(d.st==0){tmp.set(pos.x+Math.sin(d.a)*d.r,d.h+Math.sin(clock*2+d.r)*.25,pos.z-Math.abs(Math.cos(d.a))*d.r);p.lerp(tmp,damp(1.5,dt));if(d.dive<0){d.st=1;d.t=.55;sfx.zap()}else if(d.shot<.35&&d.shot>0)d.pop=Math.max(d.pop,.6);if(d.shot<0){d.shot=rand(2.2,3.8);if(p.distanceTo(pos)<20){tmp.set(pos.x,1.1,pos.z).sub(p).normalize();notes.fire(p,tmp.multiplyScalar(8.5),4,.8)}}}
    else if(d.st==1){d.t-=dt;d.pop=1;p.y+=dt*.8;if(d.t<0){d.st=2;d.t=1.1;d.v=tmp2.set(pos.x,.95,pos.z).sub(p).normalize().multiplyScalar(13).clone()}}
    else{d.t-=dt;p.addScaledVector(d.v,dt);if(p.y<.8)p.y=.8;if(Math.hypot(p.x-pos.x,p.z-pos.z)<1.05){if(surfing)hitDrone(d,9);else hurt(9,p);d.t=0}if(d.t<=0){d.st=0;d.dive=rand(4.5,8)}}
    g.lookAt(pos.x,1.2,pos.z);g.userData.ring.rotation.y+=dt*4;g.userData.ring.rotation.x=Math.sin(clock*2+d.a)*.3;g.userData.eye.material.color.copy(hot(d.st==1||d.shot<.35?'#ff2f4f':'#35e6ff',1.4+d.pop));g.scale.setScalar(1.25+d.pop*.25)}
  if(boss.on){const g=boss.g,p=g.position,B=boss.sideB,u=g.userData;boss.fire-=dt;boss.hit=Math.max(0,boss.hit-dt*6);boss.flip=Math.max(0,(boss.flip||0)-dt*1.4);const reach=B?7.5:9.5,sw=B?1.05:.65;tmp.set(clamp(pos.x*.5+Math.sin(clock*sw)*4,-4.5,4.5),2.75+Math.sin(clock*1.7)*.5,Math.max(-88,pos.z-reach));p.lerp(tmp,damp(p.y>6?2.4:1.7,dt));
    const a=Math.atan2(pos.x-p.x,pos.z-p.z);g.rotation.set(Math.sin(clock*2)*.05,a*.8+boss.flip*boss.flip*Math.PI*4,Math.sin(clock*1.3)*.07);for(const r of u.reels)r.rotation.z-=dt*(B?9:3.5);g.scale.setScalar(1+boss.hit*.035);
    if(T>2.4&&boss.fire<0&&mode=='boss'){boss.fire=B?1.15:1.75;const n=B?9:7,gap=Math.floor(rand(1,n-2));for(let i=0;i<n;i++){if(i==gap||i==gap+1)continue;const an=a+(i-(n-1)/2)*.17;tmp.set(p.x+Math.sin(a)*.8,1.15,p.z+Math.cos(a)*.8);notes.fire(tmp,V(Math.sin(an),0,Math.cos(an)).multiplyScalar(B?9.5:7.5),4,1.15)}sfx.zap()}
    if(Math.hypot(p.x-pos.x,p.z-pos.z)<1.7&&!surfing)hurt(8,p)}
  bolts.step(dt,b=>{for(const d of drones)if(d.on&&b.p.distanceTo(d.g.position)<.95){hitDrone(d,1,b.p);return true}if(boss.on){tmp.copy(b.p);boss.g.worldToLocal(tmp);if(Math.abs(tmp.x)<2.7&&Math.abs(tmp.y)<1.75&&Math.abs(tmp.z)<.8){hitBoss(1,b.p);return true}}return b.p.y<.02});
  notes.step(dt,b=>{if(Math.hypot(b.p.x-pos.x,b.p.z-pos.z)<.62&&b.p.y>lift-.1&&b.p.y<lift+1.9&&canFight()){if(surfing&&boss.on&&b.p.y<1.3&&lift>.3){shards.burst(b.p,4,'#ff8ad0',4,.6);return true}hurt(9,b.p);return true}return b.p.y<0})}
const FROM={pray:0,power:PRAY,dodge:PRAY+POWER};
function story(dt){T+=dt;const mp=snd.pos();if(mp!==null&&mode in FROM){const m=mp-FROM[mode];if(m>T-.3&&m<T+30)T=Math.max(0,m)} // the ending follows the music, so every hit lands on its bar
  if(mode=='play'){spawnT-=dt;const live=drones.filter(d=>d.on).length;if(toSpawn&&spawnT<0&&live<(waveN==1?3:waveN==2?4:5)){if(spawn()){toSpawn--;spawnT=.7}}if(!toSpawn&&!live){hp=Math.min(100,hp+35);nextWave()}}
  if(mode=='down'){if(T>2.5&&cur===act.Knock){pos.add(tmp.set(-.6,0,-1.4).applyAxisAngle(UP,face));act.Knock.stop();cur=null;play('GetUp',0,1.5)}if(T>4.4){hp=100;hurtT=2;notes.a=[];slowTo=1;const w=down.was;go(w);T=3;setGrab('gun');if(w=='boss')bossBar('Mixtape of Doom')}}
  if(mode=='won'){const g=boss.g;if(g.visible){g.position.y-=dt*(T*3);g.rotation.z+=dt*1.5;g.scale.setScalar(Math.max(.01,1-T*.75));if(T>1.2)g.visible=false}if(T>1.0&&!story.w){story.w=1;slowTo=1;big('YOU WIN','',0);sfx.win();setGrab('gun')}if(T>3.6&&story.w==1){story.w=2;sfx.thunder();acidTo=.55;shake=.3;big('YOU WIN?','',0)}if(T>5.4){story.w=0;rainStart()}}
  if(mode=='rain'){hp=Math.max(4,hp-dt*(T<.8?0:13.4));if(T>2.2)$('red').style.opacity=.25+.2*Math.sin(clock*7);if(hp<=4)prompt()}
  if(mode=='pray'){const t=T,s=pray;const at=(n,k,f)=>{if(t>k&&s.s<n){s.s=n;f()}};
    at(1,.35,()=>cap('The rain took his family.'));at(2,2.35,()=>cap(''));at(3,2.7,()=>cap('He trained every day since.'));at(4,3.3,()=>sfx.ghost());at(5,4.6,()=>cap(''));at(6,5.0,()=>cap('Wear the hat, John.'));
    const [g,b,c]=ghosts,by=Math.sin(clock*1.7)*.06;g.userData.fade(ease((t-3.2)/.8));b.userData.fade(ease((t-3.5)/.8)*.8);c.userData.fade(ease((t-3.7)/.8)*.8);
    const L=(x,y,z)=>tmp.set(x,y,z).applyMatrix4(john.matrixWorld);const come=ease((t-3.7)/1.9);
    L(THREE.MathUtils.lerp(.2,.62,come),THREE.MathUtils.lerp(2.5,.35,come)+by,THREE.MathUtils.lerp(-2.6,-.62,come));g.position.copy(tmp);g.rotation.y=face-.35*come;L(1.75,.35-by,-1.9);b.position.copy(tmp);b.rotation.y=face-.2;L(-1.7,.3+by,-1.8);c.position.copy(tmp);c.rotation.y=face+.25;
    if(t>3.3){hat.visible=true;hatOn=ease((t-(PRAY-1.15))/1.15)}if(t>=PRAY)powerUp()}
  if(mode=='power'){const n=Math.floor(T/BAR),k=T/POWER;hp=Math.max(hp,Math.min(100,4+96*ease((T-.15)/1.5)));vib=.006+.05*k*k;ghosts.forEach((g,i)=>g.userData.fade((i?.8:1)*(1-ease((T-BAR*2)/1.4))));
    if(n>powerUp.n){powerUp.n=n;ripple(pos);shards.burst(pos.clone().add(V(0,.5,0)),10+n*8,'#a6ff3d',5+n*1.5,.7);sfx.slam();shake=.18+n*.07;if(n==1)big('HE IS READY','',1500);if(n==2){play('Idle',.5);bigOff()}}
    if(T>=POWER)dodgeGo()}
  if(mode=='dodge'){// one tap = one teleport and half a second out of the rain. Stop tapping and he just stands there getting wet.
    safe-=dt;const on=safe>0;vib=on?.03:0;if(T>1.7&&$('count').hidden)show('count',true);
    if(mash){mash=0;safe=.5;wet=0;cap('');afterimage();const wide=cam.aspect<.8?1.2:3.4,ox=pos.x;do pos.x=cineA+rand(-wide,wide);while(Math.abs(pos.x-ox)<wide*.45);pos.z=cineB+rand(-3.2,1.4);pos.y=Math.random()<.25?rand(.3,1.3):0;face=yaw+rand(-.9,.9);
      const P=[['Meditate',.3],['Jump',.75],['Aim',.2],['Surf',.4],['RunAim',.3],['Dance',rand(1,14)],['Idle',2],['Swing',rand(.7,1.3)],['Knock',.55]];const[n,t]=P[poseI=(poseI+1+Math.floor(rand(0,P.length-1)))%P.length];cur&&cur.stop();cur=null;play(n,0,.15,t);if(n=='Meditate'||n=='Dance'||n=='Idle')pos.y=0;sfx.tele()}
    if(on){dodged=Math.min(1999,dodged+dt*2000/(DODGE-1.3));$('red').style.opacity=0}
    else if(!closing){if(!wet){wet=.001;pos.y=0;play('Idle',.12);if(T>1)say('RAIN: Got you.')}wet+=dt;if(T>.9){hp-=dt*17;$('red').style.opacity=.35+.2*Math.sin(clock*9);if(wet>.7)cap(touch?'Tap to stay dry':'Tap any key to stay dry')}
      if(hp<=0){hp=100;sfx.hat();ripple(pos);say('The hat forgives you. Health refilled.')}}
    $('cnum').textContent=Math.floor(dodged).toLocaleString('en-US');
    const L=[[260,'RAIN: Huh?'],[700,'RAIN: Hold still.'],[1200,"RAIN: That isn't even possible."],[1700,'RAIN: I quit.']];while(rainSay<L.length&&dodged>L[rainSay][0])say(L[rainSay++][1]);
    if(!closing&&T>=dodgeEnd-.2){if(dodged>=1999){closing=true;snd.chorus(FROM.dodge+dodgeEnd)}else{snd.hold(FROM.dodge+dodgeEnd);dodgeEnd+=BAR}}
    if(closing&&T>=dodgeEnd){dodged=2000;$('cnum').textContent='2,000';calm()}} // the last drop always lands on the bar
  if(mode=='calm'){const by=Math.sin(clock*3);ghosts.forEach((g,i)=>{g.userData.fade(.75);g.position.y=.12+Math.abs(Math.sin(clock*4.2+i))*.3;g.rotation.y=yaw+Math.sin(clock*4.2+i)*.3});if(T>3.4){finish();mode='end'}}
  if(mode=='end')ghosts.forEach((g,i)=>{g.position.y=.12+Math.abs(Math.sin(clock*4.2+i))*.3;g.rotation.y=yaw+Math.sin(clock*4.2+i)*.3})}
function camera(dt){const tall=cam.aspect<.8;let ty=1.25+lift*.6,d=tall?4.9:4.3,k=9,side=0,want=null,p=pitch;
  if(mode=='menu'){yaw=face+.42+Math.sin(clock*.25)*.16;p=.02;d=tall?4.4:4.2;ty=tall?1.0:1.12;side=tall?0:0}
  else if(camMode=='play'){if(surfing)d+=1;if(mode=='boss'||mode=='won')d+=tall?1.6:1.2;if(clock-dragT>1.4){const t=target||(boss.on?boss.g.position:null);if(t&&mode!='rain')want=Math.atan2(pos.x-t.x,pos.z-t.z);else if(speed>1&&mode!='rain'&&Math.abs(wrap(face+Math.PI-yaw))<2.2)want=face+Math.PI;if(want!==null){const e=wrap(want-yaw);yaw+=clamp(e,-1.2,1.2)*damp(1.9,dt)}pitch+=((mode=='rain'?.0:.13)-pitch)*damp(1.5,dt)}p=pitch}
  else if(mode=='pray'){const o=ease((T-3)/1);d=(tall?3.9:3.3)+.75*o;p=.06-.05*o;ty=.86+.16*o;side=.22*(1-ease(T/3));k=4}
  else if(mode=='power'){const f=T/POWER;d=(tall?4.3:3.7)-1.1*f;p=.02-.06*f;ty=T>BAR*2?1.22:1.0;k=4}
  else if(mode=='dodge'){d=tall?6.4:6.4;p=.10;ty=tall?1.0:1.3;k=4}
  else if(mode=='calm'||mode=='end'){d=tall?5.6:5;p=.05;ty=tall?.72:.95;k=3}
  const focus=mode=='dodge'?tmp2.set(cineA,ty,cineB):tmp2.set(pos.x,ty,pos.z);look.lerp(focus,mode=='menu'?1:damp(k,dt));camera.d=camera.d===undefined?d:camera.d+(d-camera.d)*damp(3.5,dt);if(mode=='menu')camera.d=d;const D=camera.d,y=yaw+side;
  cam.position.set(look.x+Math.sin(y)*Math.cos(p)*D,Math.max(.22,look.y+Math.sin(p)*D),look.z+Math.cos(y)*Math.cos(p)*D);const up=THREE.MathUtils.smoothstep(Math.abs(cam.position.x),16.6,19);if(up)cam.position.y=Math.max(cam.position.y,look.y+(D*.42+.35-look.y)*up); // look over the terrace, not through it
  const s=calmMotion?0:shake*shake*.35;cam.position.x+=rand(-s,s);cam.position.y+=rand(-s,s);cam.lookAt(look.x,look.y+(mode=='boss'?.45:0),look.z);shake=Math.max(0,shake-dt*1.3)}
function step(real){real=Math.min(real,.05);slow+=(slowTo-slow)*damp(5,real);const dt=real*slow;clock+=real;hurtT-=dt;
  control(mode=='menu'?0.0001:dt);if(mode!='menu')story(['prompt','pray','power','dodge'].includes(mode)?real:dt);
  mixer.update(mode=='prompt'?dt:mode=='menu'?real:dt);
  if(mode=='menu')play('Idle',0);const aiming=canFight()&&swingT<0&&!surfing;twist(aiming&&speed>.6?legYaw:0,aiming?pitchNow+recoil*.05:0);
  if(grab=='gun'&&(cur===act.Aim||cur===act.RunAim))fingers.forEach((f,i)=>f.quaternion.multiply(q1.setFromAxisAngle(curlAx,[-.7,-.8,-.7][i]))); // left hand closes around the neck
  john.rotation.set(0,face,0);john.rotateZ(bank);john.updateMatrixWorld(true);placeKeytar(real,clock);if(recoil>.01&&grab=='gun')keytar.position.addScaledVector(tmp.set(Math.sin(face),0,Math.cos(face)),-recoil*.05);keytar.visible=mode!='dodge'&&mode!='menu';keytar.updateMatrixWorld(true);jet.scale.z=.8+Math.random()*.5;
  enemies(dt);shards.step(dt);
  if(hatOn>0||hat.visible){tM.multiplyMatrices(head.matrixWorld,hatM).decompose(tP,tQ,tS);if(hatOn<1&&mode=='pray'){const g=ghosts[0].position,s=.70;hatFrom.set(g.x,g.y+1.62,g.z);const a=ghosts[0].userData;hat.position.lerpVectors(hatFrom,tP,hatOn);hat.position.y+=Math.sin(hatOn*Math.PI)*.22;hat.quaternion.setFromAxisAngle(UP,face+(1-hatOn)*1.2);hat.scale.setScalar(Math.max(.01,ease((T-3.3)/.9))*tS.x)}else{hat.position.copy(tP);hat.quaternion.copy(tQ);hat.scale.copy(tS)}}
  if(vib&&!calmMotion){const a=Math.floor(clock*60)%2?1:-1;john.position.x+=0;gJ.scene.position.set(a*vib,rand(-vib,vib)*.3,rand(-vib,vib));if(hat.visible&&hatOn>=1)hat.position.x+=a*vib;if(mode=='power'&&Math.random()<.12+.3*T/POWER)afterimage(.4)}else gJ.scene.position.set(0,0,0);
  images.forEach(r=>{if(r.visible){const u=r.userData.m.uniforms.a;u.value-=real*(mode=='dodge'?1.35:2.6);if(u.value<=0)r.visible=false}});
  waveT+=real;if(wave.visible){wave.scale.setScalar(.3+waveT*9);wave.position.y=.05;wave.material.opacity=Math.max(0,1-waveT/.8);if(waveT>.8)wave.visible=false}
  acid+=(acidTo-acid)*damp(1.8,real);uni.acid.value=acid;storming+=(stormTo-storming)*damp(1.6,real);const frozen=mode=='pray'?0.02:mode=='power'?.02+.3*(T/POWER)**3:mode=='prompt'?.05:1;story.r=(story.r===undefined?1:story.r)+(frozen-(story.r??1))*damp(5,real);rainClock+=real*story.r;storm.u.t.value=rainClock;storm.u.amt.value=storming;storm.u.len.value=.12+.88*story.r;storm.u.c.value.set(look.x,0,look.z);storm.g.visible=storming>.02;
  grey+=((mode=='prompt'||mode=='pray'?.72:mode=='power'?.6*(1-T/POWER):0)-grey)*damp(3,real);post.uniforms.grey.value=grey;if(hurtT<=.45&&!['rain','prompt','dodge'].includes(mode))$('red').style.opacity=0;if(mode=='prompt'){$('red').style.opacity=.55;if(clock-(prompt.h||0)>1.1){prompt.h=clock;sfx.heart()}}
  shadow.position.set(pos.x,.03,pos.z);shadow.scale.setScalar(1-lift*.4);
  camera(real);neon.update(clock,cam);uni.who.value.set(pos.x,pos.y+1.05,pos.z);post.uniforms.t.value=clock%7;bars()}
const draw=()=>{size();composer.render()};

// ---------- go
mixer.stopAllAction();cur=null;pos.set(-1.2,0,6);play('Idle',0);tM.identity();size();setGrab('gun');kBlend=1;go('menu');bossBar();
$('how').textContent=touch?'Move with your left thumb. Shoot, swing and surf with your right.':'WASD to move, Space to shoot, K to swing, L to surf';
step(.001);draw();$('bar').hidden=true;show('start',true);window.started=true;
let last=performance.now(),slowN=0;const loop=t=>{const dt=Math.max(0,(t-last)/1000);last=t;if(dt>.034&&dt<.2){if(++slowN>45&&quality>.5){quality-=.17;slowN=0;size(true);if(quality<.7)bloom.enabled=false}}else slowN=Math.max(0,slowN-1.5);step(dt);draw()};
renderer.setAnimationLoop(loop);
window.demo={stop:()=>{snd.fake.v=true;renderer.setAnimationLoop(null)},live:()=>{snd.fake.v=false;renderer.setAnimationLoop(loop)},snd,run:(n,dt=1/30)=>{for(let i=0;i<n;i++)step(dt)},draw,state:()=>({mode,T:+T.toFixed(2),hp:+hp.toFixed(0),wave:waveN,live:drones.filter(d=>d.on).length,boss:boss.hp,falls,surfing,pos:pos.toArray().map(v=>+v.toFixed(1)),clock:+clock.toFixed(1),dodged:Math.floor(dodged),safe:+safe.toFixed(2),hat:hatOn,yaw:+yaw.toFixed(2)}),start,do:{tap:()=>mash++,swing:doSwing,surf:doSurf,shoot:v=>press.shoot=v,pray,rain:rainStart,boss:()=>{waveN=3;nextWave()},bossHp:v=>boss.hp=v,cam:(y,p)=>{yaw=y;pitch=p;dragT=clock}},stick};
