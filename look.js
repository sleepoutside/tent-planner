/* 色調與光影（2026-12-23「折衷版」，所有 3D 頁共用；放在 three.min.js 後面、頁面程式前面載入）。
   頁面裡的顏色都寫成 sRGB 十六進位：進來時加一點飽和度再轉成線性，讀出來時轉回 sRGB，
   renderer 用線性光＋電影感色調，畫面上的天空光與太陽光在每次繪圖時才乘上係數（不改到頁面程式讀到的數值）。 */
(function(){
  var T=window.THREE; if(!T) return;
  var LOOK=window.LOOK={sat:.28,exp:1.08,hemi:.55,sun:1.85};
  var C=T.Color.prototype,sh=C.setHex,ss=C.setStyle,gh=C.getHex,gs=C.getStyle,inStyle=0,HS={};
  C.setHex=function(h){ sh.call(this,h); if(inStyle) return this; this.getHSL(HS); if(HS.s>.08) this.setHSL(HS.h,Math.min(1,HS.s*(1+LOOK.sat)),HS.l); return this.convertSRGBToLinear(); };
  C.setStyle=function(s){ inStyle++; try{ ss.call(this,s); } finally{ inStyle--; } return inStyle?this:this.convertSRGBToLinear(); };
  C.getHex=function(){ return gh.call(this.clone().convertLinearToSRGB()); };
  C.getStyle=function(){ return gs.call(this.clone().convertLinearToSRGB()); };
  /* pictures (canvas or image textures) are sRGB; render targets such as shadow maps stay linear */
  var TP=T.Texture.prototype;
  Object.defineProperty(TP,'encoding',{configurable:true,
    get:function(){ return this._enc==null?T.LinearEncoding:this._enc; },
    set:function(v){ var im=this.image,pic=typeof HTMLCanvasElement!=='undefined'&&(im instanceof HTMLCanvasElement||(typeof HTMLImageElement!=='undefined'&&im instanceof HTMLImageElement));
      this._enc=(v===T.LinearEncoding&&pic)?T.sRGBEncoding:v; }});
  var R0=T.WebGLRenderer;
  T.WebGLRenderer=function(o){ var r=new R0(o),rd=r.render,L=[];
    r.outputEncoding=T.sRGBEncoding; r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=LOOK.exp;
    r.render=function(scene,cam){ L.length=0;
      if(scene&&scene.traverseVisible) scene.traverseVisible(function(x){ if(x.isHemisphereLight||x.isDirectionalLight){ L.push(x,x.intensity); x.intensity*=x.isHemisphereLight?LOOK.hemi:LOOK.sun; } });
      try{ return rd.call(r,scene,cam); } finally{ for(var i=0;i<L.length;i+=2) L[i].intensity=L[i+1]; } };
    return r; };
  T.WebGLRenderer.prototype=R0.prototype;
})();
