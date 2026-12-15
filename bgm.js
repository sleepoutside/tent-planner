/* 背景音樂：瀏覽器即時合成的柔和和弦＋撥弦，不使用任何音檔（無版權問題）。
   每頁用 <script src="bgm.js" data-pos="br" defer></script> 載入；data-pos = br/bl/tr/tl 決定按鈕放哪個角落，
   data-m-pos 可另外指定手機版（寬 ≤ 900px）的角落、data-m-css 微調位置；data-after="#id" / data-m-after="#id" 則在電腦版／手機版把按鈕排進那個元素後面（例如工具列、更多選單）；data-in="選擇器" 則在電腦版放進那個區塊的右上角。開關狀態記在 localStorage，換頁後第一次點畫面就會接著播。 */
(function(){
  var KEY='sleepoutsideBgm', me=document.currentScript||{};
  function at(k){ return (me.getAttribute&&me.getAttribute(k))||''; }
  var pos=at('data-pos')||'br', mpos=at('data-m-pos')||pos, after=at('data-after'), mafter=at('data-m-after'), inside=at('data-in'), mcss=at('data-m-css');
  var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
  function want(){ try{ return localStorage.getItem(KEY)==='1'; }catch(e){ return false; } }
  function save(v){ try{ localStorage.setItem(KEY,v?'1':'0'); }catch(e){} }

  function corner(p){ var v=p.charAt(0)==='t'?'top:max(12px,env(safe-area-inset-top))':'bottom:max(12px,env(safe-area-inset-bottom))';
    var h=p.charAt(1)==='l'?'left:12px':'right:12px'; return v+';'+h+';'; }
  var css='.bgm-btn{position:fixed;'+corner(pos)+'z-index:60;display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 12px;border-radius:999px;'
    +'border:1px solid #d6cca8;background:rgba(248,241,227,.94);color:#3e5b3a;font:600 14px/1 -apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;'
    +'cursor:pointer;box-shadow:0 2px 8px rgba(45,42,32,.15);-webkit-tap-highlight-color:transparent}'
    +'.bgm-btn .n{font-size:17px}.bgm-btn[aria-pressed=true]{background:#3e5b3a;border-color:#3e5b3a;color:#f8f1e3}'
    +'.bgm-btn[aria-pressed=true] .n{animation:bgmB 1.6s ease-in-out infinite}'
    +'.bgm-btn:focus-visible{outline:3px solid #c4672c;outline-offset:2px}'
    +'@keyframes bgmB{50%{transform:translateY(-2px)}}@media (prefers-reduced-motion:reduce){.bgm-btn .n{animation:none!important}}'
    +'@media (max-width:900px){.bgm-btn{top:auto;bottom:auto;left:auto;right:auto;'+corner(mpos)+'height:36px;padding:0 11px;font-size:13px;'+mcss+'}.bgm-btn .t{display:none}}'
    +'.bgm-btn.bgm-inline{position:static;height:auto;gap:4px;justify-content:center}.bgm-btn.bgm-inline .t{display:inline}@media (min-width:901px){.bgm-btn.bgm-inline .t{display:none}.bgm-btn.bgm-inline{min-width:38px}}'
    +'.bgm-btn.bgm-abs{position:absolute;top:10px;right:12px;bottom:auto;left:auto;z-index:3}'
    +'body.ui-off .bgm-btn{display:none}@media print{.bgm-btn{display:none}}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  var b=document.createElement('button'); b.type='button'; b.className='bgm-btn'; b.setAttribute('aria-pressed','false');
  b.setAttribute('aria-label','背景音樂'); b.title='背景音樂（開／關）'; b.innerHTML='<span class="n" aria-hidden="true">♪</span><span class="t">音樂</span>';

  var ctx=null, out=null, mus=null, timer=null, on=false;
  var hz=function(m){ return 440*Math.pow(2,(m-69)/12); }, rnd=function(a,c){ return a+Math.random()*(c-a); };
  var CHORDS=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,62]], SCALE=[60,62,64,67,69,72,74,76,79], ci=0, nextChord=0, nextNote=0;
  function build(){
    ctx=new AC(); var comp=ctx.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=4; comp.connect(ctx.destination);
    out=ctx.createGain(); out.gain.value=0; out.connect(comp);
    var n=Math.floor(ctx.sampleRate*2.6), ir=ctx.createBuffer(2,n,ctx.sampleRate);
    for(var c=0;c<2;c++){ var d=ir.getChannelData(c); for(var i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.4); }
    var rev=ctx.createConvolver(); rev.buffer=ir; var wet=ctx.createGain(); wet.gain.value=.35; var dry=ctx.createGain(); dry.gain.value=.8;
    rev.connect(wet); wet.connect(out); dry.connect(out); mus=ctx.createGain(); mus.connect(dry); mus.connect(rev);
  }
  function lp(f){ var x=ctx.createBiquadFilter(); x.type='lowpass'; x.frequency.value=f; return x; }
  function panTo(p){ if(!ctx.createStereoPanner) return mus; var s=ctx.createStereoPanner(); s.pan.value=p; s.connect(mus); return s; }
  function tick(){
    if(!on||ctx.state!=='running') return; var t=ctx.currentTime;
    if(t>=nextChord-.05){ var t0=Math.max(t,nextChord); nextChord=t0+6; var ch=CHORDS[ci++%CHORDS.length];
      ch.forEach(function(m){ [-6,6].forEach(function(dt){ var o=ctx.createOscillator(), f=lp(900), g=ctx.createGain(); o.type='triangle'; o.frequency.value=hz(m); o.detune.value=dt;
        g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(.045,t0+1.8); g.gain.setValueAtTime(.045,t0+4.6); g.gain.linearRampToValueAtTime(0,t0+6.4);
        o.connect(f); f.connect(g); g.connect(mus); o.start(t0); o.stop(t0+6.6); }); }); }
    if(t>=nextNote){ nextNote=t+rnd(.35,.75); if(Math.random()<.65){ var m=SCALE[Math.floor(Math.random()*SCALE.length)], o=ctx.createOscillator(), o2=ctx.createOscillator(), f=lp(2400), g=ctx.createGain(), g2=ctx.createGain();
      o.type='triangle'; o2.type='sine'; o.frequency.value=hz(m); o2.frequency.value=hz(m+12); g2.gain.value=.25;
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.12,t+.006); g.gain.exponentialRampToValueAtTime(.0001,t+1.6);
      o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(panTo(rnd(-.4,.4))); o.start(t); o2.start(t); o.stop(t+1.7); o2.stop(t+1.7); } }
  }
  function set(v){
    on=v; save(v); b.setAttribute('aria-pressed',String(v));
    if(v){ try{ if(!ctx) build(); var p=ctx.resume(); nextChord=ctx.currentTime; nextNote=ctx.currentTime+.5;
        out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(.55,ctx.currentTime,.6);
        if(!timer) timer=setInterval(tick,100); if(p&&p.catch) p.catch(function(){}); }
      catch(e){ on=false; b.setAttribute('aria-pressed','false'); } }
    else if(ctx){ out.gain.setTargetAtTime(0,ctx.currentTime,.25); setTimeout(function(){ if(!on&&ctx) ctx.suspend(); },900); }
  }
  b.addEventListener('click',function(e){ e.stopPropagation(); set(!on); });
  /* 上一頁有開音樂：瀏覽器不允許自動播放，等使用者第一次點畫面或按鍵再接著播 */
  if(want()){ b.setAttribute('aria-pressed','true'); var go=function(e){ if(e.target===b) return; rm(); if(want()&&!on) set(true); },
      rm=function(){ ['pointerdown','keydown','touchend'].forEach(function(k){ document.removeEventListener(k,go,true); }); };
    ['pointerdown','keydown','touchend'].forEach(function(k){ document.addEventListener(k,go,true); }); }
  document.addEventListener('visibilitychange',function(){ if(!ctx) return; if(document.hidden) ctx.suspend(); else if(on) ctx.resume(); });
  var mq=window.matchMedia('(max-width:900px)');
  function add(){ var sel=mq.matches?mafter:after, a=sel&&document.querySelector(sel), box=!mq.matches&&inside&&document.querySelector(inside);
    b.classList.toggle('bgm-inline',!!a&&!box); b.classList.toggle('bgm-abs',!!box);
    if(box){ if(b.parentNode!==box) box.appendChild(b); }
    else if(a){ if(a.nextSibling!==b) a.parentNode.insertBefore(b,a.nextSibling); } else if(b.parentNode!==document.body) document.body.appendChild(b); }
  if(mq.addEventListener) mq.addEventListener('change',add); else if(mq.addListener) mq.addListener(add);
  if(document.body) add(); else document.addEventListener('DOMContentLoaded',add);
})();
