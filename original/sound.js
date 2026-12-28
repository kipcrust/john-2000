// Music and sound. By default everything is synthesised here; a player can also load a soundtrack file, which stays on their device.
export const BPM=126, BAR=240/BPM, BEAT=60/BPM;
let C=null,master,music,tone1,noiseBuf,rainG,muted=false,mode='off',rate=1,gridT=0,t0=null,song=null,live=[],step=0,next=0,oct=0,lastNote=-1;
const F=n=>440*2**((n-69)/12);
export const fake={v:false};                                   // tests drive the clock themselves
export function unlock(){if(C){if(C.state!=='running')C.resume();return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A();try{navigator.audioSession.type='playback'}catch{} // an iPhone's silent switch would otherwise mute the game

  const lim=C.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=8;lim.connect(C.destination);master=C.createGain();master.gain.value=muted?0:.6;master.connect(lim);
  tone1=C.createBiquadFilter();tone1.type='lowpass';tone1.frequency.value=20000;tone1.connect(master);music=C.createGain();music.gain.value=.8;music.connect(tone1);
  noiseBuf=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const r=C.createBufferSource();r.buffer=noiseBuf;r.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.4;rainG=C.createGain();rainG.gain.value=0;r.connect(f).connect(rainG).connect(master);r.start();
  gridT=C.currentTime;setInterval(tick,30)}
export const mute=v=>{muted=v;if(C)master.gain.setTargetAtTime(v?0:.6,C.currentTime,.03)};
export const pause=v=>{if(C)v?C.suspend():C.resume()};
export const setRain=v=>{if(C)rainG.gain.setTargetAtTime(v,C.currentTime,.25)};
const ok=()=>C&&C.state==='running';

// ---- a loaded soundtrack: one file, four parts, found by the click at its start
const PART={fight:[.40002,35,50],lift:[31.22622,59,74],pad:[62.05240,7,18],full:[85.25957,23,50]};
export async function useSong(buf){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,b=await(C||new O(2,1,44100)).decodeAudioData(buf.slice(0)),d=b.getChannelData(0),n=Math.min(d.length,b.sampleRate*.45);let k=-1;for(let i=0;i<n;i++)if(Math.abs(d[i])>.3){k=i;break}
  if(k<0||Math.abs(b.duration-139)>3)throw new Error('not the soundtrack');song={b,z:k/b.sampleRate};if(C&&['play','boss','boss2','rain'].includes(mode)){const m=mode;mode='';setMusic(m)}}
export const hasSong=()=>!!song;
const at=(part,bar)=>song.z+PART[part][0]+(bar-PART[part][1])*BAR;
function cutAll(t,fade=.012){for(const s of live){s.g.gain.cancelScheduledValues(t);s.g.gain.setValueAtTime(s.v,t);s.g.gain.linearRampToValueAtTime(0,t+fade);try{s.s.stop(t+fade+.02)}catch{}}live=[]}
function clip(part,a,z,t,o={}){const s=C.createBufferSource(),g=C.createGain(),v=o.v??1;s.buffer=song.b;s.playbackRate.value=o.rate||1;const from=at(part,a)+(o.skip||0),to=at(part,z+1);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.fade||.006));s.connect(g).connect(music);
  if(o.loop){s.loop=true;s.loopStart=at(part,a);s.loopEnd=to;s.start(t,from)}else{const len=(to-from)/(o.rate||1);s.start(t,from);if(!o.open){g.gain.setValueAtTime(v,t+len);g.gain.linearRampToValueAtTime(0,t+len+.012);s.stop(t+len+.03)}}
  const h={s,g,v};live.push(h);s.onended=()=>{live=live.filter(x=>x!==h)};return h}

