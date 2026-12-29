// Music and sound. By default everything is synthesised here; a player can also load a soundtrack file, which stays on their device.
export const BPM=126, BAR=240/BPM, BEAT=60/BPM;
let C=null,master,music,fx,tone1,noiseBuf,rainG,muted=false,mode='off',rate=1,gridT=0,t0=null,song=null,live=[],step=0,next=0,oct=0,lastNote=-1;
// music and effects each have their own volume, 0 to 100. 80 is how it was mixed
const vol={m:80,s:80};try{const v=JSON.parse(localStorage.getItem('john-settings')||'{}');if(v.music>=0)vol.m=+v.music;if(v.sfx>=0)vol.s=+v.sfx}catch{}
const OUT=.40;
const lvl=v=>v<=0?0:(Math.min(100,v)/80)**1.6;
export const levels=(m,e)=>{vol.m=m;vol.s=e;if(C){music.gain.setTargetAtTime(.8*lvl(m),C.currentTime,.03);fx.gain.setTargetAtTime(lvl(e),C.currentTime,.03)}};
export const gains=()=>C?[music.gain.value,fx.gain.value]:null;
const F=n=>440*2**((n-69)/12);
export const fake={v:false};                                   // tests drive the clock themselves
export function unlock(){if(C){if(C.state!=='running')C.resume();return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{C=new A({latencyHint:.06})}catch{C=new A()}try{navigator.audioSession.type='playback'}catch{} // an iPhone's silent switch would otherwise mute the game

  // quieter overall, then a gentle squeeze, then a soft ceiling, so a pile-up of robots can never distort
  const lim=C.createDynamicsCompressor(),top=C.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1;cv[i]=.89*Math.tanh(x*1.15)/Math.tanh(1.15)}top.curve=cv;lim.threshold.value=-20;lim.knee.value=16;lim.ratio.value=7;lim.attack.value=.002;lim.release.value=.16;const post=C.createGain();post.gain.value=.40;lim.connect(post);post.connect(top);top.connect(C.destination);master=C.createGain();master.gain.value=muted?0:OUT;master.connect(lim);
  tone1=C.createBiquadFilter();tone1.type='lowpass';tone1.frequency.value=20000;tone1.connect(master);music=C.createGain();music.gain.value=.8*lvl(vol.m);music.connect(tone1);fx=C.createGain();fx.gain.value=lvl(vol.s);fx.connect(master);
  noiseBuf=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const r=C.createBufferSource();r.buffer=noiseBuf;r.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.4;rainG=C.createGain();rainG.gain.value=0;r.connect(f).connect(rainG).connect(fx);r.start();
  gridT=C.currentTime;setInterval(tick,30)}
export const mute=v=>{muted=v;if(C)master.gain.setTargetAtTime(v?0:OUT,C.currentTime,.03)};
export const pause=v=>{if(C)v?C.suspend():C.resume()};
export const setRain=v=>{if(C)rainG.gain.setTargetAtTime(v,C.currentTime,.25)};
export const muffle=v=>{if(C)tone1.frequency.setTargetAtTime(v?650:20000,C.currentTime,.12)};
const ok=()=>C&&C.state==='running';

// ---- a loaded soundtrack: one file, four parts, found by the click at its start
const PART={fight:[.40002,35,50],lift:[31.22622,59,74],pad:[62.05240,7,18],full:[85.25957,23,50]};
export async function useSong(buf){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,b=await(C||new O(2,1,44100)).decodeAudioData(buf.slice(0)),d=b.getChannelData(0),n=Math.min(d.length,b.sampleRate*.45);let k=-1;for(let i=0;i<n;i++)if(Math.abs(d[i])>.3){k=i;break}
  if(k<0||Math.abs(b.duration-139)>3)throw new Error('not the soundtrack');song={b,z:k/b.sampleRate};if(C&&['play','boss','boss2','traffic'].includes(mode)){const m=mode;mode='';setMusic(m)}}
