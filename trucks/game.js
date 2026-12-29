import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {build,uni} from './neon.js';
import {hot,tubes,drone,gate,horde,cassette,ghost,Bolts,boltGeo,Shards,rain} from './actors.js';
import {mergeGeometries as mergeG0} from 'three/addons/utils/BufferGeometryUtils.js';
const noIdx=g=>g.index?g.toNonIndexed():g, mergeG=a=>mergeG0(a.map(noIdx).map(g=>{for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal')g.deleteAttribute(k);if(!g.attributes.normal)g.computeVertexNormals();return g}));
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
const locked=t=>{$('bar').hidden=true;$('how').textContent=t;throw new Error('locked')};
const secret=location.hash.slice(1); addEventListener('hashchange',()=>location.reload()); if(!/^[\w-]{22}$/.test(secret))locked("This link isn't complete. Ask for the full link.");
const res=await fetch('../john.dat'); if(!res.ok)throw new Error('load '+res.status); const TOTAL=7872257, parts=[]; let got=0; const rd=res.body.getReader();
for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;$('bar').firstElementChild.style.width=Math.min(100,got/TOTAL*100)+'%'}
const sealed=await new Blob(parts).arrayBuffer(), plain=await (async()=>{const k=Uint8Array.from(atob(secret.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.slice(0,12)},await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']),sealed.slice(12))})().catch(()=>locked("This link isn't right. Ask for the full link."));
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
const backQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.05,Math.PI/2,Math.PI/2,'YXZ')), tmpB=V();
function placeKeytar(dt,t){let ok=true;if(grab=='gun'||grab=='club'){tM.multiplyMatrices((grab=='gun'?handL:handR).matrixWorld,grip[grab]);tM.decompose(tP,tQ,tS)}
  else if(grab=='board'){tP.set(.13,.055,.36).applyMatrix4(john.matrixWorld);john.getWorldQuaternion(tQ);tS.setScalar(1.15)}
  else if(grab=='fly'){flight();keytar.position.copy(tP);keytar.quaternion.copy(tQ);keytar.scale.setScalar(tS.x);return}
  else if(grab=='float'){const a=t*.9;tP.set(-1.05,1.0+.08*Math.sin(t*1.6),-.35).applyMatrix4(john.matrixWorld);tQ.setFromEuler(new THREE.Euler(-1.25,a,0,'YXZ'));tS.setScalar(.92)}
  else if(grab=='back'){const b=bone('Spine2')||spine;b.getWorldPosition(tP);john.getWorldQuaternion(tQ);tP.add(tmpB.set(.02,-.12,-.24).applyQuaternion(tQ));tQ.multiply(backQ);tS.setScalar(.82)}
  if(lad.swing&&grab!='fly')tS.multiplyScalar(1+.14*lad.swing);
  if(mode=='unlock'&&grab=='gun'){kBlend=Math.min(1,kBlend+dt*4.6);const k=ease((kBlend+1.6)/2.6);keytar.position.lerp(tP,k*k*.6+.04);keytar.quaternion.slerp(tQ,k*.4);keytar.scale.setScalar(THREE.MathUtils.lerp(keytar.scale.x,tS.x,k*.4));return}kBlend=Math.min(1,kBlend+dt*11);const k=ease(kBlend);keytar.position.lerp(tP,k);keytar.quaternion.slerp(tQ,k);keytar.scale.setScalar(THREE.MathUtils.lerp(keytar.scale.x,tS.x,k))}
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

// ---------- Phil, the arcade cabinets and John's extra moves
const exb=await(await fetch('../extra.dat')).arrayBuffer(), ex=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:exb.slice(0,12)},await crypto.subtle.importKey('raw',Uint8Array.from(atob(secret.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt']),exb.slice(12))))[0]; const openX=async k=>{const b=atob(ex[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ex[k]=null;return loader.parseAsync(u.buffer,'')};
{const m=await openX('moves');for(const c of m.animations){const a=act[c.name]=mixer.clipAction(c);if(/Roll|Slam/.test(c.name)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}}}
const phil=new THREE.Group(), philB=new THREE.Group(); phil.add(philB); scene.add(phil); phil.visible=false;
{const g=(await openX('phil')).scene;g.traverse(o=>{if(o.isMesh){const map=o.material.map;map.anisotropy=8;o.material=rimmed(new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:'#fff',emissiveIntensity:.75,color:new THREE.Color().setScalar(.6)}),'#c06bff',.30)}});g.position.y=.474;philB.add(g)}
const cabG=(await openX('cab')).scene; cabG.traverse(o=>{if(o.isMesh){const map=o.material.map;o.material=new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:'#fff',emissiveIntensity:.6,color:'#aaa',side:THREE.DoubleSide})}});

// ---------- the track: three lanes of truck roofs
const LX=2.15, X=l=>l*LX, SLOT=15, LEN=13, STG=[4,0,8], GAPV=3.4;
const N=e=>new THREE.MeshBasicMaterial({color:hot(e[0],e[1])}), dum=new THREE.Object3D(), OFF=new THREE.Matrix4().makeTranslation(0,-500,0);
class Pool{constructor(geo,mat,n){this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.n=n;this.i=0;scene.add(this.m);this.end()}begin(){this.i=0}put(x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0){if(this.i>=this.n)return;dum.position.set(x,y,z);dum.scale.set(sx,sy,sz);dum.rotation.set(rx,ry,rz);dum.updateMatrix();this.m.setMatrixAt(this.i++,dum.matrix)}end(){for(let k=this.i;k<this.n;k++)this.m.setMatrixAt(k,OFF);this.m.instanceMatrix.needsUpdate=true}}
const box=(w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);return g};
const trailer=box(2.0,2.75,LEN,0,-1.375,0), cabB=box(1.9,1.9,1.55,0,-2.0,-LEN/2-1.0), TB=mergeG([trailer,cabB,box(1.7,.5,LEN*.96,0,-2.95,0)]);
const TE=mergeG([tubes(trailer,.035,20),tubes(cabB,.03,20)].map(noIdx)), ribs=mergeG([...Array(6)].map((_,i)=>box(1.9,.02,.05,0,.012,-LEN/2+1.1+i*2.15)).map(noIdx)), tail=mergeG([box(.26,.14,.05,-.74,-2.45,LEN/2+.03),box(.26,.14,.05,.74,-2.45,LEN/2+.03)].map(noIdx));
const roofM=new THREE.MeshLambertMaterial({color:'#3b2496',emissive:'#1d0f55'}), trucks=[0,1,2].map(i=>({b:new Pool(TB,roofM,9),e:new Pool(TE,N([['#ff4fb4',1.25],['#35e6ff',1.25],['#b06bff',1.3]][i]),9),r:new Pool(ribs,N([['#ff4fb4',.5],['#35e6ff',.5],['#b06bff',.5]][i]),9),t:new Pool(tail,N(['#ff2f3f',1.6]),9)}));
const posts=new Pool(new THREE.BoxGeometry(.16,1,.16),new THREE.MeshLambertMaterial({color:'#2b1660',emissive:'#2a1266'}),90), beams=new Pool(new THREE.CylinderGeometry(.05,.05,1,7).rotateZ(Math.PI/2),N(['#ff1f3f',2.2]),260), lampP=new Pool(new THREE.BoxGeometry(.22,.12,.22),N(['#ff2f4f',1.7]),90);
const coinP=new Pool(new THREE.CylinderGeometry(.24,.24,.07,18).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:hot('#ffd23a',1.35)}),130), coinR=new Pool(new THREE.TorusGeometry(.24,.035,6,22),new THREE.MeshBasicMaterial({color:hot('#fff3b0',1.6)}),130);
const warnM=new THREE.MeshBasicMaterial({color:hot('#a6ff3d',1.2),transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}), warn=[0,1,2].map(()=>{const g=new THREE.Group(),a=new THREE.Mesh(new THREE.PlaneGeometry(1.85,7),warnM.clone()),b=new THREE.Mesh(new THREE.RingGeometry(.66,.86,36),new THREE.MeshBasicMaterial({color:hot('#e8ffc0',1.7),transparent:true,depthWrite:false}));a.rotation.x=b.rotation.x=-Math.PI/2;b.position.y=.02;g.add(a,b);g.userData={a:a.material,b};g.visible=false;scene.add(g);return g});
const dropG=new THREE.SphereGeometry(.42,14,12);{const p=dropG.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){const k=p.getY(i)/.42;p.setXYZ(i,p.getX(i)*(1-k*.75),p.getY(i)*3.4,p.getZ(i)*(1-k*.75))}}const dropsP=new Pool(dropG,new THREE.MeshBasicMaterial({color:hot('#a6ff3d',1.5),transparent:true,opacity:.9}),24);
const herd=horde(scene,48); herd.show(true);
const bolts=new Bolts(scene,boltGeo(),new THREE.MeshBasicMaterial({color:hot('#5cf0ff',1.7)}),60), shards=new Shards(scene,240), storm=rain(scene,touch?900:1500);
const dbar=N(['#ff1f3f',2.2]), dcap=new THREE.MeshLambertMaterial({color:'#2b1660',emissive:'#3a1a80'});
const drones=[...Array(10)].map(()=>{const g=drone();for(const y of[-.30,-.02]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1.7,7).rotateZ(Math.PI/2),dbar);c.position.y=y;g.add(c)}for(const x of[-.85,.85]){const e=new THREE.Mesh(new THREE.BoxGeometry(.13,.46,.13),dcap);e.position.set(x,-.16,0);g.add(e)}g.visible=false;scene.add(g);return{g,on:false}});
const gateM=new THREE.MeshLambertMaterial({color:'#24408f',emissive:'#12286b'}), gateL=N(['#35e6ff',1.3]);
const doors=[...Array(3)].map(()=>{const g=new THREE.Group(),H=3.3,frame=mergeG([box(.42,H+.5,.5,-3.62,(H+.5)/2,0),box(.42,H+.5,.5,3.62,(H+.5)/2,0),box(7.7,.42,.5,0,H+.45,0)]);g.add(new THREE.Mesh(frame,gateM),new THREE.Mesh(tubes(frame,.035,25),gateL));
  const half=[-1,1].map(s=>{const h=new THREE.Group(),b=box(3.4,H,.16,s*1.7,H/2,0);h.add(new THREE.Mesh(b,gateM),new THREE.Mesh(tubes(b,.03,20),gateL));for(let i=1;i<4;i++){const q=new THREE.Mesh(new THREE.BoxGeometry(3.3,.05,.03),gateL);q.position.set(s*1.7,i*H/4,.1);h.add(q)}g.add(h);return h});
  const rings=[[1.02,'#ffe14a',1.5],[.72,'#ffffff',1.3],[.42,'#ff4fb4',1.7]].map(([r,c,k],i)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,40),new THREE.MeshBasicMaterial({color:hot(c,k)}));m.position.set(0,1.72,.2+i*.03);g.add(m);return m});g.visible=false;scene.add(g);return{g,half,rings,on:false,open:false,z:0,hp:6,t:0,hit:0}});
