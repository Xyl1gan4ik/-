/* Зграя — спільний скрипт для index.html і cocktails.html */
(function(){
  var root=document.documentElement; root.classList.add('js');
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $=function(id){ return document.getElementById(id); };
  var noop=function(){};

  /* age gate: показується при кожному новому візиті, зникає лише після «Так» */
  var gate=$('gate'), onGatePass=[], ok=root.classList.contains('age-ok');
  if(gate){
    $('gate-yes').addEventListener('click',function(){
      try{ sessionStorage.setItem('zgraya-age','1'); }catch(e){}
      root.classList.add('age-pass'); gate.classList.add('off');
      setTimeout(function(){ root.classList.add('age-ok'); },1100);
      onGatePass.forEach(function(f){ setTimeout(f,50); });
    });
    $('gate-no-btn').addEventListener('click',function(){ $('gate-no').hidden=false; });
    if(!ok) setTimeout(function(){ $('gate-yes').focus({preventScroll:true}); },50);
  }

  /* cookie consent */
  var ck=$('cookie'), CK='zgraya-cookies', choice=null;
  try{ choice=localStorage.getItem(CK); }catch(e){}
  window.zgrayaConsent=function(){ return choice; }; /* 'all' | 'necessary' | null — для підключення аналітики */
  function showCookie(){ if(ck){ ck.hidden=false; requestAnimationFrame(function(){ ck.classList.add('on'); }); } }
  function hideCookie(){ if(ck){ ck.classList.remove('on'); setTimeout(function(){ ck.hidden=true; },500); } }
  if(ck){
    ck.querySelectorAll('[data-cookie]').forEach(function(b){ b.addEventListener('click',function(){
      choice=b.getAttribute('data-cookie');
      try{ localStorage.setItem(CK,choice); }catch(e){}
      document.dispatchEvent(new CustomEvent('zgraya:consent',{detail:choice}));
      hideCookie();
    }); });
    if(!choice){ if(ok) setTimeout(showCookie,900); else onGatePass.push(function(){ setTimeout(showCookie,900); }); }
    var co=$('cookie-open'); if(co) co.addEventListener('click',showCookie);
  }

  /* hero video: грає один раз за завантаження сторінки і зупиняється на останньому кадрі.
     Стартує після підтвердження віку (або одразу, якщо вік уже підтверджено в цьому візиті).
     Знову програється лише після перезавантаження сторінки. */
  var hv=$('hero-video');
  if(hv){
    hv.loop=false; hv.removeAttribute('loop');
    var started=false, finished=false;
    var play=function(){ if(finished||reduce) return; var p=hv.play(); if(p&&p.catch) p.catch(noop); };
    var start=function(){ if(started) return; started=true; try{ hv.currentTime=0; }catch(e){} play(); };
    hv.addEventListener('ended',function(){
      finished=true; /* браузер сам залишає останній кадр на екрані */
    });
    if(!reduce){
      if(ok) start(); else onGatePass.push(start);
      /* пауза поза екраном, продовження з того ж місця — але не після завершення */
      if('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){
        if(!started||finished) return;
        e.isIntersecting?play():hv.pause();
      }); }).observe(hv);
      /* повернення кнопкою «Назад» з кешу браузера не перезапускає відео */
      addEventListener('pageshow',function(ev){ if(ev.persisted&&finished) hv.pause(); });
    }
  }

  /* nav: прозора над темним першим екраном, світла панель далі */
  var nav=$('nav'), darkTop=document.querySelector('[data-nav-dark]');
  function navState(){ if(!nav) return; var solid=!darkTop||darkTop.getBoundingClientRect().bottom<=(nav.offsetHeight||64); nav.classList.toggle('solid',solid); }
  navState(); addEventListener('scroll',navState,{passive:true}); addEventListener('resize',navState);

  /* menu */
  var mb=$('menu-btn');
  function setMenu(open){ if(!mb) return; root.classList.toggle('menu-open',open); mb.setAttribute('aria-expanded',open); mb.textContent=open?(mb.getAttribute('data-close')||'Close'):(mb.getAttribute('data-open')||'Menu'); document.body.style.overflow=open?'hidden':''; }
  if(mb){
    mb.addEventListener('click',function(){ setMenu(!root.classList.contains('menu-open')); });
    document.querySelectorAll('#drawer a').forEach(function(a){ a.addEventListener('click',function(){ setMenu(false); }); });
  }

  /* reveal */
  var els=document.querySelectorAll('.rv, .sh');
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{rootMargin:'0px 0px -8% 0px',threshold:.08});
    els.forEach(function(el){ io.observe(el); });
  } else els.forEach(function(el){ el.classList.add('in'); });

  /* manifest: words light up with scroll */
  var man=$('man-text'), words=[], scrub=noop;
  if(man){
    var nodes=[].slice.call(man.childNodes); man.innerHTML='';
    nodes.forEach(function(n){
      var hl=n.nodeType===1;
      n.textContent.split(/(\s+)/).forEach(function(t){
        if(!t) return;
        if(/^\s+$/.test(t)){ man.appendChild(document.createTextNode(t)); return; }
        var s=document.createElement('span'); s.className='w'+(hl?' hl':''); s.textContent=t; man.appendChild(s); words.push(s);
      });
    });
    scrub=function(){
      if(reduce){ words.forEach(function(w){ w.classList.add('on'); }); return; }
      var r=man.getBoundingClientRect(), vh=innerHeight;
      var p=(vh*.85-r.top)/(r.height+vh*.35);
      var n=Math.round(Math.min(1,Math.max(0,p))*words.length);
      words.forEach(function(w,i){ w.classList.toggle('on',i<n); });
    };
  }

  /* process: pinned horizontal scroll */
  var proc=$('process'), track=$('proc-track'), sizeProc=noop, moveProc=noop;
  if(proc&&track){
    var fill=$('proc-fill'), count=$('proc-count'), steps=[].slice.call(track.querySelectorAll('.pstep')), dist=0;
    var pad=function(n){ return (n<10?'0':'')+n; };
    moveProc=function(){
      if(reduce) return;
      var r=proc.getBoundingClientRect(), p=Math.min(1,Math.max(0,-r.top/Math.max(1,dist)));
      track.style.transform='translate3d('+(-p*dist)+'px,0,0)';
      fill.style.transform='scaleX('+p+')';
      var vw=innerWidth, active=0;
      steps.forEach(function(c,k){ if(c.getBoundingClientRect().left<vw*.5) active=k; });
      if(p>=.995) active=steps.length-1;
      count.textContent=pad(active+1)+' / '+pad(steps.length);
    };
    sizeProc=function(){
      if(reduce) return;
      proc.classList.add('pin');
      dist=Math.max(0,track.scrollWidth-innerWidth);
      proc.style.height=(innerHeight+dist)+'px';
      moveProc();
    };
    onGatePass.push(sizeProc);
  }

  /* servings scaler (recipe page) */
  var serv=[].slice.call(document.querySelectorAll('.serv button'));
  var amounts=[].slice.call(document.querySelectorAll('[data-ml]'));
  var dec=document.documentElement.lang==='uk'?',':'.';
  serv.forEach(function(btn){ btn.addEventListener('click',function(){
    var k=+btn.getAttribute('data-k');
    serv.forEach(function(x){ x.setAttribute('aria-pressed',x===btn); });
    amounts.forEach(function(el){
      var v=+el.getAttribute('data-ml')*k, s=(Math.round(v*10)/10).toString().replace('.',dec);
      el.textContent=s+' '+el.getAttribute('data-unit');
      if(!reduce){ el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); setTimeout(function(){ el.classList.remove('bump'); },350); }
    });
  }); });

  /* cocktail filter (сторінка коктейлів) */
  var chips=[].slice.call(document.querySelectorAll('.ck-filter button'));
  chips.forEach(function(c){ c.addEventListener('click',function(){
    var m=c.getAttribute('data-m');
    chips.forEach(function(x){ x.setAttribute('aria-pressed',x===c); });
    document.querySelectorAll('.ck-grid .ck').forEach(function(card){
      card.hidden=!(m==='all'||card.getAttribute('data-m')===m);
    });
    var n=document.querySelectorAll('.ck-grid .ck:not([hidden])').length, out=$('ck-count');
    if(out) out.textContent=(n<10?'0':'')+n;
  }); });

  /* copy buttons */
  function copyText(s,el,done){
    function sel(){ var r=document.createRange(); r.selectNodeContents(el); var g=getSelection(); g.removeAllRanges(); g.addRange(r); done(document.documentElement.lang==='uk'?'Виділено, натисніть Ctrl+C':'Selected, press Ctrl+C'); }
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(function(){ done(document.documentElement.lang==='uk'?'Скопійовано':'Copied'); },sel); else sel();
  }
  document.querySelectorAll('.copy').forEach(function(b){ b.addEventListener('click',function(){
    var el=$(b.getAttribute('data-copy'));
    copyText(el.textContent,el,function(m){ b.textContent=m; setTimeout(function(){ b.textContent=b.getAttribute('data-label')||'Copy'; },2200); });
  }); });

  document.addEventListener('keydown',function(e){ if(e.key==='Escape') setMenu(false); });

  /* scroll loop */
  var ticking=false;
  addEventListener('scroll',function(){
    if(ticking) return; ticking=true;
    requestAnimationFrame(function(){ ticking=false; scrub(); moveProc(); });
  },{passive:true});
  addEventListener('resize',function(){ sizeProc(); scrub(); });
  addEventListener('load',sizeProc);
  sizeProc(); scrub();
})();