export const hasSong=()=>!!song;
const at=(part,bar)=>song.z+PART[part][0]+(bar-PART[part][1])*BAR;
function cutAll(t,fade=.012){for(const s of live){s.g.gain.cancelScheduledValues(t);s.g.gain.setValueAtTime(s.v,t);s.g.gain.linearRampToValueAtTime(0,t+fade);try{s.s.stop(t+fade+.02)}catch{}}live=[]}
function clip(part,a,z,t,o={}){const s=C.createBufferSource(),g=C.createGain(),v=o.v??.72;s.buffer=song.b;s.playbackRate.value=o.rate||1;const from=at(part,a)+(o.skip||0),to=at(part,z+1);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.fade||.006));s.connect(g).connect(music);
  if(o.loop){s.loop=true;s.loopStart=at(part,a);s.loopEnd=to;s.start(t,from)}else{const len=(to-from)/(o.rate||1);s.start(t,from);if(!o.open){g.gain.setValueAtTime(v,t+len);g.gain.linearRampToValueAtTime(0,t+len+.012);s.stop(t+len+.03)}}
  const h={s,g,v};live.push(h);s.onended=()=>{live=live.filter(x=>x!==h)};return h}

// ---- what plays when
export function setMusic(m){if(mode===m)return;const was=mode;mode=m;if(!C)return;const t=C.currentTime+.03;tone1.frequency.cancelScheduledValues(t);tone1.frequency.setValueAtTime(20000,t);oct=m==='boss'||m==='boss2'?12:0;
  if(m==='play'||(m==='boss'&&was!=='play'&&was!=='traffic')){rate=1;gridT=t;t0=null;step=0;next=t;if(song){cutAll(t);clip(m==='boss'?'lift':'fight',m==='boss'?59:35,m==='boss'?74:50,t,{loop:true})}}
  else if(m==='boss'&&song){const b=gridT+Math.ceil((t-gridT)/BAR)*BAR;cutAll(b);clip('lift',59,74,b,{loop:true})} // the rest of the band comes in with the cassette, on the next bar line
  if(m==='traffic'){const b=was==='off'?t:gridT+Math.ceil((t-gridT)/BEAT)*BEAT;gridT=b;step=0;next=b;if(song)cutAll(b);if(song)clip('full',35,50,b,{loop:true});rate=1} // the chorus, for the surf
  if(m==='boss2'){sfx.clunk();rate=1;gridT=t+BEAT;step=0;next=gridT;if(song){cutAll(t);clip('lift',59,74,gridT,{loop:true})}}
  if(m==='off'&&was!=='off'){if(song){for(const s of live){try{s.s.playbackRate.cancelScheduledValues(t);s.s.playbackRate.setValueAtTime(rate,t);s.s.playbackRate.linearRampToValueAtTime(.04,t+1.3)}catch{}}setTimeout(()=>{if(mode==='off')cutAll(C.currentTime)},1350)}else sfx.slow();rate=1}
  if(m==='menu'&&song){cutAll(t);clip('pad',11,14,t,{loop:true,fade:.4})}
  if(m==='rain'){rate=1;t0=null;gridT=t+.8;step=0;next=gridT;if(song){cutAll(t);clip('pad',7,14,gridT,{loop:true,fade:1.2})}}}