const HP=6; function addDoor(z){const d=doors.find(d=>!d.on);if(!d)return false;Object.assign(d,{on:true,open:false,z,hp:HP,t:0,hit:0});d.g.position.set(0,0,z);d.g.visible=true;d.rings.forEach(r=>r.visible=true);d.half.forEach(h=>h.position.x=0);return true}
const nextDoor=()=>{let b=null;for(const d of doors)if(d.on&&!d.open&&d.z<pos.z-.2&&(!b||d.z>b.z))b=d;return b};
function openDoor(d,broke){d.open=true;d.t=0;tmp.set(0,1.7,d.z);shards.burst(tmp,34,broke?'#ff4fb4':'#ffe14a',10,1.2);shake=Math.max(shake,.3);if(!broke){taught.gate=1;sfx.unlock();smashPts(40);ripple(tmp.setY(.1))}else sfx.boom()}
function doorStep(dt){for(const d of doors){if(!d.on)continue;d.hit=Math.max(0,d.hit-dt*7);d.rings.forEach((r,i)=>{r.visible=!d.open&&d.hp>(2-i)*0+[4,2,0][i];r.scale.setScalar(1+d.hit*.16+(i==2?.06*Math.sin(clock*9):0))});if(d.open){d.t+=dt;const k=ease(d.t/.22);d.half.forEach((h,i)=>h.position.x=(i?1:-1)*3.3*k)}if(d.z>pos.z+7){d.on=false;d.g.visible=false}}}
// the ring under a robot lights up when he can reach it
const rgP=new Pool(new THREE.RingGeometry(.62,.80,34).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:hot('#ffe14a',1.9)}),12);
const boom=cassette(); boom.visible=false; scene.add(boom);
const ghosts=[ghost(1),ghost(.86),ghost(.55)]; ghosts.forEach(g=>{scene.add(g);g.visible=false});
const G={g:gate(),z:-1e6,open:false,gone:true,t:0}; G.g.visible=false; G.g.scale.setScalar(.92); scene.add(G.g);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.5,24),new THREE.MeshBasicMaterial({color:'#02000a',transparent:true,opacity:.5,depthWrite:false})); shadow.rotation.x=-Math.PI/2; scene.add(shadow);
const gloom=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:'#02000a',transparent:true,opacity:.72,depthWrite:false})); gloom.rotation.x=-Math.PI/2; gloom.visible=false; scene.add(gloom);
const wave=new THREE.Mesh(new THREE.RingGeometry(.86,1,56),new THREE.MeshBasicMaterial({color:hot('#fff0a0',1.4),transparent:true,side:THREE.DoubleSide,depthWrite:false})); wave.rotation.x=-Math.PI/2; wave.visible=false; scene.add(wave); let waveT=9; const ripple=p=>{wave.position.copy(p);waveT=0;wave.visible=true};

// ---------- posters: John's own face, all over the highway
const snap=(set,fn)=>{const w=320,h=320;renderer.setPixelRatio(1);renderer.setSize(w,h,false);const c2=new THREE.PerspectiveCamera(28,1,.1,50);fn(c2);const vis=[];for(const o of scene.children)if(!o.isLight&&o!==set){vis.push([o,o.visible]);o.visible=false}set.visible=true;const bg=scene.background;scene.background=new THREE.Color('#ff5cc0').convertSRGBToLinear();renderer.setRenderTarget(null);renderer.render(scene,c2);const k=document.createElement('canvas');k.width=w;k.height=h;k.getContext('2d').drawImage(renderer.domElement,0,0,w,h);scene.background=bg;vis.forEach(([o,v])=>o.visible=v);return k};
const face=[]; {john.position.set(0,0,0);john.rotation.set(0,0,0);for(const[n,t,cy,d]of[['Idle',0,1.58,1.5],['Dance',2.2,1.05,4.2],['Aim',0,1.3,2.6]]){poseAt(n,t);face.push(snap(john,c=>{c.position.set(.35*d*.4,cy+.05,d);c.lookAt(0,cy,0)}))}
  phil.position.set(0,0,0);phil.updateMatrixWorld(true);face.push(snap(phil,c=>{c.position.set(2.5,.95,2.1);c.lookAt(.05,.72,.1)}));phil.visible=false}
await document.fonts.load('80px "Russo One"').catch(()=>{});
const poster=(img,top,bot,c)=>{const k=document.createElement('canvas');k.width=1024;k.height=420;const g=k.getContext('2d');g.fillStyle=c;g.fillRect(0,0,1024,420);g.drawImage(img,24,24,372,372);g.lineWidth=10;g.strokeStyle='#fff';g.strokeRect(24,24,372,372);g.fillStyle='#fff';g.textBaseline='middle';const fit=(s,y,z)=>{g.font=`${z}px "Russo One",Impact,sans-serif`;while(g.measureText(s).width>570)g.font=`${z-=4}px "Russo One",Impact,sans-serif`;g.fillText(s,424,y)};fit(top,140,140);g.fillStyle='#ffe14a';fit(bot,290,92);const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;return t};
const signs=[[face[0],'JOHN','IN CONCERT','#5a1fb0'],[face[2],'LOUDER.','JOHN 2000','#1f5ab0'],[face[1],'STILL GOT IT','JOHN 2000','#5a1fb0']].map((p,i)=>{const g=new THREE.Group(),m=new THREE.Mesh(new THREE.PlaneGeometry(9.2,3.77),new THREE.MeshBasicMaterial({map:poster(...p),color:'#d8d0e0'}));m.position.y=12.4;g.add(m);const fr=box(9.5,4.05,.2,0,12.4,-.13),leg=[-6.9,6.9].map(x=>box(.45,16,.45,x,7,-.15)),bar=box(14.2,.35,.35,0,14.6,-.15),pm=new THREE.MeshLambertMaterial({color:'#2b1660',emissive:'#1c0d44'});for(const q of[fr,...leg,bar])g.add(new THREE.Mesh(q,pm));g.add(new THREE.Mesh(tubes(fr,.05,20),N(['#ffe14a',1.4])));scene.add(g);return{g,off:-70-i*85}});

// ---------- power-ups
const POWERUPS=false; // off until they're settled
// three ladders, five steps each; every step builds on the one before
const lad={swing:0,shoot:0,funk:0}, KIND=['swing','shoot','funk'], NAME=['Keytar','Lasers','Funk'], PRICE=[10,20,32,46,62];
const STEPS={swing:[['Longer Neck','He can reach further.'],['Arena Tour','Swings hit the lanes next to him.'],['Power Chord','Every hit sends a shockwave up his lane.'],['Louder','The shockwave goes twice as far.'],['Stadium Tour','The shockwave clears all three lanes.']],
 shoot:[['Fast Forward','Shoots faster.'],['Ricochet','Lasers bounce off robots into drones.'],['Walk This Way','Shoots without slowing down.'],['Triple Track','Shoots all three lanes.'],['Laser Show','Lasers keep bouncing until nothing is left.']],
 funk:[['Encore','One more heart.'],['Magnet','Quarters fly to him.'],['Double Encore','One more heart.'],['Two for One','Quarters count double.'],['Untouchable','The first hit in every run is free.']]};
