// An original 80s synthwave world: neon grid, striped sun, wireframe palms, mountains and a wedge car.
import * as THREE from 'three';
const lin=c=>new THREE.Color(c), lum=c=>.2126*c.r+.7152*c.g+.0722*c.b;
const hot=(c,k=1.35)=>{const a=lin(c);return a.multiplyScalar(k/lum(a))};           // bright enough to trigger the glow
const HAZE=lin('#7446c4');
export const uni={dusk:{value:0},time:{value:0},acid:{value:0},who:{value:new THREE.Vector3()}};   // acid: 0 = sunset, 1 = acid rain
// palms between the camera and John go see-through, in a dot pattern
const SEE='vec3 sv=who-cameraPosition,sp=p-cameraPosition;float sk=dot(sp,sv)/dot(sv,sv),sd=length(sp-sv*clamp(sk,0.,1.));if(sk<.93&&max(smoothstep(.75,1.5,sd),smoothstep(.75,.93,sk))<.12+.8*fract(dot(floor(gl_FragCoord.xy),vec2(.7549,.5698))))discard;';
// solid colour with glowing grid lines drawn from the uv
export function wire(base,line,cu,cv,o={}){return new THREE.ShaderMaterial({side:o.side??THREE.DoubleSide,uniforms:{acid:uni.acid,who:uni.who,b:{value:lin(base)},b2:{value:lin(o.base2??base)},l:{value:hot(line,o.glow??1.3)},c:{value:new THREE.Vector2(cu,cv)},w:{value:o.w??1.15},haze:{value:HAZE},f:{value:new THREE.Vector2(o.near??40,o.far??150)},hz:{value:o.haze??.55}},
 vertexShader:`varying vec2 u;varying vec3 n,p;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
 fragmentShader:`uniform vec3 b,b2,l,haze;uniform vec2 c,f;uniform float w,hz,acid;varying vec2 u;varying vec3 n,p;
 uniform vec3 who;
 void main(){${o.see?SEE:''}vec2 g=u*c,d=max(fwidth(g),1e-5),a=abs(fract(g-.5)-.5)/d;float m=1.-smoothstep(w-.6,w+.6,min(a.x,a.y));m*=clamp(.55/max(d.x,d.y),0.,1.);
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float s=.55+.45*dot(N,normalize(vec3(.25,.55,-.8)));vec3 k=mix(b,b2,clamp(s,0.,1.))*(.6+.7*s);
 k=mix(k,l,m);float z=smoothstep(f.x,f.y,distance(p,cameraPosition));k=mix(k,haze,z*hz);k=mix(k,vec3(.10,.42,.13)*(.25+dot(k,vec3(.4,.5,.3))*.8),acid*.72);gl_FragColor=vec4(k,1.);}`})}
export function build(world,solid){
 let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const add=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);world.add(o);return o};
 // sky, stars and sun (all far away, so they follow the camera)
 const far=new THREE.Group();world.add(far);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(260,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:uni,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p;uniform float time,acid,dusk;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  vec3 L(vec3 c){return pow(c,vec3(2.2));}
  void main(){vec3 d=normalize(p);float y=d.y;vec3 c=mix(L(vec3(.86,.47,.84)),L(vec3(.62,.36,.88)),smoothstep(0.,.15,y));c=mix(c,L(vec3(.34,.19,.66)),smoothstep(.12,.40,y));c=mix(c,L(vec3(.12,.05,.33)),smoothstep(.38,.85,y));c*=mix(vec3(1.),mix(vec3(.60,.34,.62),vec3(.26,.24,.46),smoothstep(0.,.30,y)),dusk);
  float back=smoothstep(-.1,.9,d.z);c=mix(c,c*vec3(.45,.35,.75),back*.75);
  vec2 g=vec2(atan(d.x,d.z)*60.,y*110.),i=floor(g),r=vec2(h(i),h(i+7.3));float s=step(.955,h(i+3.1))*smoothstep(.13,.0,length(fract(g)-.2-.6*r));c+=s*(.25+.75*sin(time*1.6+r.x*40.)*.5+.3)*smoothstep(.10-.08*dusk,.45-.25*dusk,y)*(1.2+1.3*dusk);vec3 a=mix(vec3(.10,.30,.05),vec3(.008,.035,.02),smoothstep(0.,.5,y));a*=.8+.35*h(floor(vec2(atan(d.x,d.z)*9.,y*14.)));c=mix(c,a,acid);gl_FragColor=vec4(c,1.);}`}));sky.renderOrder=-3;sky.frustumCulled=false;far.add(sky);
 const sun=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uni,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u;uniform float acid,dusk;vec3 L(vec3 c){return pow(c,vec3(2.2));}void main(){float r=length(u)*1.9,e=fwidth(r);float y=u.y*1.9;float disc=1.-smoothstep(1.-e,1.+e,r);
  float t=clamp(-(y-.12)/1.05,0.,1.),k=fract(t*8.),wd=.10+.52*t,ed=fwidth(t*8.);float cut=(y<.12)?smoothstep(wd-ed,wd+ed,k):1.;
  vec3 c=mix(L(vec3(1.,.18,.72)),L(vec3(1.,.55,.30)),smoothstep(-.75,.05,y));c=mix(c,mix(L(vec3(1.,.95,.22)),L(vec3(1.,.66,.20)),dusk),smoothstep(0.,.45,y));c*=1.25-.35*dusk;
  float halo=exp(-max(r-1.,0.)*3.4)*.55*smoothstep(1.9,1.3,r);float a=max(disc*cut,halo);gl_FragColor=vec4(mix(L(vec3(1.,.45,.80))*1.1,c,disc*cut),a*(1.-acid*.93));}`}));
 sun.scale.set(150,150,1);sun.position.set(0,30,-245);sun.renderOrder=-2;sun.frustumCulled=false;far.add(sun);
 // ground: glowing grid with a road down the middle
 const G=add(new THREE.PlaneGeometry(520,520),new THREE.ShaderMaterial({uniforms:{...uni,haze:{value:lin('#9a5ad6')}},vertexShader:'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`varying vec3 p;uniform float time,acid,dusk;uniform vec3 haze;vec3 L(vec3 c){return pow(c,vec3(2.2));}
  float ln(float v,float w){float d=fwidth(v);return (1.-smoothstep(w,w+d*1.4,abs(v)))*clamp(w/d+.35,0.,1.);}
  float grid(vec2 g,float w){vec2 f=abs(fract(g-.5)-.5);vec2 d=fwidth(g);vec2 a=(1.-smoothstep(vec2(w),vec2(w)+d*1.3,f))*clamp(w/d+.3,0.,1.);return max(a.x,a.y);}
  void main(){float D=distance(p,cameraPosition),ax=abs(p.x);vec3 c=mix(L(vec3(.10,.05,.27)),L(vec3(.05,.03,.17)),smoothstep(0.,30.,D));
  float road=1.-smoothstep(3.55,3.6,ax);c=mix(c,L(vec3(.055,.035,.13)),road);
  float g=grid(p.xz/2.,.012)*(1.-road);float glow=exp(-10.*min(abs(fract(p.x/2.-.5)-.5),abs(fract(p.z/2.-.5)-.5)))*(1.-road)*(1.-smoothstep(8.,45.,D));
  c+=L(vec3(.42,.32,1.))*glow*.30;c=mix(c,vec3(1.55,1.35,2.6),g);
  float e=ln(ax-3.6,.05);c+=L(vec3(.80,.28,.95))*exp(-abs(ax-3.6)*3.6)*.26;c=mix(c,vec3(2.3,.62,2.5),e);
  float ds=step(fract(p.z/4.),.5)*ln(p.x,.055);c+=L(vec3(.1,.9,1.))*exp(-abs(p.x)*5.)*step(fract(p.z/4.),.5)*.18;c=mix(c,vec3(.25,2.2,2.6),ds);
  // sun shimmering on the road
  float rf=exp(-ax*ax*.018)*smoothstep(4.,60.,-p.z+cameraPosition.z)*(.55+.45*sin(p.z*2.4+sin(p.x*1.3+time)*1.2));c+=L(vec3(.62,.50,.95))*rf*.15;
  c=mix(c,haze*mix(1.,.34,dusk),smoothstep(40.,190.,D)*.92);c=mix(c,vec3(.09,.36,.10)*(.12+dot(c,vec3(.35,.4,.3))*.8),acid*.75);gl_FragColor=vec4(c,1.);}`}));G.rotation.x=-Math.PI/2;
 const rows=[],slabs=[],ranges=[],AHEAD=102; // things to move along as he travels: z, period, meshes, palm tops, solids
 // raised terraces either side, like a level edge
 const step=wire('#170d3d','#8f7bff',1,1,{base2:'#241556',w:1.1});
 const slab=(x,z,w,d,h)=>{const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<u.count;i++){const X=p.getX(i)+x,Y=p.getY(i)+h/2,Z=p.getZ(i)+z;Math.abs(n.getY(i))>.5?u.setXY(i,X/2,Z/2):Math.abs(n.getX(i))>.5?u.setXY(i,Z/2,Y/h):u.setXY(i,X/2,Y/h)}const o=add(g,step,x,h/2,z);o.userData.z=z;slabs.push(o)};
 for(const s of[1,-1]){slab(s*27,-30,18,200,.7);slab(s*41,-30,14,200,1.6)}
 // wireframe mountains
 const mtn=wire('#140d3a','#a673ff',1,1,{base2:'#33207c',w:1.0,near:60,far:300,haze:.55,glow:1.2});
 for(const s of[1,-1]){const nx=17,nz=78,P=[],U=[],I=[];const H=(i,j)=>{j%=26;const a=Math.sin(i*12.9898+j*78.233+s*3)*43758.5453,r=a-Math.floor(a),e=Math.min(1,i/3),r2=Math.sin(j*.55+s*2)*.5+Math.sin(j*.23+1)*.5;return e*(2+(i/nx)**1.1*30*(.45+.75*r)*(.75+.35*r2))};
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){P.push(s*(47+i*5.2),1.5+H(i,j),70-j*5.6);U.push(i,j)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();ranges.push(add(g,mtn))}
 // palms
 const trunk=wire('#0d1a4a','#2a9fe0',7,17,{base2:'#1c3f86',w:.9,glow:.7,see:1}),leaf=wire('#06203a','#1fc9a0',5,13,{base2:'#0d4a63',w:.85,glow:.62,see:1});
 const frond=(()=>{const L=13,Wd=5,P=[],U=[],I=[];for(let i=0;i<=L;i++){const t=i/L,x=2.75*Math.sin(t*1.72)/1.0,y=.62*Math.sin(t*2.1)-1.75*t**2.2,w=.50*Math.sin(Math.PI*Math.min(1,.10+t*.93))**.75;for(let k=0;k<=Wd;k++){const v=k/Wd*2-1,sag=Math.abs(v)*w*.72,j=(i%2&&(k==0||k==Wd))?.80:1;P.push(x,y-sag*j,v*w*j);U.push(k/Wd,t)}}for(let i=0;i<L;i++)for(let k=0;k<Wd;k++){const a=i*(Wd+1)+k,b=a+1,c=a+Wd+1,d=c+1;I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g})();
 const crowns=[],M=new THREE.Matrix4();
 const palm=(x,z,h,lean,dir,y0=0,sc=1,per=132)=>{const row={z,per,o:[],c:[],s:[]};rows.push(row);const dx=Math.cos(dir)*lean,dz=Math.sin(dir)*lean,cv=new THREE.CatmullRomCurve3([0,.33,.68,1].map(t=>new THREE.Vector3(x+dx*t*t,y0+h*t,z+dz*t*t)));const g=new THREE.TubeGeometry(cv,18,.17*sc,7),p=g.attributes.position,c=new THREE.Vector3(),v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){const t=Math.floor(i/8)/18;cv.getPointAt(t,c);v.fromBufferAttribute(p,i).sub(c).multiplyScalar(1.25-.55*t+(t<.08?.5:0)+(Math.floor(i/8)%2?.10:0)).add(c);p.setXYZ(i,v.x,v.y,v.z)}
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i));g.computeVertexNormals();row.o.push(add(g,trunk));
  const n=11;for(let i=0;i<n;i++){const top=i>=7,a=i/(top?4:7)*6.283+rnd()*.5+x;const m=new THREE.Matrix4().compose(new THREE.Vector3(x+dx,y0+h-.05,z+dz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,(top?.55:.05)+rnd()*.22,'YZX')),new THREE.Vector3(1,1,1).multiplyScalar(sc*(.92+rnd()*.25)));row.c.push(crowns.length);crowns.push(m)}
  if(y0<.1){row.s.push([x,z,.32*sc]);solid.push(row.s[0])}};
 for(let i=0;i<11;i++)for(const s of[1,-1]){const z=22-i*12+(s>0?5:0);palm(s*(14.2+rnd()*1.2),z,5.6+rnd()*2.4,.7+rnd()*1.1,s>0?3.4+rnd()*.6:-.3+rnd()*.6)}
 [[-17,-9,7.2],[-16.6,-12,5.6],[16.8,-15,6.6],[17,-13,7.8],[-17,8,6.2],[16.6,12,6.8]].forEach(([x,z,h])=>palm(x,z,h,1.3,rnd()*6.28,0,1.12));
 for(let i=0;i<16;i++){const s=i%2?1:-1;palm(s*(20+rnd()*9),20-i*9,5+rnd()*3,1.2,rnd()*6.28,.7,1.1,144)}
 for(const[x,z]of[[-9,-3.5],[9.3,-7],[-9.6,-20],[9,6],[10,-30]]){const row={z,per:132,o:[],c:[],s:[]};rows.push(row);for(let i=0;i<8;i++){row.c.push(crowns.length);crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(x,.35,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,i/8*6.28+x,.35+rnd()*.3,'YZX')),new THREE.Vector3(.62,.62,.62)))}}
 const im=new THREE.InstancedMesh(frond,leaf.clone(),crowns.length);im.material.vertexShader=leaf.vertexShader.replace('modelMatrix*vec4','modelMatrix*instanceMatrix*vec4').replace('mat3(modelMatrix)','mat3(modelMatrix)*mat3(instanceMatrix)');im.material.uniforms=leaf.uniforms;crowns.forEach((m,i)=>im.setMatrixAt(i,m));im.frustumCulled=false;world.add(im);
 // an invented wedge coupe
 const car=new THREE.Group();world.add(car);
 {const body=wire('#1a0a33','#ff3355',1,1,{base2:'#4a1050',w:1.05,glow:1.0}),glass=wire('#0a1240','#5a7cff',1,1,{base2:'#2b3f9c',w:.9,glow:.9}),black=wire('#07060f','#4a3a8a',8,2,{w:.8,glow:.6}),cy=new THREE.MeshBasicMaterial({color:hot('#19e8ff',1.5)}),pk=new THREE.MeshBasicMaterial({color:hot('#ff2b6a',1.6)});
  // cross-sections from nose (z -) to tail (z +): z, half width, sill, shoulder, deck
  const S=[[-2.18,.70,.34,.50,.53],[-2.02,.84,.24,.56,.61],[-1.5,.93,.20,.64,.70],[-.75,.96,.20,.72,.80],[0,.97,.20,.77,.86],[.8,.985,.20,.82,.91],[1.45,1.0,.22,.86,.95],[1.95,.97,.27,.88,.97],[2.12,.92,.36,.86,.94]];
  const loft=(R,m,cu)=>{const P=[],U=[],I=[],K=R[0].length;R.forEach((r,i)=>r.forEach((q,k)=>{P.push(...q);U.push(k*cu,i*1.6)}));for(let i=0;i<R.length-1;i++)for(let k=0;k<K-1;k++){const a=i*K+k,b=a+1,c=a+K,d=c+1;I.push(a,c,b,b,c,d)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const f=g.toNonIndexed();f.computeVertexNormals();const o=new THREE.Mesh(f,m);car.add(o);return o};
  const ring=([z,w,a,b,c])=>[[-w*.9,a,z],[-w,(a+b)/2,z],[-w*.985,b,z],[-w*.86,c,z],[-w*.43,c+.015,z],[0,c+.02,z],[w*.43,c+.015,z],[w*.86,c,z],[w*.985,b,z],[w,(a+b)/2,z],[w*.9,a,z]];
  loft(S.map(ring),body,1);
  const cap=(s,f)=>{const r=ring(s);loft([r,r.map(q=>[q[0]*.98,(s[2]+s[4])/2,q[2]+f])],body,1)};cap(S[0],-.02);cap(S[8],.02);
  const C=[[-.78,.70,.80,.80],[-.10,.66,1.17,.83],[.42,.64,1.20,.86],[1.30,.70,.97,.93]];loft(C.map(([z,w,t,b])=>[[-w-.12,b,z],[-w,t-.03,z],[-w*.5,t,z],[0,t+.01,z],[w*.5,t,z],[w,t-.03,z],[w+.12,b,z]]),glass,1);
  const bx=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);car.add(o);return o};
  bx(1.86,.50,.05,body,0,.56,2.09);bx(1.36,.34,.05,body,0,.40,-2.17);bx(1.84,.04,4.1,black,0,.25,0);for(let i=0;i<5;i++)bx(1.62,.028,.05,cy,0,.56+i*.058,2.13);bx(.2,.07,.05,pk,-.70,.44,2.13);bx(.2,.07,.05,pk,.70,.44,2.13);bx(1.7,.12,.16,black,0,.32,2.06);
  bx(1.86,.05,.34,body,0,1.17,1.93);bx(.06,.24,.22,body,-.72,1.05,1.95);bx(.06,.24,.22,body,.72,1.05,1.95);
  for(const s of[1,-1]){for(let i=0;i<4;i++)bx(.02,.025,.62,pk,s*.985,.42+i*.07,.62);bx(.34,.05,.05,cy,s*.52,.52,-2.19);
   for(const z of[-1.38,1.32]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.26,26),black);t.rotation.z=Math.PI/2;t.position.set(s*.88,.34,z);car.add(t);const r=new THREE.Mesh(new THREE.TorusGeometry(.20,.016,8,30),pk);r.rotation.y=Math.PI/2;r.position.set(s*1.02,.34,z);car.add(r);for(let k=0;k<5;k++){const q=new THREE.Mesh(new THREE.BoxGeometry(.012,.036,.19),cy);q.position.set(s*1.02,.34+Math.sin(k*1.257)*.10,z+Math.cos(k*1.257)*.10);q.rotation.x=-k*1.257;car.add(q)}}}
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(4.2,6.4),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',uniforms:uni,fragmentShader:'varying vec2 u;uniform float acid;void main(){float a=smoothstep(1.,.25,length(u))*(1.-acid*.8);gl_FragColor=vec4(vec3(.9,.05,.45)*a*.42,1.);}'}));gl.rotation.x=-Math.PI/2;gl.position.y=.02;car.add(gl);
  car.position.set(5.0,0,-4);car.rotation.y=-.35;const row={z:-4,per:264,o:[car],c:[],s:[]};rows.push(row);for(const k of[-1.45,-.5,.5,1.45]){const q=[5+Math.sin(-.35)*k,-4+Math.cos(-.35)*k,.98];row.s.push(q);solid.push(q)}}
 const scroll=z=>{let moved=false;for(const r of rows){let n=r.z;while(n>z-AHEAD+r.per)n-=r.per;while(n<z-AHEAD)n+=r.per;if(n!==r.z){const d=n-r.z;r.z=n;for(const o of r.o)o.position.z+=d;for(const i of r.c){crowns[i].elements[14]+=d;im.setMatrixAt(i,crowns[i])}for(const q of r.s)q[1]+=d;if(r.c.length)moved=true}}
  if(moved)im.instanceMatrix.needsUpdate=true;G.position.z=z;for(const o of slabs)o.position.z=o.userData.z+Math.round(z/2)*2;const k=-145.6*Math.max(0,Math.floor((30-z)/145.6));for(const o of ranges)o.position.z=k};
 return{far,scroll,sunset(d){uni.dusk.value=d;sun.position.y=40-39*d},update(t,cam){uni.time.value=t;far.position.set(cam.position.x,0,cam.position.z)}}}