// praying, powering up and the rain dodge run on one timeline; pos() is how far along it the music is
export function finale(skip=0){mode='finale';rate=1;held=0;if(!C)return;const t=C.currentTime+.04;t0=t-skip;gridT=t0;step=Math.max(0,Math.ceil(skip/(BEAT/4)));next=t0+step*BEAT/4;if(song){cutAll(t,.2);if(skip<4*BAR)clip('pad',15,18,t,{skip,fade:.15});run=clip('full',23,50,t0+4*BAR,{open:true})}}
export const pos=()=>fake.v||!ok()||t0===null?null:C.currentTime-t0;
let held=0,run=null; // still dodging when the section ends: repeat its last four bars, one at a time. Both of these are booked just before the bar line
export function hold(sec){if(!C||t0===null)return;if(song){const t=Math.max(C.currentTime+.01,t0+sec),b=31+held%4;cutAll(t);clip('full',b,b,t)}held++}
export function chorus(sec){mode='calm';if(!C||t0===null)return;if(!song)return;if(!held&&run&&live.includes(run)){run.s.loopStart=at('full',35);run.s.loopEnd=at('full',51);run.s.loop=true;return}const t=Math.max(C.currentTime+.01,t0+sec);cutAll(t);clip('full',35,50,t,{loop:true})}

// ---- the built-in tune: same shape, all original. C sharp minor, 126 BPM
const CH=[[37,61,64,68],[33,61,64,69],[40,59,64,68],[35,59,63,66]], BASS=[1,0,1,1,0,1,0,1,1,0,1,1,0,1,1,0];
// no more than this many at once: the quiet ones give way first
let busy=[];const room=(t,len,vol,bus)=>{const n=C.currentTime;busy=busy.filter(b=>b>n);const cap=bus===music?46:vol>=.2?38:vol>=.05?26:20;if(busy.length>=cap)return false;busy.push(t+len);return true};
export const load=()=>busy.length;
function tone(t,f,len,vol,type='sawtooth',o={}){if(!room(t,len,vol,o.bus))return;const a=C.createOscillator(),g=C.createGain(),l=C.createBiquadFilter();a.type=type;a.frequency.setValueAtTime(f,t);if(o.to)a.frequency.exponentialRampToValueAtTime(o.to,t+len);if(o.det)a.detune.value=o.det;
  l.type='lowpass';l.Q.value=o.q||.7;l.frequency.setValueAtTime(o.cut||6000,t);if(o.cut2)l.frequency.exponentialRampToValueAtTime(o.cut2,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(o.a||.005));if(o.hold)g.gain.setValueAtTime(vol,t+len*o.hold);g.gain.exponentialRampToValueAtTime(.0001,t+len);a.connect(l).connect(g).connect(o.bus||fx);a.start(t);a.stop(t+len+.03)}