const lv=k=>{const a=lad.swing,b=lad.shoot,c=lad.funk;return k=='reach'?+(a>0):k=='giant'?+(a>1):k=='chord'?a>3?2:+(a>2):k=='chordAll'?+(a>4):k=='rapid'?+(b>0)+(b>3):k=='bounce'?b>4?6:+(b>1):k=='stride'?+(b>2):k=='triple'?+(b>3):k=='magnet'?+(c>1)+(c>3):k=='maxH'?3+(c>0)+(c>2):k=='double'?c>3?2:1:k=='shield'?+(c>4):0};
const CC=['#ff5cc0','#4fe6ff','#ffe14a'];
const stage=new THREE.Group(); scene.add(stage); stage.visible=false; const SW=7.4, SL=21;
{const b=box(SW,.5,SL,0,-.25,-SL/2);stage.add(new THREE.Mesh(b,roofM),new THREE.Mesh(tubes(b,.045,20),N(['#ffe14a',1.4])));for(let i=0;i<6;i++)for(let k=0;k<3;k++){if((i+k)%2)continue;const q=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.9),new THREE.MeshBasicMaterial({color:hot(CC[(i+k*2)%3],.32)}));q.rotation.x=-Math.PI/2;q.position.set((k-1)*2.1,.012,-3.2-i*2.1);stage.add(q)}const under=box(SW*.9,2.4,SL*.98,0,-1.7,-SL/2);stage.add(new THREE.Mesh(under,roofM))}
const cabs=[0,1,2].map(i=>{const g=new THREE.Group(),c=cabG.clone(true);c.scale.setScalar(1.72);g.add(c);const label=document.createElement('canvas');label.width=512;label.height=160;const tx=new THREE.CanvasTexture(label);tx.colorSpace=THREE.SRGBColorSpace;const sg=new THREE.Mesh(new THREE.PlaneGeometry(.755,.235),new THREE.MeshBasicMaterial({map:tx}));sg.position.set(0,1.862,.452);sg.rotation.x=.09;g.add(sg);
  const sc=document.createElement('canvas');sc.width=256;sc.height=224;const st=new THREE.CanvasTexture(sc);st.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Mesh(new THREE.PlaneGeometry(.52,.42),new THREE.MeshBasicMaterial({map:st}));s.position.set(0,1.42,.262);s.rotation.x=-.30;g.add(s);const ring=new THREE.Mesh(new THREE.RingGeometry(.72,.84,40),new THREE.MeshBasicMaterial({color:hot(CC[i],1.5),transparent:true,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(0,.03,1.15);g.add(ring);
  g.position.set([-2.7,2.7,-2.7][i],0,[-6.6,-9,-11.6][i]);g.rotation.y=[.95,-.95,.95][i];stage.add(g);return{g,label,tx,sc,st,ring,k:null,sold:false}});
function stock(){cabs.forEach((c,i)=>{c.k=KIND[i];paint(c,i)})}
const offer=c=>{if(!POWERUPS)return null;const n=lad[c.k];return n<5?{name:STEPS[c.k][n][0],text:STEPS[c.k][n][1],price:PRICE[n],n}:hearts<lv('maxH')?{name:'Refill',text:'One heart back.',price:25,n:5}:null};
function paint(c,i){const n=lad[c.k],o=offer(c);c.sold=!o;const g=c.label.getContext('2d');g.fillStyle=CC[i];g.fillRect(0,0,512,160);g.fillStyle='#160830';g.textAlign='center';g.textBaseline='middle';const s=POWERUPS?NAME[i].toUpperCase():'JOHN 2000';let z=92;do g.font=`${z}px "Russo One",Impact,sans-serif`;while(g.measureText(s).width>470&&(z-=3));g.fillText(s,256,62);if(POWERUPS)for(let k=0;k<5;k++){g.beginPath();g.arc(256+(k-2)*52,131,16,0,7);g.fillStyle=k<n?'#160830':'#16083033';g.fill()}c.tx.needsUpdate=true;
  const h=c.sc.getContext('2d');h.fillStyle='#0a0418';h.fillRect(0,0,256,224);h.drawImage(face[[2,1,0][i]],16,0,224,224);h.fillStyle='#0a0418c0';h.fillRect(0,172,256,52);h.fillStyle=CC[i];h.textAlign='center';h.textBaseline='middle';let y=34;const t=!POWERUPS?'OUT OF ORDER':n<5?STEPS[c.k][n][0]:'MAXED OUT';do h.font=`${y}px "Russo One",Impact,sans-serif`;while(h.measureText(t).width>240&&(y-=2));h.fillText(t,128,199);c.st.needsUpdate=true;c.ring.visible=!c.sold}

// ---------- state
let mode='load', clock=0, T=0, slow=1, slowTo=1, shake=0, acid=0, acidTo=0, storming=0, stormTo=0, rainClock=0, grey=0;
let lap=1, score=0, best=0, quarters=0, hearts=3, shield=false, usedHat=false, smashed=0, dist=0;
let lane=0, gz=0, hurtT=0, fz=Math.PI, spd=0, boost=0, trip=0, airY=0, airV=0, swingT=-1, rollT=-1, swingWait=0, autoT=-9, kick=0, fireT=0, recoil=0, aimT=0, hatOn=0, deadT=0, danceN=0, bank=0, legYaw=0, passed=false, first=true, taught={}, falling=false, yaw=0, idleT=0, walk=null, vib=0, imgT=0, combo=0;
const pos=john.position, vel=V(), fly={t:0,s:0,from:V(),q:null}, tip=V(), tmp=V(), tmp2=V(), look=V(), keys=new Set();
const beat=(()=>{const n=parseInt(new URLSearchParams(location.search).get('beat'));return n>0&&n<1e8?n:0})(); try{best=+localStorage.getItem('john-best-run')||0;first=!localStorage.getItem('john-knows')}catch{}
const week=()=>lap, num=n=>Math.floor(n).toLocaleString('en-US');
const show=(id,v)=>{$(id).hidden=!v}, say=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
let bigTimer=0; function big(t,s='',ms=1400){const b=$('big');clearTimeout(bigTimer);b.className='';b.textContent=t;if(s){const e=document.createElement('small');e.textContent=s;b.append(e)}void b.offsetWidth;b.className='on';bigTimer=setTimeout(()=>b.className='off',ms)}
const cap=t=>{const c=$('cap');if(t){c.textContent=t;c.className='on'}else c.className=''};
const hint=t=>{const e=$('hint');if((e.dataset.t||'')!==(t||'')){e.dataset.t=t||'';e.textContent=t||'';e.hidden=!t}};
const pts=n=>{const was=score;score+=n;const goal=beat||best;if(goal&&!passed&&score>goal&&was<=goal){passed=true;$('score').classList.add('lead');sfx.win();big(beat?'YOU BEAT '+num(beat):'NEW BEST','',1300)}};
const smashPts=(n=25)=>{smashed++;pts(n);const e=$('snum');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};
const go=m=>{mode=m;T=0;const p=['run','calm','unlock','boss','save','won','down'].includes(m);show('hud',p);show('score',p);show('boss',m=='boss');show('buy',false);if(!['run','boss'].includes(m)){firing=false}if(m!='run'&&m!='boss'&&m!='calm')hint('');document.body.classList.toggle('bars',m=='save'&&!saveGo)};
let firing=false, saveGo=false; let shownH='';
function hearts3(){const t=hearts+'/'+quarters+'/'+lv('maxH')+shield;if(t===shownH)return;shownH=t;const h=$('hearts');h.innerHTML='';for(let i=0;i<Math.max(lv('maxH'),hearts);i++){const s=document.createElement('i');s.className=i<hearts?shield?'gold':'':'x';h.append(s)}$('qnum').textContent=quarters}

// ---------- laying the convoy: one row at a time, always with a way through
let rows=[], bots=[], bars=[], coins=[], nextRow=0, rowsLeft=0, endZ=-1e9, lastOpen=0, holes=new Set();
const slotOf=(l,z)=>Math.floor((-z+STG[l+1])/SLOT), hole=(l,z)=>holes.has(l+':'+slotOf(l,z));
const slotZ=(l,s)=>-(s*SLOT-STG[l+1]+SLOT/2); // middle of that truck
function clearTrack(){bots=[];bars=[];coins=[];rows=[];holes.clear();drones.forEach(d=>{d.on=false;d.g.visible=false});doors.forEach(d=>{d.on=false;d.g.visible=false})}
const bot=(l,z,o={})=>bots.push({l,x:X(l),y:o.y||0,z,st:1,hp:2,ph:rand(0,6),v:V(),rx:0,rz:0,t:0,...o});
const bar=(l,z,low)=>bars.push({l,z,low,on:true});
const addDrone=(l,z)=>{const d=drones.find(d=>!d.on);if(!d)return;Object.assign(d,{passed:false,on:true,l,x:X(l),z,hp:2,pop:0,ph:rand(0,6)});d.g.visible=true};
const line=(l,z,n=6,arc=0)=>{for(let i=0;i<n;i++){const k=i/(n-1);coins.push({x:X(l),y:.75+arc*Math.sin(k*Math.PI),z:z-(i-(n-1)/2)*1.35,on:true})}};
const L3=[-1,0,1], pick=a=>a[Math.floor(Math.random()*a.length)], others=l=>L3.filter(k=>k!=l);
function layRow(z,easy){const seen=lap>1?1:1-rowsLeft/rowsAll, hard=clamp((lap-1)*.2+(1-rowsLeft/rowsAll)*.35,0,1), open=pick(L3.filter(l=>Math.abs(l-lastOpen)<2)), [a,b]=others(open), pack=(l,z,n)=>{for(let i=0;i<n;i++)bot(l,z-i*2.1)}, r=Math.random(); // never two lanes away
  lastOpen=open;
  if(easy=='swipe'){bar(0,z);line(1,z,5);lastOpen=1;return}if(easy=='bots'){pack(lastOpen,z,2);return}if(easy=='jump'){L3.forEach(l=>bar(l,z,true));line(lastOpen,z,5,1.25);return}
  const g0=lap==1&&!layRow.g?14:0;if(doorIn>0&&--doorIn==0&&addDoor(z-8-g0)){layRow.g=1;doorIn=4+Math.floor(rand(0,2.99));nextRow-=9+g0;if(lap>1&&Math.random()<.35+hard*.5||lap==1&&seen>.75)pack(open,z+9,1+(Math.random()<hard?1:0));return}
  if(rollIn>0&&--rollIn==0){rollIn=3+Math.floor(rand(0,2.99));if(Math.random()<.5){L3.forEach(l=>addDrone(l,z));line(open,z,6)}else{addDrone(open,z);bar(a,z);bar(b,z)}return}
  if(r<.30){bar(a,z);bar(b,z);line(open,z,5);if(Math.random()<hard*.8)pack(open,z-7,1)}
  else if(r<.46){L3.forEach(l=>bar(l,z,true));line(open,z,5,1.25)}
  else if(r<.82){pack(pick(L3),z,1+Math.floor(rand(0,1.6+hard*1.4)));if(Math.random()<hard*.6)bar(pick(L3),z-7.5,Math.random()<.5)}
  else if(rowsLeft>2){holes.add(a+':'+slotOf(a,z));bar(b,z,Math.random()<.4);line(open,z,5)}else{bar(a,z);bar(b,z)}}
let doorIn=0, rollIn=0;
let rowsAll=26;
function startRun(){clearTrack();shield=!!lv('shield');rowsAll=rowsLeft=Math.min(38,22+lap*3);nextRow=pos.z-(first&&lap==1?26:34);lastOpen=0;teach=first&&lap==1?['swipe','bots','jump']:[];layRow.g=lap>1;doorIn=lap==1?Math.floor(rowsAll*.3):3;rollIn=lap==1?Math.floor(rowsAll*.55):4;endZ=-1e9;stage.visible=false;G.gone=true;G.g.visible=false;go('run');snd.setMusic('play');big('WEEK '+week(),'',1500)}
let teach=[];
function feed(){const gap=()=>15*Math.min(1.25,1+.0*lap)*(teach.length?1.5:1);while(rowsLeft>0&&nextRow>pos.z-95){layRow(nextRow,teach.shift());rowsLeft--;nextRow-=gap();if(rowsLeft==0)endZ=nextRow-12}
  if(rowsLeft==0&&!stage.visible&&endZ>-1e8){stage.visible=true;stage.position.set(0,.02,endZ);G.z=endZ-SL+2.0;G.gone=false;G.open=false;G.t=0;G.g.position.set(0,0,G.z);G.g.visible=true;G.g.userData.reset();G.g.userData.glow('#ffe14a',1.5);stock()}
  const back=pos.z+9;bots=bots.filter(b=>b.st&&b.z<back+6);bars=bars.filter(b=>b.z<back);coins=coins.filter(c=>c.on&&c.z<back);for(const d of drones)if(d.on&&d.z>back){d.on=false;d.g.visible=false}}

// ---------- hitting things
const near=(b,z0,z1)=>{const d=pos.z-b.z;return d>z0&&d<z1};
function smash(b,dir=0,far=1){if(b.st!=1)return;b.st=2;b.t=0;b.far=far;b.v.set(dir*7+rand(-1,1),4.5+rand(0,2),-(spd+22));smashPts();combo++;tmp.set(b.x,.9,b.z);shards.burst(tmp,14,'#ffffff',8,.9);shards.burst(tmp,8,'#ff4fb4',6);sfx.whack();shake=Math.max(shake,.22)}
function popDrone(d){d.on=false;d.g.visible=false;tmp.set(d.x,1.5,d.z);shards.burst(tmp,24,'#ff4fb4',8);shards.burst(tmp,10,'#35e6ff',7);sfx.boom();smashPts();shake=Math.max(shake,.15)}
function swing(dir=0){if(swingT>=0&&swingT<.16)return;swingT=0;setGrab('club');cur===act.Swing&&(cur=null);play('Swing',.04,2.9,.54);sfx.swing();autoT=clock+.42;kick=dir}
// anything in reach during a swing goes flying
function strike(){const wide=lv('giant'), z1=3.3+lv('reach')*1.1;let hit=0;const inX=x=>Math.abs(x-pos.x)<1.15+(wide?LX:0);
  for(const b of bots)if(b.st==1&&inX(b.x)&&near(b,-1.0,z1)){smash(b,kick);hit++}
  if(hit){sfx.bonk();slow=Math.min(slow,.35);boost=Math.min(5,boost+.7*hit);shake=Math.max(shake,.3);if(lv('chord')){for(const l of lv('chordAll')?L3:[lane])shock.push({x:X(l),z:pos.z,d:0,max:lv('chord')*17});sfx.volley()}if(hit>2)big(pick(['STRIKE!','FUNKY!','LOUD!']),'',700);taught.bots=1}return hit}
const shock=[];
const hits=[];
function lose(why,z){if(hurtT>0||!['run','boss'].includes(mode))return;if(shield){shield=false;hurtT=1.2;shake=.4;slow=.4;sfx.hat();ripple(pos);shards.burst(tmp.set(pos.x,1.2,pos.z),34,'#ffe14a',9);big('UNTOUCHABLE','',800);return}hits.push(why+' w'+lap+' '+[...bots.filter(b=>b.st==1&&near(b,-3,16)).map(b=>'B'+b.l+'@'+(pos.z-b.z).toFixed(0)),...bars.filter(b=>b.on&&near(b,-3,16)).map(b=>(b.low?'l':'W')+b.l+'@'+(pos.z-b.z).toFixed(0)),...doors.filter(d=>d.on&&!d.open).map(d=>'D@'+(pos.z-d.z).toFixed(0)+'hp'+d.hp)].join(' '));hearts--;combo=0;hurtT=1.5;boost=0;trip=.5;shake=.6;slow=.25;sfx.hurt();$('red').style.opacity=.9;shards.burst(tmp.set(pos.x,1.2,pos.z),20,'#ff2f4f',7);if(hearts<=0){if(!usedHat)lastChance();else gameOver()}}
function gameOver(){hearts=0;rollT=-1;phil.visible=false;go('down');deadT=0;play('Knock',.08,1.2);setGrab('float');snd.setRain(0);snd.setMusic('off');snd.muffle(false);slowTo=.45;warn.forEach(w=>w.visible=false)}
function over(){go('over');slowTo=1;acidTo=stormTo=0;const s=Math.floor(score),top=s>best;if(top){best=s;try{localStorage.setItem('john-best-run',best)}catch{}}say('fin',num(s));say('stats',beat?(s>beat?'You beat '+num(beat)+'!':num(beat-s+1)+' more to beat '+num(beat)):top?'New best! Week '+week():'Best: '+num(best));$('end').classList.toggle('top',beat?s>beat:top);show('end',true);if(top||beat&&s>beat){cur&&cur.stop();cur=null;play('Dance',.0,1,6.5);snd.setMusic('traffic')}$('again').focus({preventScroll:true})}

// ---------- the rain: three lanes, big drops, at least one lane is always safe
const vol={on:false,t:0,lanes:[],n:0,left:0,warnT:.8,gapT:.4,hit:null};
function rainGo(n,w,g,hit){Object.assign(vol,{on:true,t:-.35,n:0,left:n,warnT:w,gapT:g,hit,lanes:[]});stormTo=1;acidTo=.8;snd.setRain(.05);sfx.thunder()}
function rainStop(){vol.on=false;warn.forEach(w=>w.visible=false);stormTo=0;acidTo=0;snd.setRain(0)}
function rainStep(dt){dropsP.begin();if(vol.on){vol.t+=dt;if(!vol.lanes.length&&vol.t>0){if(vol.left<=0){vol.on=false;const f=vol.done;vol.done=null;f&&f()}else{const safe=pick(vol.last===undefined?L3:L3.filter(l=>Math.abs(l-vol.last)<2||Math.random()<.35)),two=Math.random()<.75;vol.lanes=two?others(safe):[lane];if(!two&&vol.lanes[0]==safe)vol.last=safe;vol.last=safe;vol.t=0;vol.left--;sfx.zap()}}
    if(vol.lanes.length){const k=vol.t/vol.warnT;L3.forEach((l,i)=>{const w=warn[i],on=vol.lanes.includes(l);w.visible=on;if(!on)return;w.position.set(X(l),.05,pos.z-.6);w.userData.a.opacity=.16+.42*(k>.55?(Math.sin(clock*42)>0?1:.3):k);w.userData.b.scale.setScalar(Math.max(.05,2.1-1.1*k));w.userData.b.position.z=.6;const y=(vol.warnT-vol.t)*40;if(y<20)for(const[dx,dz,s]of[[0,0,1.5],[-.55,-1.6,.8],[.5,1.3,.7]])dropsP.put(X(l)+dx,Math.max(0,y)+.3,pos.z+dz,s,s,s)});
      if(vol.t>=vol.warnT){for(const l of vol.lanes){shards.burst(tmp.set(X(l),.2,pos.z),18,'#a6ff3d',9,1.2)}sfx.slam();shake=Math.max(shake,.3);const wet=vol.lanes.some(l=>Math.abs(X(l)-pos.x)<LX*.55);vol.lanes=[];vol.t=-vol.gapT;vol.n++;warn.forEach(w=>w.visible=false);if(wet)vol.hit();else{pts(10);sfx.tele()}}}}dropsP.end()}

// ---------- the hat. Only the ghosts can bring it, and only once
function lastChance(){phil.visible=false;rollT=-1;usedHat=true;hearts=0;saveGo=false;const was=mode;go('save');lastChance.was=was;lastChance.n=0;firing=false;vol.on=false;warn.forEach(w=>w.visible=false);slowTo=1;snd.setMusic('rain');snd.muffle(false);acidTo=.7;stormTo=.5;airY=0;airV=0;swingT=-1;setGrab('float');play('Meditate',.3);sfx.slow();ghosts.forEach((g,i)=>{g.visible=true;g.userData.fade(0)})}
function saveStep(dt){const t=T,s=lastChance;const at=(n,k,f)=>{if(t>k&&s.n<n){s.n=n;f()}};
  if(!saveGo){at(1,.5,()=>{sfx.choir();sfx.ghost()});at(2,.9,()=>cap('Wear the hat, John.'));at(3,2.1,()=>{hatOn=1;sfx.hat();ripple(pos);shards.burst(head.getWorldPosition(V()).add(V(0,.25,0)),20,'#ffe9a8',4,.6)});
    const e=ease((t-.4)/1.2),b=Math.sin(clock*1.7)*.06;[[.75,-.2],[-1.5,-1.3],[1.75,-1.5]].forEach(([x,z],i)=>{const g=ghosts[i];g.position.set(pos.x+x,.15+2.2*(1-e)+(i?-b:b),pos.z+z);g.rotation.y=.2*(i-1);g.userData.fade(.85*ease((t-.4)/.8)*(1-ease((t-2.4)/.6)))});
    if(t>2.9){saveGo=true;cap('');bots.forEach(b=>{if(b.z>pos.z-30)b.st=0});bars.forEach(b=>{if(b.z>pos.z-30)b.on=false});coins.forEach(c=>{if(c.z>pos.z-30)c.on=false});drones.forEach(d=>{if(d.on&&d.z>pos.z-30){d.on=false;d.g.visible=false}});doors.forEach(d=>{if(d.on&&d.z>pos.z-30){d.on=false;d.g.visible=false}});ghosts.forEach(g=>g.visible=false);document.body.classList.remove('bars');big('RAIN DODGE','',900);cur&&cur.stop();cur=null;play('Idle',0);vol.last=lane;rainGo(8,.95,.28,()=>{sfx.hurt();shake=.7;$('red').style.opacity=.9;vol.on=false;hatOn=0;gameOver()});vol.done=saved}}
  else{vol.warnT=Math.max(.46,.95-vol.n*.065);if(!vol.on&&mode=='save'&&vol.done===null&&T>3.2){}}}
function saved(){hatOn=0;shards.burst(head.getWorldPosition(V()),20,'#ffe9a8',5,.7);sfx.win();hearts=1;hurtT=2;boost=0;rainStop();setGrab('gun');cur&&cur.stop();cur=null;const w=lastChance.was;if(w=='boss'){go('boss');snd.setMusic('boss');phil.visible=true;P.x=0;P.y=3.62;P.z=pos.z-15;bossRain()}else{bots.forEach(b=>{if(b.z>pos.z-24)b.st=0});bars.forEach(b=>{if(b.z>pos.z-20)b.on=false});drones.forEach(d=>{if(d.on&&d.z>pos.z-24)popDrone(d)});doors.forEach(d=>{if(d.on&&!d.open&&d.z>pos.z-26)openDoor(d)});go('run');snd.setMusic('play')}$('red').style.opacity=0}
function teleport(){for(let i=0;i<1;i++)afterimage(.95);sfx.tele();const P=[['Meditate',.3],['Jump',.75],['Aim',.2],['Surf',.4],['Dance',rand(1,14)],['Idle',2],['Swing',rand(.7,1.3)],['Wave',.2]];const[n,t]=P[(danceN=(danceN+1+Math.floor(rand(0,P.length-1)))%P.length)];cur&&cur.stop();cur=null;play(n,0,.2,t)}

// ---------- the rest stop
function enterCalm(){go('calm');rollT=-1;swingT=-1;falling=false;firing=false;snd.setMusic('rain');boost=0;walk=null;idleT=0;clearTrack();setGrab('gun');hurtT=0;yaw=0;if(!POWERUPS&&hearts<3){hearts++;sfx.hat();ripple(pos)}big(pick(['TAKE FIVE','SHOP LOCAL','HYDRATE']),'',1300)}
function calmStep(dt){let mx=(keys.has('r')?1:0)-(keys.has('l')?1:0)+stick.x,mz=(keys.has('d')?1:0)-(keys.has('u')?1:0)+stick.y,m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m;m=1}if(m<.15)m=0;if(m)walk=null;const c=Math.cos(yaw),s=Math.sin(yaw);let wx=mx*c+mz*s,wz=-mx*s+mz*c;
  if(!m&&walk){const dx=walk.x-pos.x,dz=walk.z-pos.z,l=Math.hypot(dx,dz);if(l<.18)walk=null;else{wx=dx/l;wz=dz/l;m=1}}
  const v=2.9;vel.x+=((m?wx*v:0)-vel.x)*damp(12,dt);vel.z+=((m?wz*v:0)-vel.z)*damp(12,dt);pos.x+=vel.x*dt;pos.z+=vel.z*dt;pos.x=clamp(pos.x,-SW/2+.4,SW/2-.4);pos.z=clamp(pos.z,G.z+3.6,endZ-.6);
  for(const c of cabs){tmp.setFromMatrixPosition(c.g.matrixWorld);const dx=pos.x-tmp.x,dz=pos.z-tmp.z,l=Math.hypot(dx,dz)||1;if(l<.86){pos.x=tmp.x+dx/l*.86;pos.z=tmp.z+dz/l*.86}}
  const sp=Math.hypot(vel.x,vel.z);let want=fz;if(sp>.4){want=Math.atan2(vel.x,vel.z);idleT=0}else idleT+=dt;spd=sp;
  let nr=null,bd=1.75;for(const c of cabs){tmp.set(0,0,.9).applyMatrix4(c.g.matrixWorld);const l=Math.hypot(tmp.x-pos.x,tmp.z-pos.z);if(l<bd&&!c.sold){bd=l;nr=c}}calmStep.c=nr;if(nr&&sp<.4){tmp.setFromMatrixPosition(nr.g.matrixWorld);want=Math.atan2(tmp.x-pos.x,tmp.z-pos.z)}
  fz=wrap(fz+wrap(want-fz)*damp(11,dt));if(T<.35)play('RunAim',.2,1);else play(sp>.4?'Walk':'Idle',.2,sp>.4?clamp(sp/1.5,.7,2):1);if(cur===act.Walk||cur===act.Idle)setGrab('back');
  show('buy',!!nr);if(nr){const o=offer(nr);say('bname2',o.name);say('beff',o.text);say('bprice',o.price+' quarters');say('bstep',o.n<5?NAME[KIND.indexOf(nr.k)]+' '+(o.n+1)+' of 5':'');$('buy').classList.toggle('poor',quarters<o.price)}hint(!nr&&T>2.2&&pos.z>endZ-5&&!lad.swing&&!lad.shoot&&!lad.funk&&lap==1?(touch?'Drag to walk':'WASD to walk'):'');
  if(pos.z<G.z+5.2&&Math.abs(pos.x)<3)unlock()}
function buy(){const c=calmStep.c,o=c&&offer(c);if(mode!='calm'||!o)return;if(quarters<o.price){sfx.ting();$('buy').classList.remove('no');void $('buy').offsetWidth;$('buy').classList.add('no');return}quarters-=o.price;const i=cabs.indexOf(c);if(o.n<5){lad[c.k]++;if(c.k=='funk')hearts=Math.min(lv('maxH'),hearts+1)}else hearts=Math.min(lv('maxH'),hearts+1);cabs.forEach(paint);sfx.clunk();setTimeout(()=>sfx.win(),120);ripple(pos);shards.burst(tmp.setFromMatrixPosition(c.g.matrixWorld).setY(1.6),24+lad[c.k]*10,CC[i],7+lad[c.k]);shake=.1+lad[c.k]*.08;big(o.name.toUpperCase(),lad[c.k]==5&&o.n<5?NAME[i]+' maxed out':'',1100);idleT=0;if(o.n<5&&lad[c.k]==5){sfx.unlock();slow=.3}}
function unlock(){go('unlock');walk=null;fly.t=0;fly.s=0;setGrab('club');cur===act.Swing&&(cur=null);play('Swing',.08,1.75,.44);sfx.swing()}
// where the keytar is on its way to the lock and back
const B0=V(),B1=V(),B2=V(),B3=V(),bez=(t,o)=>{const u=1-t;return o.set(0,0,0).addScaledVector(B0,u*u*u).addScaledVector(B1,3*u*u*t).addScaledVector(B2,3*u*t*t).addScaledVector(B3,t*t*t)}, qA=new THREE.Quaternion(), qB=new THREE.Quaternion(), FZ=V(0,0,1), mL=new THREE.Matrix4();
const LET=.2, FLY=.75, IN=.14, TURN=.26, HOLD=.25;
function flight(){const t=fly.t-LET,hy=5.45,hz=G.z;if(t<0)return;if(!fly.s){fly.s=1;fly.from.copy(keytar.position);fly.q=keytar.quaternion.clone();sfx.boost()}if(t>FLY+IN+TURN+HOLD)return;
  B0.copy(fly.from);B3.set(0,hy,hz+2.3);B1.set(fly.from.x*.8,fly.from.y-.1,fly.from.z-1.6);B2.set(fly.from.x>0?2.4:-2.4,hy+1.9,hz+4);const k=Math.min(1,t/FLY),e=k<.5?2*k*k:1-(2-2*k)**2/2;bez(e,tP);bez(Math.min(1,e+.02),tmp);if(e<.97)tmp.sub(tP).normalize();else tmp.set(0,0,-1);tmp.lerp(tmp2.set(0,0,-1),ease((k-.72)/.28)).normalize();mL.lookAt(tmp,tmp2.set(0,0,0),UP);tQ.setFromRotationMatrix(mL);tQ.multiply(qB.setFromAxisAngle(FZ,ease((k-.15)/.75)*Math.PI*2));if(t<.14)tQ.slerpQuaternions(fly.q,qA.copy(tQ),ease(t/.14));
  if(k>=1){tP.z=hz+2.3-1.6*ease((t-FLY)/IN);const w=ease((t-FLY-IN)/TURN)*Math.PI/2;tQ.multiply(qB.setFromAxisAngle(FZ,-w));G.g.userData.plate.rotation.z=w*.5}tS.setScalar(THREE.MathUtils.lerp(1,2.4,ease(k*1.15)))}
function unlockStep(dt){fly.t+=dt;const t=fly.t,at=(n,k,f)=>{if(t>k&&fly.s<n){fly.s=n;f()}};if(t>=LET&&grab=='club')setGrab('fly');if(t>.6&&cur===act.Swing)play('Idle',.2);vel.multiplyScalar(1-damp(8,dt));
  at(2,LET+FLY+IN*.6,()=>{sfx.clunk();shake=.25;shards.burst(tmp.set(0,5.4,G.z+.4),18,'#ffe14a',6)});at(3,LET+FLY+IN+.04,()=>sfx.ratchet());at(4,LET+FLY+IN+TURN,()=>{G.open=true;G.t=0;G.g.userData.glow('#4fffb0',1.7);sfx.unlock();shake=.35;shards.burst(tmp.set(0,5.2,G.z+.5),34,'#4fffb0',10,1.3);big('KEY. TAR.','',900)});
  if(t>LET+FLY+IN+TURN+HOLD){if(grab=='fly'){setGrab('gun');kBlend=-1.2;sfx.boost()}play('RunAim',.2,1.2);pos.z-=dt*8;pos.x+=(0-pos.x)*damp(4,dt);spd=8;fz=wrap(fz+wrap(Math.PI-fz)*damp(12,dt));if(pos.z<G.z-1.2)bossStart()}}

// ---------- Phil
const P={st:'far',t:0,f:0,max:1,hits:0,l:0,x:0,y:0,z:0,sq:1,hop:0,ry:0};
function bossStart(){lane=0;G.gone=true;clearTrack();P.hits=0;P.st='talk';P.t=0;P.x=0;phil.visible=boom.visible=true;go('boss');snd.setMusic('boss');big('PHIL','',1300);P.max=P.f=18+5*lap;hint('')}
function bossRain(){P.st='rain';P.t=0;P.f=P.max;const h=P.hits;vol.done=null;rainGo(99,Math.max(.5,1.02-.09*h-.08*(lap-1)),Math.max(.12,.42-.07*h-.05*(lap-1)),()=>lose('rain'))}
function philDown(){rainStop();P.st='fall';P.t=0;P.l=pick(L3.filter(l=>l!=lane));P.sx=P.x;big(pick(['NOW!','GET HIM!','SWING!']),'',700);sfx.lasersOff();shake=.4;shards.burst(tmp.set(P.x,P.y+1,P.z),26,'#c06bff',8);slow=.4}
function hitPhil(){P.hits++;P.st='flung';P.t=0;P.sx=P.x;slow=.12;shake=.8;smashPts(150);sfx.bonk();sfx.boom();shards.burst(tmp.set(P.x,1.2,P.z),40,'#ffe14a',12,1.4);ripple(tmp.setY(.1));boost=0;taught.phil=1;hint('');if(P.hits>=3){slowTo=.3}else big(['','ONE','TWO'][P.hits],'',700)}
function bossStep(dt){P.t+=dt;const bz=pos.z-13.5;boom.position.set(0,1.95+Math.sin(clock*2)*.06,bz-1.4);boom.scale.setScalar(1+.05*Math.max(0,Math.sin(clock*13.2)));for(const r of boom.userData.reels)r.rotation.z-=dt*4;const home=()=>{P.x+=(Math.sin(clock*.9)*1.2-P.x)*damp(3,dt);P.y+=(3.62-P.y)*damp(6,dt);P.z=bz-1.4};P.ry=0;
  if(P.st=='talk'){P.x=0;P.y=3.62+(P.t<.5?(1-P.t/.5)*6:0);P.z=bz-1.4;P.sq=1+.12*Math.sin(clock*20)*(P.t>.5?1:0);if(P.t>1.5)bossRain()}
  else if(P.st=='rain'){home();P.sq=1+.06*Math.sin(clock*(9+vol.n))+(P.hit||0)*.12;P.hit=Math.max(0,(P.hit||0)-dt*6);if(P.t>1&&!taught.phil)hint(touch?'Hold to shoot':'Hold J to shoot');if(P.f<=0)philDown()}
  else if(P.st=='fall'){const k=Math.min(1,P.t/.5);P.x=THREE.MathUtils.lerp(P.sx,X(P.l),k);P.z=THREE.MathUtils.lerp(bz-1.4,pos.z-2.5,k);P.y=3.62*(1-k)+Math.sin(k*Math.PI)*1.6;P.sq=1;if(k>=1){P.st='loose';P.t=0;P.hop=0;sfx.thud();shake=.3}}
  else if(P.st=='loose'){const every=Math.max(.42,.95-.12*P.hits-.08*(lap-1));P.hop+=dt;if(P.hop>every){P.hop=0;const o=L3.filter(l=>l!=P.l&&Math.abs(l-P.l)<2);P.l=pick(o)}P.x+=(X(P.l)-P.x)*damp(16,dt);P.z=pos.z-2.4;P.y=Math.abs(Math.sin(P.hop/every*Math.PI))*.5;P.sq=1+.1*Math.sin(clock*24);P.ry=Math.sin(clock*9)*.5;if(!taught.phil)hint(touch?'Swipe into him':'Move into him');
    if(clock<autoT&&Math.abs(P.x-pos.x)<1.25+(lv('giant')?1.0:0))hitPhil();else if(P.t>4.6){P.st='back';P.t=0;P.sx=P.x;big(pick(['TOO SLOW','NOPE','CLASSIC PHIL']),'',900);sfx.zap()}}
  else if(P.st=='back'||P.st=='flung'&&P.hits<3){const k=Math.min(1,P.t/(P.st=='back'?.7:1.0));P.x=THREE.MathUtils.lerp(P.sx,0,k);P.z=THREE.MathUtils.lerp(pos.z-2.4,bz-1.4,k);P.y=3.62*k+Math.sin(k*Math.PI)*(P.st=='back'?2.5:6);P.ry=P.st=='back'?0:k*Math.PI*6;if(k>=1){sfx.slam();bossRain()}}
  else if(P.st=='flung'){P.x=P.sx;P.y+=dt*16;P.z-=dt*18;P.ry+=dt*20;if(P.t>.55)won()}
  $('bhp').style.width=clamp((P.st=='rain'||P.st=='talk'?P.f/P.max:0)*100,0,100)+'%';[...$('pips').children].forEach((e,i)=>e.className=i<P.hits?'x':'')}
// he dances. Phil comes up behind him and sees his shadow
function won(){go('won');won.n=0;slowTo=1;pts(500*lap);warn.forEach(w=>w.visible=false);snd.setMusic('traffic');setGrab('float');cur&&cur.stop();cur=null;play('Dance',.0,1,[.4,6.5,11,3.6,9][danceN++%5]);P.st='gone';phil.visible=false;ripple(pos);sfx.win();big('YOU GOT HIM','',1700)}
function wonStep(dt){const t=T,at=(n,k,f)=>{if(t>k&&won.n<n){won.n=n;f()}};spd=9;pos.z-=dt*9;fz=wrap(fz+wrap(.1-fz)*damp(8,dt));boom.position.y-=dt*(boom.position.y>-8?6:0);
  at(1,2.5,()=>{phil.visible=true;P.st='pop';P.t=0;sfx.pop();sfx.slow();shards.burst(tmp.set(pos.x+1.05,.2,pos.z-1.7),16,'#8a5a3a',5)});at(2,3.3,()=>{gloom.visible=true;sfx.slam()});at(3,3.7,()=>{big('SIX MORE DAYS OF WINTER','',1500);sfx.thunder();shake=.5;acidTo=.5});
  if(won.n>=1){P.t+=dt;P.x=pos.x+1.05;P.z=pos.z-1.7;P.y=-1.5+1.5*Math.min(1,P.t*5)-(t>5.1?(t-5.1)*7:0);P.sq=1+.1*Math.sin(clock*22)*(t>3.7?1:0);P.ry=-.2}
  if(gloom.visible){const k=ease((t-3.3)/.7);gloom.position.set(pos.x*.4,.045,pos.z+1.2);gloom.scale.set(3.4*k+.01,5.5*k+.01,1)}
  if(t>5.5){gloom.visible=phil.visible=boom.visible=false;acidTo=0;lap++;lane=0;setGrab('gun');cur&&cur.stop();cur=null;play('RunAim',0);fz=Math.PI;hurtT=1;startRun()}}

// ---------- start
function reset(){clearTrack();for(const k in lad)lad[k]=0;shield=false;lap=1;score=smashed=quarters=dist=boost=trip=0;hearts=3;usedHat=passed=saveGo=falling=false;hatOn=0;hat.visible=false;lane=0;rollT=-1;pos.set(0,0,0);vel.set(0,0,0);gz=0;airY=airV=0;swingT=-1;hurtT=0;slow=slowTo=1;fz=Math.PI;acidTo=stormTo=0;vol.on=false;vol.done=null;vol.last=undefined;warn.forEach(w=>w.visible=false);bolts.a=[];shock.length=0;phil.visible=boom.visible=gloom.visible=stage.visible=G.g.visible=false;G.gone=true;P.st='far';ghosts.forEach(g=>g.visible=false);images.forEach(r=>r.visible=false);snd.muffle(false);snd.setRain(0);$('score').classList.remove('lead');say('goal',beat?'Beat '+num(beat):'');show('end',false);cap('');setGrab('gun')}
function start(){reset();show('menu',false);cur&&cur.stop();cur=null;play('RunAim',0,1.2);keytar.position.set(pos.x+.35,3.1,pos.z-.5);kBlend=-2;startRun();canvas.focus({preventScroll:true})}

// ---------- input: swipe, tap, hold
const stick={x:0,y:0}, touches=new Map(), playing=()=>mode=='run'||mode=='boss'||mode=='save'&&saveGo;
function move(d){if(!playing())return;const n=clamp(lane+d,-1,1);taught.swipe=1;if(n==lane){bank=d*.3;return}lane=n;if(mode=='save'){teleport();pos.x=X(lane);return}autoT=clock+.42;kick=d;if(target1(n)||mode=='boss'&&P.st=='loose')swing(d);else sfx.jump()}
const target1=l=>bots.some(b=>b.st==1&&Math.abs(b.x-X(l))<.6&&near(b,-1.2,4.6));
function jump(){if(!playing()||mode=='save'||falling)return;if(airY<=.12){if(rollT>=0){rollT=-1;setGrab('gun')}airV=8.0;airY=.02;taught.jump=1;sfx.jump();cur===act.Jump&&(cur=null)}}
const ROLL=.62;
function roll(){if(!playing()||mode=='save'||falling)return;if(airY>.15)airV=-16;if(rollT>=0&&rollT<ROLL*.6)return;rollT=0;if(swingT>=0){swingT=-1}setGrab('club');sfx.swing()}
function tap(){if(rollT>=0)rollT=-1;if(mode=='run'||mode=='boss'){swing(0)}}
canvas.addEventListener('pointerdown',e=>{e.preventDefault();if(mode=='menu'||mode=='over')return;try{canvas.setPointerCapture(e.pointerId)}catch{}touches.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:clock,moved:false,hold:false})});
canvas.addEventListener('pointermove',e=>{const t=touches.get(e.pointerId);if(!t)return;const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(mode=='calm'){const l=Math.hypot(e.clientX-t.x0,e.clientY-t.y0);if(l>10)t.moved=true;if(t.moved){const k=Math.min(1,l/46)/(l||1);stick.x=(e.clientX-t.x0)*k;stick.y=(e.clientY-t.y0)*k}return}
  // one swipe is one move, however long it is: lift the finger to move again. While holding to shoot, a pause does the same job
  if(t.done){if(t.hold&&clock-t.last>.16){t.done=false;t.x=t.lx;t.y=t.ly}t.last=clock;t.lx=e.clientX;t.ly=e.clientY;return}
  if(Math.hypot(dx,dy)<(t.hold?40:30))return;t.moved=t.done=true;t.last=clock;t.lx=e.clientX;t.ly=e.clientY;if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else if(dy<0)jump();else roll()});
