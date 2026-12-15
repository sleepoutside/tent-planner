<script>
(function(){ var b=document.getElementById('boot'); if(!b) return; var done=false;
  function hide(){ if(done) return; done=true; b.classList.add('out'); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); },400); }
  function go(){ requestAnimationFrame(function(){ requestAnimationFrame(hide); }); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go();
  setTimeout(hide,12000); })();
</script>