function hiss(t,len,vol,type,freq,to,bus){if(!room(t,len,vol,bus))return;const s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain();s.buffer=noiseBuf;f.type=type;f.frequency.setValueAtTime(freq,t);if(to)f.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(bus||fx);s.start(t,Math.random());s.stop(t+len+.03)}
const kick=t=>tone(t,140,.2,.85,'sine',{to:42,bus:music}), snare=t=>{hiss(t,.17,.36,'highpass',1500,900,music);tone(t,210,.09,.25,'triangle',{to:120,bus:music})}, hatT=(t,v)=>hiss(t,.035,v,'highpass',8000,0,music);
const pad=(t,ch,v,cut)=>{for(const n of ch.slice(1))for(const d of[-8,8])tone(t,F(n),BAR*1.08,v,'sawtooth',{cut,a:.5,hold:.75,det:d,bus:music})}, lead=(t,n,v,l=.2)=>{tone(t,F(n),l,v,'square',{cut:3400,cut2:900,bus:music});tone(t,F(n),l,v*.7,'sawtooth',{cut:4200,det:9,bus:music})};
const HOOK=[73,0,76,0,75,73,0,71, 73,0,0,68,71,0,73,0, 73,0,76,0,78,76,0,75, 76,0,0,73,71,0,68,0];
function tick(){if(!ok()||song)return;while(next<C.currentTime+.30){const t=Math.max(next,C.currentTime+.02),s=step%16,bar=step>>4,ch=CH[bar%4];let m=mode;if(m==='finale')m=bar<4?'pray':bar<8?'power':'dodge';
    const beat=()=>{if(s%4==0)kick(t);if(s%8==4)snare(t);if(s%2==1)hatT(t,.07);if(s%4==2)hatT(t,.13);if(BASS[s])tone(t,F(ch[0]+(s==6||s==14?12:0)),.17,.34,'sawtooth',{cut:950,cut2:200,q:3,bus:music})};
    if(m==='play'||m==='boss')beat();
    if(m==='boss'){if(s%4==0||s%8==6)lead(t,ch[1+(s/2)%3],.045,.2);if(s==0)pad(t,ch,.022,1300)}
    if(m==='boss2'){beat();if(s%2==0)lead(t,ch[1+(s/2)%3]+12,.05,.13);if(s==0)pad(t,ch,.022,1500)}
    if(m==='rain'||m==='pray'){if(s==0)pad(t,ch,m==='rain'?.04:.05,m==='rain'?600:900+bar*250);if(m==='pray'&&s%8==0)tone(t,F(ch[3]+12),1.3,.05,'triangle',{a:.05,bus:music})}
    if(m==='power'){const k=(bar-4)*16+s;if(s==0){pad(t,ch,.05,1800+k*60);tone(t,F(ch[0]),.8,.5,'sawtooth',{cut:1400,cut2:120,bus:music});hiss(t,.6,.25,'highpass',2500,900,music)}if(k>=32&&k%4==0||k>=48&&k%2==0||k>=56)snare(t);if(k%2==0)lead(t,HOOK[k%32]||ch[1]+12,.02+.0009*k,.1)}
    if(m==='dodge'||m==='calm'||m==='traffic'){beat();const h=HOOK[step%32];if(h)lead(t,h,.085,.24);if(s==0){pad(t,ch,.032,2400);if(bar%8==0)hiss(t,1.4,.32,'highpass',4000,1500,music)}if(m==='calm'&&s%2==0)tone(t,F(ch[1+(s/2)%3]+24),.18,.03,'square',{cut:5000,bus:music})}
    next+=BEAT/4/rate;step++}}