const up=e=>{const t=touches.get(e.pointerId);if(!t)return;touches.delete(e.pointerId);if(mode=='calm'){stick.x=stick.y=0;if(!t.moved)walkTo(e.clientX,e.clientY);return}if(t.hold)return;if(!t.moved&&clock-t.t<.3&&e.type=='pointerup')tap()};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
const ray=new THREE.Raycaster(), floor=new THREE.Plane(UP,0);
function walkTo(x,y){ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},cam);let best=null,bd=1e9;for(const c of cabs){tmp.setFromMatrixPosition(c.g.matrixWorld).setY(1);const d=ray.ray.distanceToPoint(tmp);if(d<.7&&tmp.distanceTo(cam.position)<bd){bd=tmp.distanceTo(cam.position);best=c}}if(best)walk=V(0,0,1.15).applyMatrix4(best.g.matrixWorld).setY(0);else{const p=ray.ray.intersectPlane(floor,V());if(p)walk=p}if(walk){walk.x=clamp(walk.x,-SW/2+.5,SW/2-.5);walk.z=clamp(walk.z,G.z+4,endZ-1)}}
const MOVE={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'}; let kFire=false;
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT'||e.metaKey||e.ctrlKey||e.altKey)return;const c=e.code,k=MOVE[c];if((k||c=='Space')&&mode!='menu'&&mode!='over')e.preventDefault();if(e.repeat)return;if(k)keys.add(k);if(mode=='menu')return;if(mode=='over'){if(c=='KeyR')start();return}snd.unlock();if(mode=='calm'){if(c=='Enter'||c=='Space'||c=='KeyE')buy();return}if(k=='l')move(-1);if(k=='r')move(1);if(k=='u'||c=='Space')jump();if(k=='d')roll();if(c=='KeyK')tap();if(c=='KeyJ'||c=='ShiftLeft'||c=='ShiftRight')kFire=true});
addEventListener('keyup',e=>{const k=MOVE[e.code];if(k)keys.delete(k);if(e.code=='KeyJ'||e.code.startsWith('Shift'))kFire=false}); addEventListener('blur',()=>{keys.clear();touches.clear();kFire=false;stick.x=stick.y=0});
$('buy').addEventListener('click',()=>{snd.unlock();buy()}); $('start').addEventListener('click',()=>{snd.unlock();start()}); $('again').addEventListener('click',()=>{snd.unlock();start()});
let muted=false; $('mute').addEventListener('click',()=>{muted=!muted;snd.unlock();snd.mute(muted);$('mute').setAttribute('aria-pressed',!muted);$('waves').style.display=muted?'none':''});
// the soundtrack stays on its owner's computer, which hands it over for the right code. This device then remembers it
const db=f=>new Promise((y,n)=>{const r=indexedDB.open('john2000',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onerror=()=>n(r.error);r.onsuccess=()=>{const q=f(r.result.transaction('f','readwrite').objectStore('f'));q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)}});
const askJacket=async c=>{const one=async n=>{try{const r=await fetch(pack.song.replace(/\/song$/,'/jacket'+(n>1?n:'')),{method:'POST',body:c,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(45000)});if(r.status!=200)return r.status;const b=await r.blob();await db(o=>o.put(b,'jacket'+(n>1?n:''))).catch(()=>{});if(window.gotJacket)await window.gotJacket(b,n);return 200}catch{return 0}};const a=await one(1);if(a!=200&&a!=204)return a;const b=await one(2);return b==200?200:a};
let noteT=0;const sayNote=t=>{$('note').textContent=t;clearTimeout(noteT);if(t.startsWith('Soundtrack on'))noteT=setTimeout(()=>{$('note').textContent=''},5000)}, songOn=()=>{show('song',false);show('codebox',false);sayNote('Soundtrack on')};
$('song').addEventListener('click',()=>{show('song',false);show('codebox',true);$('code').focus()});
// one code, typed once: it brings the song and the pictures, and this device keeps it so new pictures turn up by themselves
const keepCode=c=>db(o=>o.put(c,'code')).catch(()=>{});
const getSong=async c=>{let b=null;try{const r=await fetch(pack.song,{method:'POST',body:c,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(45000)});if(!r.ok)return r.status;sayNote('Loading soundtrack');b=await r.arrayBuffer();await snd.useSong(b)}catch{return 0}songOn();if(mode=='menu'||typeof hub!='undefined'&&hub)snd.setMusic('menu');db(o=>o.put(b,'song')).catch(()=>{});return 200};
const freshen=c=>askJacket(c).then(r=>{if(r==200||r==204){keepCode(c);db(o=>o.put(Date.now(),'seen')).catch(()=>{})}else if(r==403)db(o=>o.delete('code')).catch(()=>{});return r});
$('codebox').addEventListener('submit',async e=>{e.preventDefault();const c=$('code').value.trim();if(!c||$('codego').disabled)return;snd.unlock();$('codego').disabled=true;sayNote('Checking');const r=await getSong(c);
  if(r==200){$('code').blur();keepCode(c);freshen(c).then(q=>{if(q==200)sayNote('Soundtrack on. Beat Phil for the secret skins')})}
  else sayNote(r==403?"That code isn't right. Try again":r==429?'Too many wrong tries. Wait 15 minutes':"The soundtrack isn't available right now. You can still play");$('codego').disabled=false});
if(window.gotJacket)(async()=>{try{const c=await db(o=>o.get('code'));if(!c)return;const[a,b,t]=[await db(o=>o.get('jacket')),await db(o=>o.get('jacket2')),await db(o=>o.get('seen'))];if(!a||!b||!(Date.now()-t<432e5))setTimeout(()=>freshen(c),1500)}catch{}})();
try{db(o=>o.get('song')).then(b=>{if(b)snd.useSong(b).then(songOn).catch(()=>{})}).catch(()=>{})}catch{}


$('share').addEventListener('click',async()=>{const gh=/github\.io$/.test(location.hostname),s=Math.floor(score),url=gh?location.origin+location.pathname+'?beat='+s+location.hash:'',text=`John scored ${num(s)}. Beat that.`,all=(text+' '+url).trim(),b=$('share'),was='Text it';
  try{if(navigator.share){await navigator.share(url?{text,url}:{text});return}}catch(e){if(e.name=='AbortError')return}if(touch){location.href='sms:?&body='+encodeURIComponent(all);return}try{await navigator.clipboard.writeText(all);b.textContent='Copied'}catch{b.textContent="Couldn't copy"}setTimeout(()=>b.textContent=was,1600)});
document.addEventListener('visibilitychange',()=>snd.pause(document.hidden)); for(const t of['contextmenu','gesturestart','dblclick'])document.addEventListener(t,e=>e.preventDefault());

// a forward roll: tuck him into a ball, then turn the whole ball over once
const ballC=V(), XA=V(1,0,0), tuckB=[['Spine',.55],['Spine1',.5],['Spine2',.45],['Neck',.5],['Head',.35],['LeftUpLeg',-2.15],['RightUpLeg',-2.0],['LeftLeg',2.25],['RightLeg',2.1],['LeftFoot',.5],['RightFoot',.5],['LeftArm',.3,1],['RightArm',.3,1],['LeftForeArm',0],['RightForeArm',0]].map(([n,x,k])=>[bone(n),x,k]).filter(q=>q[0]), wq=new THREE.Quaternion(), pq=new THREE.Quaternion(), rq=new THREE.Quaternion(), sideX=V();
// bends are made about his own left-right axis, whatever way each bone points
function tuck(k){john.updateMatrixWorld(true);john.getWorldQuaternion(rq);sideX.set(1,0,0).applyQuaternion(rq);for(const[b,x]of tuckB){if(!x)continue;b.parent.getWorldQuaternion(pq);wq.setFromAxisAngle(sideX,x*k);b.quaternion.premultiply(pq.clone().invert().multiply(wq).multiply(pq));b.updateMatrixWorld(true)}}
// ---------- running
const base=()=>Math.min(19,11.5+1.3*(lap-1)+Math.min(1.8,T*.03));
function runStep(dt){for(const t of touches.values())if(!t.moved&&!t.hold&&clock-t.t>.17)t.hold=true;firing=(kFire||[...touches.values()].some(t=>t.hold))&&swingT<0&&rollT<0&&!falling;if(firing)taught.shoot=1;
  trip=Math.max(0,trip-dt);boost=Math.max(0,boost-dt*.45);const want=mode=='boss'?10.5:(base()+boost)*(firing&&!lv('stride')?.58:1)*(trip>0?.5:1);spd+=(want-spd)*damp(firing?9:4,dt);
  const ox=pos.x,oz=pos.z;pos.x+=(X(lane)-pos.x)*damp(17,dt);pos.z-=spd*dt;if(mode=='run'){pts(spd*dt);dist+=spd*dt}bank+=(clamp((pos.x-ox)/Math.max(dt,.001)*-.035,-.35,.35)-bank)*damp(12,dt);
  // up and down: jumps, the little hop between trucks, and the long way down
  const over=mode=='run'&&hole(lane,pos.z)&&Math.abs(pos.x-X(lane))<.7&&rowsLeft>=0&&pos.z>endZ+2;
  if(falling){airV-=26*dt;airY+=airV*dt;if(airY<-3.2){falling=false;airY=0;airV=9.5;lose('fall');if(mode=='run'){let k=0;while(hole(lane,pos.z)&&k++<3){lane=[0,1,-1].find(l=>!hole(l,pos.z))??lane;pos.x=X(lane)}big(pick(['WATCH IT','WHOOPS','MIND THE GAP']),'',800)}}}
  else{if(airY>0||airV>0){airV-=21*dt;airY+=airV*dt;if(airY<=0){airY=0;airV=0;if(!over)sfx.thud()}}
    if(airY<=0&&over){falling=true;airV=0;sfx.slow()}else if(airY<=0&&mode=='run'){const u=((-pos.z+STG[lane+1])%SLOT+SLOT)%SLOT;if(u>LEN-.4&&u<LEN+.3)airV=GAPV}}
  pos.y=airY;hurtT-=dt;
  // swinging
  if(swingT>=0){swingT+=dt;if(swingT>.05&&swingT<.30)strike();if(swingT>.36){swingT=-1;setGrab('gun')}}else if(rollT<0&&clock<autoT&&target1(lane))swing(kick);
  if(rollT>=0){rollT+=dt;if(rollT>ROLL){rollT=-1;if(swingT<0)setGrab('gun')}}
  // shooting
  recoil*=Math.exp(-dt*16);fireT-=dt;aimT=firing?.3:aimT-dt;let pi=0,tw=0;if(firing&&fireT<=0&&kBlend>.5){fireT=.12/(1+.45*lv('rapid'));tip.set(0,0,.72).applyMatrix4(keytar.matrixWorld);const n=lv('triple')?1:0;for(let i=-n;i<=n;i++){const tx=pos.x+i*LX;let ty=1.15,tz=pos.z-22;const d=drones.filter(d=>d.on&&Math.abs(d.x-tx)<.9&&d.z<pos.z&&d.z>pos.z-26).sort((a,b)=>b.z-a.z)[0];const dr=mode=='run'&&nextDoor(),aim=dr&&pos.z-dr.z<44&&!(d&&d.z>dr.z);if(mode=='boss'&&P.st=='rain'){tmp.set(P.x+i*.3,P.y+.9,P.z)}else if(aim&&!i)tmp.set(rand(-.25,.25),1.72+rand(-.2,.2),dr.z);else tmp.set(tx,d?1.45:.95,d?d.z:tz);tmp.sub(tip);if(i&&mode!='boss')tmp.set(i*LX,0,-9);bolts.fire(tip,tmp.normalize().multiplyScalar(62),.8);if(i&&mode!='boss'){const b=bolts.a[bolts.a.length-1];if(b)b.lane=tx}}flash.visible=true;flash.rotation.z=Math.random()*3;recoil=1;sfx.shoot()}else if(fireT<.05)flash.visible=false;if(!firing)flash.visible=false;
  if(aimT>0&&mode=='boss'&&P.st=='rain')pi=.25;pitchNow+=(pi-pitchNow)*damp(10,dt);
  let wantF=Math.PI+clamp((X(lane)-pos.x)*-.25,-.6,.6);if(swingT>=0&&kick)wantF=Math.PI-kick*.9;fz=wrap(fz+wrap(wantF-fz)*damp(18,dt));
  if(rollT>=0&&rollT<ROLL*.78)play('Idle',.05);else if(swingT<0){if(airY>.35&&!firing)play('Jump',.08,1.0,.42);else play('RunAim',.1,clamp(spd/8,.9,1.9))}
  if(mode!='run')return;
  // bumping into things
  for(const d of doors)if(d.on&&!d.open&&pos.z-d.z<.55){openDoor(d,true);hurtT=Math.min(hurtT,0);lose('gate')}
  if(hurtT<=0&&!falling){for(const b of bars)if(b.on&&Math.abs(b.z-(pos.z-.1))<Math.max(.35,spd*dt)&&Math.abs(X(b.l)-pos.x)<1.02&&(!b.low||airY<.72)){b.on=false;shards.burst(tmp.set(X(b.l),1,b.z),16,'#ff2f4f',7);lose('bar');break}
    for(const b of bots)if(b.st==1&&Math.abs(b.x-pos.x)<.8&&near(b,-.3,.75)&&airY<1.9){if(clock<autoT)strike();else{smash(b,rand(-1,1));lose('bot')}break}
    for(const d of drones)if(d.on&&Math.abs(d.x-pos.x)<.75&&near(d,-.3,.6)&&!d.passed){if(rollT>=0){d.passed=true;pts(15);sfx.tele();taught.roll=1}else{popDrone(d);lose('drone')}break}}
  // quarters
  const mg=lv('magnet');for(const c of coins)if(c.on){const dx=pos.x-c.x,dz=pos.z-c.z,dy=pos.y+.8-c.y,l=Math.hypot(dx,dz);if(mg&&l<4+mg*3&&dz<6){const k=damp(7+mg*3,dt);c.x+=dx*k;c.z+=(dz-spd*.05)*k;c.y+=dy*k}if(Math.abs(dx)<.8&&Math.abs(dz)<.9&&Math.abs(dy)<1.15){c.on=false;quarters+=lv('double');pts(5);sfx.tele()}}
  if(first&&lap==1){const dn=nextDoor(),n=[...(dn&&pos.z-dn.z<40?[[Math.max(dn.z,pos.z-19),'shoot']]:[]),...bars.filter(b=>b.on).map(b=>[b.z,b.low?'jump':'swipe']),...bots.filter(b=>b.st==1).map(b=>[b.z,'bots']),...drones.filter(d=>d.on).map(d=>[d.z,'roll'])].filter(q=>q[0]<pos.z&&q[0]>pos.z-20).sort((a,b)=>b[0]-a[0])[0];const W1=touch?{swipe:'Swipe',shoot:'Hold to shoot',bots:'Tap to swing',jump:'Swipe up',roll:'Swipe down'}:{swipe:'A or D',shoot:'Hold J to shoot',bots:'K to swing',jump:'W to jump',roll:'S to roll'};hint(n&&!taught[n[1]=='shoot'?'gate':n[1]]?W1[n[1]]:'');if(taught.swipe&&taught.bots&&taught.jump&&taught.roll&&taught.gate){first=false;hint('');try{localStorage.setItem('john-knows','1')}catch{}}}
  feed();if(stage.visible&&pos.z<endZ-1.2)enterCalm()}
let pitchNow=0;
// a laser that hits chrome goes looking for the nearest drone; at the top step it keeps going
function bounce(b,from){const max=lv('bounce');b.bn=b.bn||0;if(b.bn>=max)return false;let t=null,bd=15;const see=(x,y,z,o)=>{if(o===from||z>pos.z)return;const l=Math.hypot(x-b.p.x,z-b.p.z);if(l<bd){bd=l;t=[x,y,z]}};for(const d of drones)if(d.on)see(d.x,1.7,d.z,d);if(!t&&max>1)for(const o of bots)if(o.st==1)see(o.x,.95,o.z,o);if(!t)return false;b.bn++;b.skip=from;b.lane=undefined;b.v.set(t[0]-b.p.x,t[1]-b.p.y,t[2]-b.p.z).normalize().multiplyScalar(48);b.life=.5;b.s=1.35;shards.burst(b.p,5,'#ffe14a',6,.7);sfx.ting();return true}
function things(dt){
  rgP.begin();bots.forEach(b=>{if(b.st!=1)return;const d=pos.z-b.z;if(mode=='run'&&d<24&&d>-.5){b.seen=(b.seen||0)+dt;const tx=X(lane);if(b.seen>.25&&!bars.some(q=>q.on&&Math.abs(q.z-b.z)<1.3&&Math.abs(X(q.l)-tx)<1.4)){const k=tx-b.x;b.lean=clamp(k*.3,-.35,.35);b.x+=clamp(k*damp(d<9?9:4.5,dt),-dt*9,dt*9)}else b.lean=0;if(d<6.4&&Math.abs(b.x-pos.x)<1.15&&d>.2)rgP.put(b.x,.05,b.z,1+.08*Math.sin(clock*24),1,1+.08*Math.sin(clock*24))}});rgP.end();doorStep(dt);
  bots.forEach(b=>{if(b.st==2){b.t+=dt;b.v.y-=9*dt;b.x+=b.v.x*dt;b.y+=b.v.y*dt;b.z+=b.v.z*dt;b.rx-=dt*14;b.rz+=dt*8;if(b.y<0&&b.v.y<0&&b.t<.8){b.y=0;b.v.y*=-.5}for(const o of bots)if(o.st==1&&Math.abs(o.x-b.x)<1.0&&Math.abs(o.z-b.z)<1.6)smash(o,rand(-.6,.6));for(const d of drones)if(d.on&&Math.abs(d.x-b.x)<1&&Math.abs(d.z-b.z)<1.6)popDrone(d);if(b.t>1.1){b.st=0;shards.burst(tmp.set(b.x,b.y+.5,b.z),14,'#ffffff',7);sfx.pop()}}});
  for(let i=shock.length;i--;){const s=shock[i];s.d+=dt*46;shards.burst(tmp.set(s.x+rand(-.6,.6),.3,s.z-s.d),2,'#ffe14a',5,1);for(const b of bots)if(b.st==1&&Math.abs(b.x-s.x)<1&&b.z<s.z&&b.z>s.z-s.d)smash(b);for(const b of bars)if(b.on&&Math.abs(X(b.l)-s.x)<1&&b.z<s.z&&b.z>s.z-s.d&&s.d<s.max){b.on=false;shards.burst(tmp.set(X(b.l),1,b.z),16,'#ff2f4f',8);sfx.boom()}for(const d of drones)if(d.on&&Math.abs(d.x-s.x)<1&&d.z<s.z&&d.z>s.z-s.d)popDrone(d);if(s.d>s.max)shock.splice(i,1)}
  const live=bots.filter(b=>b.st);for(let i=0;i<48;i++){const b=live[i];if(!b){herd.put(i,0,-500,0,0,0,0,1);continue}if(b.st==1){const w=Math.sin(clock*9+b.ph);herd.put(i,b.x,b.y+Math.abs(w)*.10,b.z,near(b,0,7)?.12:0,Math.sin(clock*2+b.ph)*.15,w*.08-(b.lean||0),1.12)}else herd.put(i,b.x,b.y+.4,b.z,b.rx,0,b.rz,1.12*Math.min(1,(1.2-b.t)*5))}herd.done();
  posts.begin();beams.begin();lampP.begin();for(const b of bars)if(b.on&&b.z<pos.z+3){const x=X(b.l),h=b.low?.78:2.5;for(const s of[-.95,.95]){posts.put(x+s,h/2,b.z,1,h,1);lampP.put(x+s,h+.04,b.z)}for(const y of b.low?[.3,.62]:[.35,.85,1.35,1.85,2.3])beams.put(x,y,b.z,1.9,1,1)}posts.end();beams.end();lampP.end();
  coinP.begin();coinR.begin();for(const c of coins)if(c.on){const a=clock*4+c.z*.35;coinP.put(c.x,c.y,c.z,1,1,1,a);coinR.put(c.x,c.y,c.z,1,1,1,a)}coinP.end();coinR.end();
  for(const d of drones){if(!d.on)continue;d.pop=Math.max(0,d.pop-dt*7);d.g.visible=d.z<pos.z+1.1;d.g.position.set(d.x,1.50+Math.sin(clock*2.6+d.ph)*.05,d.z);d.g.userData.ring.rotation.y+=dt*4;d.g.scale.setScalar(1.15+d.pop*.25)}
  bolts.step(dt,b=>{b.age=(b.age||0)+dt;if(b.lane!==undefined)b.v.x+=((b.lane-b.p.x)*20-b.v.x)*Math.min(1,dt*18);for(const o of bots)if(o.st==1&&b.skip!==o&&Math.abs(b.p.x-o.x)<.62&&Math.abs(b.p.z-o.z)<Math.max(.6,dt*40)&&b.p.y<1.9){if(b.ric)continue;shards.burst(b.p,3,'#ffffff',5,.5);sfx.ting();if(bounce(b,o))return false;b.ric=true;b.lane=undefined;b.life=.4;b.v.set(rand(-20,20),rand(9,24),rand(4,18));return false}
    if(b.ric)return false;for(const d of doors)if(d.on&&!d.open&&b.p.z<d.z+.5&&b.p.z>d.z-3){if(Math.hypot(b.p.x,b.p.y-1.72)<1.25){d.hp--;d.hit=1;shards.burst(b.p,5,'#ffe14a',6,.7);sfx.hit();if(d.hp<=0)openDoor(d)}else{shards.burst(b.p,2,'#35e6ff',4,.4);sfx.ting()}return true}
    for(const d of drones)if(d.on&&Math.abs(b.p.x-d.x)<.8&&Math.abs(b.p.z-d.z)<Math.max(.6,dt*40)){d.hp--;d.pop=1;shards.burst(b.p,5,'#ff8ad0',4,.6);sfx.hit();if(b.bn)d.hp=0;if(d.hp<=0)popDrone(d);return !(lv('bounce')>1&&bounce(b,d))}
    if(mode=='boss'&&P.st=='rain'&&b.p.distanceTo(tmp2.set(P.x,P.y+.9,P.z))<1.6){P.f--;P.hit=1;pts(2);shards.burst(b.p,4,'#c06bff',5,.6);sfx.hit();return true}return false});
  for(let i=0;i<3;i++){const t=trucks[i];for(const k in t)t[k].begin();const l=i-1,s0=slotOf(l,pos.z)-1;for(let s=s0;s<s0+8;s++){if(holes.has(l+':'+s))continue;const z=slotZ(l,s);if(stage.visible&&z-LEN/2<endZ&&z+LEN/2>endZ-SL)continue;for(const k in t)t[k].put(X(l),0,z)}for(const k in t)t[k].end()}
  if(!G.gone||G.open){G.g.visible=stage.visible&&cam.position.z>G.z+1.5;if(G.open){G.t+=dt*2;G.g.userData.open(G.t)}}if(stage.visible&&pos.z<endZ-SL-14)stage.visible=false;
  for(const s of signs){const p=340;let z=((s.off-gz)%p+p)%p-p+18;s.g.position.set(0,-GH,pos.z+z);s.g.visible=!['boss','won','save','unlock'].includes(mode)&&(mode!='calm'||z<-34)}
  for(const c of cabs)if(c.ring.visible)c.ring.scale.setScalar(1+.12*Math.sin(clock*5));
  if(phil.visible){phil.position.set(P.x,P.y,P.z);const q=P.sq,S=['rain','talk','fall','back'].includes(P.st)?2.5:1.75;philB.scale.set(S/Math.sqrt(q),S*q,S/Math.sqrt(q));philB.rotation.set(P.st=='flung'?P.ry*.4:.42,(P.st=='rain'||P.st=='talk'||P.st=='pop'||P.st=='loose'?.55:0)+P.ry,0)}}
const GH=3.7; world.position.y=-GH;

// ---------- camera
const camP=V(), camL=V(), dP=V(), dL=V(); let camK=99, camS='';
function camera(dt){const tall=cam.aspect<.8;let sch='run',k0=26;
  if(mode=='menu'){sch='menu';const y=.42+Math.sin(clock*.25)*.16,D=tall?4.3:4.2;dL.set(pos.x,tall?1.0:1.12,pos.z);dP.set(pos.x+Math.sin(y)*D,dL.y+.1,pos.z+Math.cos(y)*D)}
  else if(mode=='calm'){sch='calm';const idle=idleT>2.4&&!calmStep.c;const wy=idle?fz+.5:0;yaw=wrap(yaw+clamp(wrap(wy-yaw),-1.4,1.4)*damp(idle?1.2:3,dt));const D=tall?4.7:4.4,shop=calmStep.c?.5:0;dL.set(pos.x+shop*.0,1.12+shop*.25,pos.z-(idle?0:.8));dP.set(pos.x+Math.sin(yaw)*D+(shop?1.1:0),2.05,pos.z+Math.cos(yaw)*D);k0=8}
  else if(mode=='unlock'){sch='gate';dL.set(pos.x*.5,3.0,pos.z-2.5);dP.set(pos.x*.6+.75,1.15,pos.z+(tall?3.9:3.4));k0=9}
  else if(mode=='save'){sch='save';const g=saveGo;dL.set(g?0:pos.x,g?1.25:1.05,pos.z);dP.set(g?0:pos.x+.5,g?(tall?2.3:2.0):1.35,pos.z+(g?(tall?8.6:6.2):3.6));k0=10}
  else if(mode=='won'){sch='won';dL.set(pos.x+.25,.92,pos.z);dP.set(pos.x+.35,1.35,pos.z+(tall?4.5:4.0));k0=40}
  else if(mode=='down'||mode=='over'){const dance=mode=='over'&&cur===act.Dance;sch=dance?'cele':'down';head.getWorldPosition(tmp);if(dance){dL.set(pos.x,.95,pos.z);dP.set(pos.x+Math.sin(fz)*4.4,1.3,pos.z+Math.cos(fz)*4.4)}else{dL.copy(tmp);dP.set(tmp.x+.5,Math.max(1.1,tmp.y+1.25),tmp.z+1.5)}k0=dance?99:3}
  else{const b=mode=='boss',cx=pos.x*(tall?.62:.42);dL.set(cx,(b?1.7:1.15)+airY*.25,pos.z-6);dP.set(cx,(tall?3.75:3.2)+airY*.3,pos.z+(tall?6.0:5.4)+(b?.5:0));k0=60}
  if(sch!=camS){camK=camS&&camS!='menu'||sch=='run'&&camS?0:99;if(sch=='cele')camK=99;camS=sch}camK=Math.min(k0,camK+dt*(sch=='run'?40:12));const k=camS=='menu'?1:damp(3+camK,dt),lag=['run','won'].includes(sch)?-spd*dt*(1-k):0;camP.z+=lag;camL.z+=lag;camP.lerp(dP,k);camL.lerp(dL,k);cam.position.copy(camP);
  const s=calmMotion?0:shake*shake*.35;cam.position.x+=rand(-s,s);cam.position.y+=rand(-s,s);cam.lookAt(camL);shake=Math.max(0,shake-dt*1.4);
  const wf=(tall?64:52)+(sch=='run'?clamp((spd-11)*.9,0,9):0);camera.f=(camera.f||wf)+(wf-(camera.f||wf))*damp(4,dt);if(Math.abs(cam.fov-camera.f)>.02){cam.fov=camera.f;cam.updateProjectionMatrix()}}

// ---------- one frame
function step(real){real=Math.min(real,.05);slow+=(slowTo-slow)*damp(5,real);const dt=real*slow;clock+=real;if(mode!='menu')T+=['save','over'].includes(mode)?real:dt;
  if(mode=='run'||mode=='boss')runStep(dt);if(mode=='boss')bossStep(dt);else if(mode=='calm')calmStep(dt);else if(mode=='unlock')unlockStep(dt);else if(mode=='save'){spd=0;fz=wrap(fz+wrap((saveGo?Math.PI:.15)-fz)*damp(9,real));saveStep(real);if(saveGo)pos.y=0}else if(mode=='won')wonStep(dt);
  else if(mode=='down'){spd*=Math.exp(-dt*2.2);pos.z-=spd*dt;airV-=20*dt;airY=Math.max(0,airY+airV*dt);pos.y=airY;deadT+=real;if(deadT>1.5)over()}else if(mode=='over')spd=0;
  if(['calm','unlock','won'].includes(mode)){if(airY!==0||airV!==0){airV-=21*dt;airY=Math.max(0,airY+airV*dt);if(airY<=0)airY=airV=0}pos.y=airY;bank*=Math.exp(-dt*8)} // always come down to the ground
  if(vol.on||dropsP.i)rainStep(mode=='save'?real:dt);
  mixer.update(['menu','save','over'].includes(mode)?real:dt);if(mode=='menu')play('Idle',0);
  const aiming=grab=='gun'&&cur===act.RunAim;twist(0,aiming?pitchNow+recoil*.05:0);if(aiming)fingers.forEach((f,i)=>f.quaternion.multiply(q1.setFromAxisAngle(curlAx,[-.7,-.8,-.7][i])));
  john.rotation.set(0,mode=='menu'?.0:fz,0);john.rotateZ(bank);if(rollT>=0&&['run','boss'].includes(mode)){const q=rollT/ROLL,k=ease(Math.min(1,q*5,(1-q)*5));tuck(k);const a=ease(clamp((q-.04)/.92,0,1))*Math.PI*2;ballC.set(0,.98,.22);gJ.scene.rotation.x=a;gJ.scene.position.copy(ballC).sub(tmp.copy(ballC).applyAxisAngle(XA,a)).addScaledVector(UP,-.52*k)}else{gJ.scene.rotation.x=0;gJ.scene.position.set(0,0,0)}john.visible=!(hurtT>0&&hurtT<1.35&&['run','boss'].includes(mode)&&Math.floor(clock*14)%2);john.updateMatrixWorld(true);placeKeytar(real,clock);if(recoil>.01&&grab=='gun')keytar.position.z+=recoil*.05;keytar.visible=john.visible&&mode!='menu'&&mode!='save';keytar.updateMatrixWorld(true);jet.visible=grab=='fly'&&fly.t<LET+FLY+IN;jet.scale.z=1.5+Math.random()*.5;
  things(dt);shards.step(dt);
  if(hatOn>0){tM.multiplyMatrices(head.matrixWorld,hatM).decompose(tP,tQ,tS);hat.visible=true;hat.position.copy(tP);hat.quaternion.copy(tQ);hat.scale.copy(tS)}else hat.visible=false;
  images.forEach(r=>{if(r.visible){const u=r.userData.m.uniforms.a;u.value-=real*1.7;if(u.value<=0)r.visible=false}});
  waveT+=real;if(wave.visible){wave.scale.setScalar(.3+waveT*9);wave.position.y=.05;wave.material.opacity=Math.max(0,1-waveT/.8);if(waveT>.8)wave.visible=false}
  acid+=(acidTo-acid)*damp(2.2,real);uni.acid.value=acid;storming+=(stormTo-storming)*damp(2.4,real);rainClock+=real*(mode=='save'&&!saveGo?.12:1);storm.u.t.value=rainClock;storm.u.amt.value=storming;storm.u.c.value.set(pos.x,0,pos.z-6);storm.g.visible=storming>.02;
  grey+=((mode=='save'&&!saveGo?.7:0)-grey)*damp(4,real);post.uniforms.grey.value=grey;if((hurtT<1.1||mode=='save'&&T>.35)&&mode!='down')$('red').style.opacity=0;
  shadow.position.set(pos.x,.03,pos.z);shadow.scale.setScalar(Math.max(.3,1-airY*.3));shadow.visible=airY>=0;
  const road=mode=='menu'?14:mode=='calm'||mode=='unlock'?16:mode=='over'||mode=='save'?10:26+spd;gz-=road*dt;camera(real);world.position.z=pos.z-gz;neon.oz.value=pos.z-gz;neon.scroll(gz);neon.update(clock,{position:{x:cam.position.x,z:cam.position.z-world.position.z}});uni.who.value.set(pos.x,pos.y+1.05,pos.z);post.uniforms.t.value=clock%7;hearts3();say('snum',num(score))}
let quiet=0; const draw=()=>{size();composer.render()};

// ---------- go
mixer.stopAllAction();cur=null;pos.set(0,0,0);play('Idle',0);size(true);setGrab('gun');kBlend=1;go('menu');
say('how',beat?num(beat)+' to beat':best?'Best: '+num(best):touch?'':'Arrows to move, jump and roll. K to swing, hold J to shoot');
step(.001);draw();$('bar').hidden=true;show('start',true);window.started=true;
let last=performance.now(),slowN=0;const loop=t=>{const dt=Math.max(0,(t-last)/1000);last=t;if(dt>.034&&dt<.2){if(++slowN>45&&quality>.5){quality-=.17;slowN=0;size(true);if(quality<.7)bloom.enabled=false}}else slowN=Math.max(0,slowN-1.5);step(dt);draw()};
renderer.setAnimationLoop(loop);
window.demo={roll,hits,py:()=>gJ.scene.getWorldPosition(new THREE.Vector3()).y,kt:()=>grab,stop:()=>{renderer.setAnimationLoop(null)},live:()=>renderer.setAnimationLoop(loop),snd,run:(n,dt=1/30)=>{for(let i=0;i<n;i++)step(dt)},draw,start,do:{move,jump,tap,fire:v=>kFire=v,buy,walk:(x,z)=>walk=V(x,0,z),mix:(k,n)=>{lad[k]=n;stock()},hearts:n=>hearts=n,lose:()=>{hurtT=0;lose('x')},boss:()=>{endZ=-1e9;stage.visible=false;bossStart()},phil:()=>P.f=0,calm:()=>{rowsLeft=0;nextRow=pos.z-20;bots=[];bars=[];endZ=pos.z-30;feed()},lap:n=>lap=n,q:n=>quarters=n,first:v=>first=v},
 s:()=>({mode,T:+T.toFixed(2),clock:+clock.toFixed(1),lap,score:Math.floor(score),hearts,quarters,lane,x:+pos.x.toFixed(2),y:+airY.toFixed(2),z:+pos.z.toFixed(1),spd:+spd.toFixed(1),rowsLeft,usedHat,falling,cab:!!calmStep.c,lad:{...lad},shield,offer:calmStep.c?offer(calmStep.c):null,P:{st:P.st,l:P.l,f:P.f,hits:P.hits},vol:{on:vol.on,lanes:[...vol.lanes],t:vol.t,w:vol.warnT},endZ,gz2:G.z,
  bots:bots.filter(b=>b.st==1).map(b=>[b.l,pos.z-b.z]),bars:bars.filter(b=>b.on).map(b=>[b.l,pos.z-b.z,!!b.low]),rolling:rollT>=0,door:(()=>{const d=nextDoor();return d?[pos.z-d.z,d.hp]:null})(),dr:drones.filter(d=>d.on&&!d.passed).map(d=>[d.l,pos.z-d.z]),holes:[...holes].map(h=>{const[l,s]=h.split(':').map(Number);return[l,pos.z-(slotZ(l,s)+SLOT/2),pos.z-(slotZ(l,s)-SLOT/2)]}),coins:coins.filter(c=>c.on&&c.z<pos.z).length,cabs:cabs.map(c=>[c.k,c.sold])})};