// ---- what plays when
export function setMusic(m){if(mode===m)return;const was=mode;mode=m;if(!C)return;const t=C.currentTime+.03;tone1.frequency.cancelScheduledValues(t);tone1.frequency.setValueAtTime(20000,t);oct=m==='boss'||m==='boss2'?12:0;
  if(m==='play'||(m==='boss'&&was!=='play')){rate=1;gridT=t;t0=null;step=0;next=t;if(song){cutAll(t);clip('fight',35,50,t,{loop:true})}}
  if(m==='boss2'){sfx.clunk();rate=1;gridT=t+BEAT;step=0;next=gridT;if(song){cutAll(t);clip('lift',59,74,gridT,{rate});clip('fight',35,50,gridT+16*BAR/rate,{loop:true,rate})}}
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
function tone(t,f,len,vol,type='sawtooth',o={}){const a=C.createOscillator(),g=C.createGain(),l=C.createBiquadFilter();a.type=type;a.frequency.setValueAtTime(f,t);if(o.to)a.frequency.exponentialRampToValueAtTime(o.to,t+len);if(o.det)a.detune.value=o.det;
  l.type='lowpass';l.Q.value=o.q||.7;l.frequency.setValueAtTime(o.cut||6000,t);if(o.cut2)l.frequency.exponentialRampToValueAtTime(o.cut2,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(o.a||.005));if(o.hold)g.gain.setValueAtTime(vol,t+len*o.hold);g.gain.exponentialRampToValueAtTime(.0001,t+len);a.connect(l).connect(g).connect(o.bus||master);a.start(t);a.stop(t+len+.03)}
function hiss(t,len,vol,type,freq,to,bus){const s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain();s.buffer=noiseBuf;f.type=type;f.frequency.setValueAtTime(freq,t);if(to)f.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(bus||master);s.start(t,Math.random());s.stop(t+len+.03)}
const kick=t=>tone(t,140,.2,.85,'sine',{to:42,bus:music}), snare=t=>{hiss(t,.17,.36,'highpass',1500,900,music);tone(t,210,.09,.25,'triangle',{to:120,bus:music})}, hatT=(t,v)=>hiss(t,.035,v,'highpass',8000,0,music);
const pad=(t,ch,v,cut)=>{for(const n of ch.slice(1))for(const d of[-8,8])tone(t,F(n),BAR*1.08,v,'sawtooth',{cut,a:.5,hold:.75,det:d,bus:music})}, lead=(t,n,v,l=.2)=>{tone(t,F(n),l,v,'square',{cut:3400,cut2:900,bus:music});tone(t,F(n),l,v*.7,'sawtooth',{cut:4200,det:9,bus:music})};
const HOOK=[73,0,76,0,75,73,0,71, 73,0,0,68,71,0,73,0, 73,0,76,0,78,76,0,75, 76,0,0,73,71,0,68,0];
function tick(){if(!ok()||song)return;while(next<C.currentTime+.14){const t=Math.max(next,C.currentTime),s=step%16,bar=step>>4,ch=CH[bar%4];let m=mode;if(m==='finale')m=bar<4?'pray':bar<8?'power':'dodge';
    const beat=()=>{if(s%4==0)kick(t);if(s%8==4)snare(t);if(s%2==1)hatT(t,.07);if(s%4==2)hatT(t,.13);if(BASS[s])tone(t,F(ch[0]+(s==6||s==14?12:0)),.17,.34,'sawtooth',{cut:950,cut2:200,q:3,bus:music})};
    if(m==='play'||m==='boss')beat();
    if(m==='boss2'){beat();if(s%2==0)lead(t,ch[1+(s/2)%3]+12,.05,.13);if(s==0)pad(t,ch,.022,1500)}
    if(m==='rain'||m==='pray'){if(s==0)pad(t,ch,m==='rain'?.04:.05,m==='rain'?600:900+bar*250);if(m==='pray'&&s%8==0)tone(t,F(ch[3]+12),1.3,.05,'triangle',{a:.05,bus:music})}
    if(m==='power'){const k=(bar-4)*16+s;if(s==0){pad(t,ch,.05,1800+k*60);tone(t,F(ch[0]),.8,.5,'sawtooth',{cut:1400,cut2:120,bus:music});hiss(t,.6,.25,'highpass',2500,900,music)}if(k>=32&&k%4==0||k>=48&&k%2==0||k>=56)snare(t);if(k%2==0)lead(t,HOOK[k%32]||ch[1]+12,.02+.0009*k,.1)}
    if(m==='dodge'||m==='calm'){beat();const h=HOOK[step%32];if(h)lead(t,h,.085,.24);if(s==0){pad(t,ch,.032,2400);if(bar%8==0)hiss(t,1.4,.32,'highpass',4000,1500,music)}if(m==='calm'&&s%2==0)tone(t,F(ch[1+(s/2)%3]+24),.18,.03,'square',{cut:5000,bus:music})}
    next+=BEAT/4/rate;step++}}

// ---- effects. His shots are notes: C sharp minor pentatonic, locked to the sixteenth-note grid
const PENT=[61,64,66,68,71,73,76,78,80,83], RIFF=[0,2,3,2,4,3,5,4,3,2,4,2,3,1,2,0], TUNE=23;
const grid=()=>{const q=BEAT/4/rate,n=Math.ceil((C.currentTime+.004-gridT)/q);return[gridT+n*q,n]};
const now=()=>C.currentTime, on=f=>(...a)=>{if(ok())f(now(),...a)}, key=()=>song?TUNE:0;
export const sfx={
  shoot:on(t=>{tone(t,900,.05,.035,'square',{to:240,cut:4000});if(mode==='rain'){tone(t,180,.12,.08,'square',{to:90,cut:900});return}const[g,n]=grid();if(n===lastNote)return;lastNote=n;const f=F(PENT[RIFF[((n%16)+16)%16]]+oct)*(rate>1?rate:1);tone(g,f,.15,.12,'square',{cut:3800,cut2:900,det:key()});tone(g,f,.15,.09,'sawtooth',{cut:3000,det:key()+8})}),
  hit:on(t=>{hiss(t,.06,.13,'bandpass',2400,900);const[g,n]=grid();tone(g,F(PENT[5+((n%5)+5)%5]+oct),.2,.07,'triangle',{det:key()})}),
  boom:on(t=>{hiss(t,.4,.42,'lowpass',2600,120);tone(t,170,.35,.35,'sine',{to:36});const[g]=grid();for(const n of[61,68,71,76])tone(g,F(n+oct),.5,.06,'sawtooth',{cut:3800,cut2:700,det:key()})}),
  swing:on(t=>hiss(t,.26,.34,'bandpass',420,2600)),
  bonk:on(t=>{tone(t,170,.22,.5,'triangle',{to:60});for(const n of[37,49,56,61])tone(t,F(n),.55,.13,'sawtooth',{cut:2600,cut2:260,det:key()})}),
  surf:on((t,up)=>tone(t,up?180:520,.35,.18,'sawtooth',{to:up?640:150,cut:2600})),
  hurt:on(t=>{tone(t,240,.2,.24,'square',{to:80,cut:1600});const f=tone1.frequency;f.cancelScheduledValues(t);f.setValueAtTime(420,t);f.setValueAtTime(420,t+.16);f.exponentialRampToValueAtTime(20000,t+.42);for(let i=0;i<4;i++)hiss(t+i*.045,.03,.14,'bandpass',900+i*500)}),
  clunk:on(t=>{hiss(t,.05,.7,'lowpass',2600,300);tone(t,95,.14,.7,'square',{to:50,cut:700});hiss(t+.13,.04,.5,'bandpass',1800,700);tone(t+.24,150,.09,.5,'square',{to:70,cut:900})}),
  zap:on(t=>tone(t,300,.22,.07,'triangle',{to:820})),
  thunder:on(t=>{hiss(t,2.2,.8,'lowpass',700,60);hiss(t+.12,1.2,.45,'lowpass',1800,90)}),
  win:on(t=>[61,64,68,73,76].forEach((n,i)=>tone(t+i*.09,F(n),.5,.12,'square',{cut:3500}))),
  slow:on(t=>tone(t,500,1.4,.22,'sawtooth',{to:45,cut:1600,cut2:200})),
  heart:on(t=>{tone(t,62,.18,.7,'sine',{to:40});tone(t+.24,56,.2,.55,'sine',{to:36})}),
  choir:on(t=>{if(!song)[61,64,68,73].forEach((n,i)=>{for(const d of[-7,7])tone(t+i*.12,F(n),3.6,.035,'triangle',{a:1.1,det:d,cut:2200})})}),
  ghost:on(t=>{for(let i=0;i<3;i++)tone(t+i*.28,520+i*40,.5,.07,'sine',{to:760-i*60,a:.12})}),
  hat:on(t=>{[73,76,80,85].forEach((n,i)=>tone(t+i*.06,F(n),1.1,.08,'triangle',{det:key()}));tone(t,110,.5,.35,'sine',{to:55})}),
  tele:on(t=>{const[,n]=grid();tone(t,F(PENT[5+((n*3%5)+5)%5]+12),.10,.05,'sine',{det:key()});hiss(t,.05,.09,'highpass',3000)}),
  slam:on(t=>{tone(t,120,.7,.7,'sine',{to:30});hiss(t,.5,.3,'lowpass',1500,100)})};