// ---- effects. His shots are notes: C sharp minor pentatonic, locked to the sixteenth-note grid
const PENT=[61,64,66,68,71,73,76,78,80,83], RIFF=[0,2,3,2,4,3,5,4,3,2,4,2,3,1,2,0], TUNE=23;
const grid=()=>{const q=BEAT/4/rate,n=Math.ceil((C.currentTime+.034-gridT)/q);return[gridT+n*q,n]};
const now=()=>C.currentTime+.03, on=f=>(...a)=>{if(ok())f(now(),...a)}, key=()=>song?TUNE:0;
export const sfx={
  shoot:on(t=>{tone(t,900,.05,.010,'square',{to:240,cut:4000});if(mode==='rain'){tone(t,180,.12,.03,'square',{to:90,cut:900});return}const[g,n]=grid();if(n===lastNote)return;lastNote=n;const f=F(PENT[RIFF[((n%16)+16)%16]]+oct)*(rate>1?rate:1);tone(g,f,.15,.035,'square',{cut:3800,cut2:900,det:key()});tone(g,f,.15,.026,'sawtooth',{cut:3000,det:key()+8})}),
  hit:on(t=>{hiss(t,.06,.05,'bandpass',2400,900);const[g,n]=grid();tone(g,F(PENT[5+((n%5)+5)%5]+oct),.2,.035,'triangle',{det:key()})}),
  boom:on(t=>{hiss(t,.4,.42,'lowpass',2600,120);tone(t,170,.35,.35,'sine',{to:36});const[g]=grid();for(const n of[61,68])tone(g,F(n+oct),.45,.06,'sawtooth',{cut:3800,cut2:700,det:key()})}),
  pop:on(t=>{tone(t,420,.12,.10,'sine',{to:90});hiss(t,.18,.14,'lowpass',2400,300)}),
  ting:on(t=>{const f=2300+Math.random()*900;tone(t,f,.16,.022,'sine');tone(t,f*1.51,.10,.012,'sine')}),
  jump:on(t=>{tone(t,240,.5,.10,'sawtooth',{to:980,cut:2600});hiss(t,.5,.07,'bandpass',900,3000)}),
  plow:on(t=>{const f=900+Math.random()*700;tone(t,150,.12,.20,'triangle',{to:60});tone(t,f,.22,.022,'sine',{to:f*.8});hiss(t,.05,.09,'bandpass',2000,600);const[g,n]=grid();tone(g,F(PENT[2+((n*2%6)+6)%6]+oct),.22,.035,'sawtooth',{cut:3400,cut2:900,det:key()})}),
  volley:on(t=>{tone(t,190,.14,.30,'triangle',{to:70});const[g]=grid();[73,80,85].forEach((n,i)=>tone(g+i*.03,F(n),.35,.055,'square',{cut:4200,cut2:1200,det:key()}))}),
  returned:on(t=>{tone(t,120,.2,.32,'triangle',{to:45});hiss(t,.12,.16,'bandpass',1800,500);const[g]=grid();[61,68,76].forEach(n=>tone(g,F(n),.4,.05,'sawtooth',{cut:3600,cut2:700,det:key()}))}),
  thud:on(t=>{tone(t,150,.12,.18,'sine',{to:50});hiss(t,.05,.06,'bandpass',2600,900)}),
  whack:on(t=>{tone(t,170,.2,.36,'triangle',{to:60});tone(t,1150,.5,.03,'sine',{to:1080});const[g]=grid();[61,68].forEach(n=>tone(g,F(n+oct),.35,.045,'sawtooth',{cut:3800,cut2:700,det:key()}))}),
  boost:on(t=>{tone(t,160,.7,.12,'sawtooth',{to:760,cut:2400});hiss(t,.8,.12,'bandpass',700,3200)}),
  lasersOff:on(t=>{for(let i=0;i<5;i++)tone(t+i*.13,760-i*90,.22,.05,'square',{to:120,cut:1900});tone(t+.6,300,.6,.09,'sawtooth',{to:45,cut:1200})}),
  ratchet:on(t=>{for(let i=0;i<5;i++)hiss(t+i*.055,.025,.22,'bandpass',1500+i*250)}),
  unlock:on(t=>{const[g]=grid();[37,49,56,61,64,68,73,76,80].forEach((n,i)=>{for(const d of[-6,6])tone(g+i*.018,F(n),1.7,.05,'sawtooth',{cut:4200,cut2:500,det:key()+d,hold:.25})});tone(t+.05,900,.7,.10,'square',{to:60,cut:1800})}),
  swing:on(t=>hiss(t,.26,.34,'bandpass',420,2600)),
  bonk:on(t=>{tone(t,170,.22,.5,'triangle',{to:60});for(const n of[37,56])tone(t,F(n),.5,.13,'sawtooth',{cut:2600,cut2:260,det:key()})}),
  surf:on((t,up)=>tone(t,up?180:520,.35,.18,'sawtooth',{to:up?640:150,cut:2600})),
  hurt:on(t=>{tone(t,240,.2,.24,'square',{to:80,cut:1600});const f=tone1.frequency;f.cancelScheduledValues(t);f.setValueAtTime(420,t);f.setValueAtTime(420,t+.16);f.exponentialRampToValueAtTime(20000,t+.42);for(let i=0;i<4;i++)hiss(t+i*.045,.03,.14,'bandpass',900+i*500)}),
  clunk:on(t=>{hiss(t,.05,.7,'lowpass',2600,300);tone(t,95,.14,.7,'square',{to:50,cut:700});hiss(t+.13,.04,.5,'bandpass',1800,700);tone(t+.24,150,.09,.5,'square',{to:70,cut:900})}),
  zap:on(t=>tone(t,300,.22,.07,'triangle',{to:820})),
  drop:on(t=>{tone(t,520,.2,.10,'sawtooth',{to:90,cut:2600});tone(t+.2,150,.55,.55,'sine',{to:34});hiss(t+.2,.3,.22,'lowpass',1800,150)}),
  join:on((t,n=1)=>{const[g]=grid();tone(g,F(PENT[Math.min(9,n-1)]),.12,.045,'square',{cut:2600,det:key()})}),
  snap:on(t=>{hiss(t,.05,.12,'highpass',4200,2200);tone(t,1500+Math.random()*500,.10,.022,'triangle',{to:700})}),
  sizzle:on(t=>hiss(t,.16,.12,'bandpass',3200,1100)),
  soak:on(t=>{tone(t,250,.17,.17,'sine',{to:85});tone(t+.05,150,.14,.10,'sine',{to:62})}),
  glass:on(t=>{hiss(t,.16,.24,'highpass',5200,2600);for(let i=0;i<5;i++)tone(t+i*.022,2100+Math.random()*2600,.24,.022,'sine')}),
  fizz:on(t=>{for(let i=0;i<4;i++)hiss(t+i*.05,.035,.16,'bandpass',3600-i*600);tone(t,520,.3,.07,'sawtooth',{to:50,cut:2200})}),
  crackle:on(t=>{hiss(t,.022,.09,'bandpass',3000+Math.random()*2500);hiss(t+.035+Math.random()*.03,.018,.07,'bandpass',4200)}),
  shock:on(t=>{for(let i=0;i<7;i++)hiss(t+i*.04,.03,.24,'bandpass',i%2?4200:2300);tone(t,110,.34,.20,'sawtooth',{to:75,cut:2600})}),
  thunder:on(t=>{hiss(t,2.2,.5,'lowpass',700,60);hiss(t+.12,1.2,.25,'lowpass',1800,90)}),
  win:on(t=>[61,64,68,73,76].forEach((n,i)=>tone(t+i*.09,F(n),.5,.12,'square',{cut:3500}))),
  slow:on(t=>tone(t,500,1.4,.22,'sawtooth',{to:45,cut:1600,cut2:200})),
  heart:on(t=>{tone(t,62,.18,.7,'sine',{to:40});tone(t+.24,56,.2,.55,'sine',{to:36})}),
  choir:on(t=>{if(!song)[61,64,68,73].forEach((n,i)=>{for(const d of[-7,7])tone(t+i*.12,F(n),3.6,.035,'triangle',{a:1.1,det:d,cut:2200})})}),
  ghost:on(t=>{for(let i=0;i<3;i++)tone(t+i*.28,520+i*40,.5,.07,'sine',{to:760-i*60,a:.12})}),
  hat:on(t=>{[73,76,80,85].forEach((n,i)=>tone(t+i*.06,F(n),1.1,.08,'triangle',{det:key()}));tone(t,110,.5,.35,'sine',{to:55})}),
  tele:on(t=>{const[,n]=grid();tone(t,F(PENT[5+((n*3%5)+5)%5]+12),.10,.05,'sine',{det:key()});hiss(t,.05,.09,'highpass',3000)}),
  slam:on(t=>{tone(t,120,.7,.7,'sine',{to:30});hiss(t,.5,.3,'lowpass',1500,100)})};
// the same sound twice in a blink is just noise: let one through
{const gap={shoot:0,hit:.06,boom:.11,pop:.06,ting:.07,soak:.05,drop:.3,join:.05,snap:.06,sizzle:.08,glass:.09,fizz:.08,crackle:.09,shock:.2,plow:.08,whack:.08,bonk:.09,thud:.07,zap:.07,slam:.14,clunk:.08,jump:.08,returned:.08,tele:.05,volley:.1,win:.25,boost:.15},last={};for(const k in sfx){const f=sfx[k],w=gap[k]??.05;if(w)sfx[k]=(...a)=>{const n=C?C.currentTime:0;if(n-(last[k]??-9)<w)return;last[k]=n;f(...a)}}}
