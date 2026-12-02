/* Guide "Cars we've shipped" cards: one card changes car at a time. Extra photos load only when needed. */
(function(){
  var box=document.querySelector('.sl-deals[data-more]'); if(!box) return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var figs=box.querySelectorAll('figure'); if(figs.length<2) return;
  function item(f){var i=f.querySelector('img');return {src:i.getAttribute('src'),alt:i.alt,name:f.querySelector('figcaption b').textContent};}
  var queue=box.getAttribute('data-more').split(';').map(function(s){var p=s.split('|');return {src:p[0],alt:p[1],name:p[2]};});
  var shown=[].map.call(figs,item), slot=0, timer=null, visible=false;
  function swap(){
    var f=figs[slot], next=queue.shift(); queue.push(shown[slot]); shown[slot]=next; slot=1-slot;
    var img=new Image(); img.alt=next.alt; img.width=800; img.height=600; img.decoding='async'; img.className='gp-new';
    img.onload=function(){
      var old=f.querySelector('img'); f.insertBefore(img,old.nextSibling);
      var cap=f.querySelector('figcaption'); cap.className='fade';
      requestAnimationFrame(function(){requestAnimationFrame(function(){img.className='gp-new on';});});
      setTimeout(function(){cap.querySelector('b').textContent=next.name;cap.className='';},450);
      setTimeout(function(){img.className='';f.removeChild(old);},950);
    };
    img.src=next.src;
  }
  function run(on){ if(on&&!timer){timer=setInterval(swap,3500);} else if(!on&&timer){clearInterval(timer);timer=null;} }
  if('IntersectionObserver' in window){ new IntersectionObserver(function(es){visible=es[0].isIntersecting;run(visible&&!document.hidden);}).observe(box); } else run(true);
  document.addEventListener('visibilitychange',function(){run(visible&&!document.hidden);});
})();
