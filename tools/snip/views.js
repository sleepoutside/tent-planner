<script>
/* 瀏覽次數（Abacus）：所有頁面共用同一個累計總數（鍵 views，與 index.html 相同）。只在 *.github.io 上累加，其他地方只讀取。 */
(function(){
  var els=document.querySelectorAll('.views'),live=/\.github\.io$/.test(location.hostname);
  function put(t){ Array.prototype.forEach.call(els,function(el){ el.textContent='瀏覽 '+t+' 次'; }); }
  if(!els.length||!window.fetch) return; put('—');
  fetch('https://abacus.jasoncameron.dev/'+(live?'hit':'get')+'/sleepoutside-tent-planner/views').then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(d){ if(d&&typeof d.value==='number') put(d.value.toLocaleString('en-US')); }).catch(function(){});
})();
</script>