/* vector bottle: swap to SVG when idle, hover loupe for detail */
(function(){
  var fig=document.querySelector('.prod-img[data-svg]'); if(!fig) return;
  var svg=fig.getAttribute('data-svg'), img=fig.querySelector('img'), lens=fig.querySelector('.loupe');
  var ready=false, Z=2.4;
  function load(){
    var pre=new Image(); pre.decoding='async';
    pre.onload=function(){
      var src=fig.querySelector('source'); if(src) src.remove();
      img.src=svg; ready=true;
      lens.style.backgroundImage='url("'+svg+'")';
    };
    pre.src=svg;
  }
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){ if(es[0].isIntersecting){ io.disconnect(); if(window.requestIdleCallback) requestIdleCallback(load,{timeout:1500}); else setTimeout(load,200);} },{rootMargin:'600px'});
    io.observe(fig);
  } else load();
  if(!window.matchMedia || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  function box(){ // drawn box of the contained image inside <img>
    var r=img.getBoundingClientRect(), ar=817/1300, w=r.width, h=r.height;
    if(w/h>ar){ w=h*ar; } else { h=w/ar; }
    return {x:r.left+(r.width-w)/2, y:r.top+(r.height-h)/2, w:w, h:h, fr:fig.getBoundingClientRect()};
  }
  function move(e){
    if(!ready) return;
    var b=box(), px=e.clientX-b.x, py=e.clientY-b.y;
    if(px<0||py<0||px>b.w||py>b.h){ fig.classList.remove('zoom'); return; }
    var s=Math.round(Math.max(260,Math.min(440,b.w*1.05)));
    fig.style.setProperty('--ls',s+'px');
    lens.style.left=(e.clientX-b.fr.left)+'px'; lens.style.top=(e.clientY-b.fr.top)+'px';
    lens.style.backgroundSize=(b.w*Z)+'px '+(b.h*Z)+'px';
    lens.style.backgroundPosition=(s/2-px*Z)+'px '+(s/2-py*Z)+'px';
    fig.classList.add('zoom');
  }
  fig.addEventListener('pointermove',function(e){ if(e.pointerType==='mouse'||e.pointerType==='pen') move(e); });
  fig.addEventListener('pointerleave',function(){ fig.classList.remove('zoom'); });
})();
