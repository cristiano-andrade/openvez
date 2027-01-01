'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const load=(k,f)=>{try{return localStorage.getItem('ov-'+k)??f}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem('ov-'+k,v)}catch{}};
let lang=load('lang','pt')==='en'?'en':'pt',t=data[lang],level=Number(load('level',0))||0,contrast=load('contrast','0')==='1',quiet=load('quiet','0')==='1';
const icon=n=>'<i aria-hidden="true">'+svg(n)+'</i>';
const art=n=>'<span class="art"><img src="assets/products/'+id(n)+'.webp" alt=""></span>';
const badge=n=>'<span class="state">'+icon(n?'clock':'play')+(n?t.plan:t.proto)+'</span>';
const title=n=>'OpenVez <span>'+products[n][0]+'</span>';
const textFor=n=>products[n][lang==='pt'?1:2];
const id=n=>products[n][0].toLowerCase();
function translate(){
 t=data[lang];document.documentElement.lang=lang==='pt'?'pt-BR':'en';document.title='OpenVez — '+t.motto;
 $('meta[name=description]').content=t.mission;
 $('#infographic-thumb').src='assets/'+posterFile(lang)+'-thumb.webp';
 $$('[data-i]').forEach(el=>el.textContent=t[el.dataset.i]);
 $('#lang-code').textContent=lang==='pt'?'PT-BR':'EN';
 $$('[data-locale]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.locale===lang)));
 for(const [sel,key] of [['#lang-toggle','language'],['#access','access'],['#mobile-toggle','menu'],['#close-modal','close'],['#links','menu']])$(sel).setAttribute('aria-label',t[key]);
 $('#product-menu').innerHTML=products.map(([name],n)=>'<button class="'+id(n)+'" aria-haspopup="dialog" data-product="'+n+'"><span class="mini">'+icon(id(n))+'</span>OpenVez '+name+'</button>').join('')+'<a href="#products" class="all">'+t.all+'</a>';
 $('#catalog').innerHTML=products.map((p,n)=>'<button class="product '+id(n)+'" data-product="'+n+'" aria-haspopup="dialog"><span class="prod-head"><span class="prod-name">'+title(n)+'</span><i class="plus" aria-hidden="true">'+svg('plus')+'</i></span>'+art(n)+'<span class="prod-copy">'+textFor(n)[0]+'</span>'+badge(n)+'</button>').join('');
 $('#principles').innerHTML=t.principles.map(([ic,h,p])=>'<div>'+icon(ic)+'<div><h4>'+h+'</h4><p>'+p+'</p></div></div>').join('');
 $('#questions').innerHTML=t.qa.map(([h,p])=>'<details><summary>'+h+icon('plus')+'</summary><p>'+p+'</p></details>').join('');
}
const modal=$('#modal'), body=$('#modal-body'),mobile=$('#mobile-toggle');
const buttons=['#lang-toggle','#products-toggle','#mobile-toggle'].map($);
function setOpen(b,v){
  b.setAttribute('aria-expanded',v);
  if(b===mobile){$('#links').classList.toggle('open',v);b.innerHTML=icon(v?'x':'menu')}
  else document.getElementById(b.getAttribute('aria-controls')).hidden=!v;
}
function closeMenus(){buttons.forEach(b=>setOpen(b,false))}
let utter;
function stopVoice(){if(utter){utter=null;window.speechSynthesis?.cancel()}}
function show(name,content){
  stopVoice();closeMenus();modal.className=name;body.innerHTML=content;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;const h=$('#modal-title');h.tabIndex=-1;h.focus({preventScroll:true});
}
function detail(n){
  const [,description,example]=textFor(n);
  const board=$('#open-talk');
  let actions='<button class="btn secondary" id="back">'+t.back+'</button>';
  if(n===0){
    const demoStyle=board.hidden?'primary':'secondary';
    actions='<button class="btn '+demoStyle+'" data-demo>'+icon('play')+t.try+'</button>';
    if(!board.hidden){
      const link=board.cloneNode(true);
      link.removeAttribute('id');
      actions=link.outerHTML+actions;
    }
  }
  show('detail '+id(n),'<div class="picture">'+art(n)+'</div>'+badge(n)+
    '<h2 class="prod-name" id="modal-title">'+title(n)+'</h2><p>'+description+'</p>'+
    '<div class="example"><strong>'+t.example+'</strong><p>'+example+'</p></div>'+actions);
}
function demo(n=-1,confirmed=false){
  if(n===-1 && window.speechSynthesis)window.speechSynthesis.getVoices();
  const tag='<strong class="kicker">OpenVez Talk · '+t.name+'</strong>';
  if(n===-1){show('demo',tag+'<h2 id="modal-title">'+t.ask+'</h2><p>'+t.hint+'</p><div class="board">'+choices.map((v,i)=>'<button class="demo-card" data-choice="'+i+'">'+v.icon+'<span>'+v[lang][0]+'</span></button>').join('')+'</div>');return}
  const message=choices[n][lang][1];
  show('demo',tag+'<h2 id="modal-title">'+(confirmed?t.done:t.confirm)+'</h2><div class="selected">'+choices[n].icon+'<strong>'+message+'</strong></div><div class="actions">'+(confirmed?'<button class="btn primary" id="speak">'+icon('volume')+t.speak+'</button><button class="btn secondary" data-demo>'+icon('reset')+t.again+'</button>':'<button class="btn primary" data-confirm="'+n+'">'+icon('check')+t.yes+'</button><button class="btn secondary" data-demo>'+icon('reset')+t.no+'</button>')+'</div><p role="status" id="audio-state"></p>');
  if(confirmed){
    const expand=document.createElement('button');
    expand.className='big-message';
    expand.textContent=lang==='pt'?'Mostrar em letras grandes':'Show in large type';
    body.append(expand);
    expand.onclick=()=>{
      show('bigview',choices[n].icon+'<h2 id="modal-title">'+message+'</h2><button class="btn secondary" id="back-message">'+(lang==='pt'?'Voltar à mensagem':'Back to message')+'</button>');
      $('#back-message').onclick=()=>demo(n,true);
    };
  }
  if(confirmed)$('#speak').onclick=()=>{
     const b=$('#speak'),status=$('#audio-state');
     const restore=()=>{b.innerHTML=icon('volume')+t.speak};
     const failed=()=>{status.textContent=t.unavailable;restore();utter=null};
     if(utter){stopVoice();restore();return}
     if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return failed();
     status.textContent='';
     try{const a=utter=new SpeechSynthesisUtterance(message);
       a.lang=lang==='pt'?'pt-BR':'en-US';a.rate=.89;
       const voices=window.speechSynthesis.getVoices();
       const voice=voices.find(v=>v.localService&&v.lang===a.lang)||voices.find(v=>v.lang===a.lang)||voices.find(v=>v.lang.startsWith(lang));
       if(voice)a.voice=voice;
       a.onend=()=>{if(a===utter){utter=null;restore()}};
       a.onerror=()=>{if(a===utter)failed()};
       b.innerHTML=icon('volume')+t.stop;window.speechSynthesis.speak(a);
       setTimeout(()=>{if(a===utter){stopVoice();failed()}},14000)
     }catch{failed()}
  }
}
function settings(){
 const root=document.documentElement;
 root.style.setProperty('--ratio',1+level/8);
 root.classList.toggle('large',level>0);
 root.classList.toggle('contrast',contrast);root.classList.toggle('quiet',quiet);
 if($('#percentage')){
   $('#percentage').textContent=Math.round(100+level*12.5)+'%';$('#smaller').disabled=level<=0;$('#bigger').disabled=level>=3;
   $('#contrast').checked=contrast;$('#quiet').checked=quiet;
 }
}
function access(){
 show('preferences','<h2 id="modal-title">'+t.access+'</h2><div class="setting"><strong>'+t.size+'</strong><div class="scale"><button id="smaller" aria-label="'+t.small+'">'+icon('minus')+'</button><output id="percentage"></output><button id="bigger" aria-label="'+t.big+'">'+icon('plus')+'</button></div></div><label class="setting"><strong>'+t.contrast+'</strong><input role="switch" type="checkbox" id="contrast"></label><label class="setting"><strong>'+t.less+'</strong><input role="switch" type="checkbox" id="quiet"></label><button id="reset" class="btn secondary">'+icon('reset')+t.reset+'</button>');
 settings();
 function update(){save('level',level);save('contrast',+contrast);save('quiet',+quiet);settings()}
 $('#smaller').onclick=()=>{level=Math.max(0,level-1);update()};
 $('#bigger').onclick=()=>{level=Math.min(3,level+1);update()};
 $('#contrast').onchange=e=>{contrast=e.target.checked;update()};
 $('#quiet').onchange=e=>{quiet=e.target.checked;update()};
 $('#reset').onclick=()=>{level=0;contrast=quiet=false;update()};
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');
 if(!b){if(!e.target.closest('.dropdown'))closeMenus();return}
 if(buttons.includes(b)){
   const next=b.getAttribute('aria-expanded')!=='true';
   buttons.filter(x=>x!==b&&!(x===mobile&&b.id==='products-toggle')).forEach(x=>setOpen(x,false));setOpen(b,next);return
 }
 if(b.closest('#product-menu')&&b.dataset.product!==undefined)($('#links').classList.contains('open')?mobile:$('#products-toggle')).focus();
 closeMenus();
 if(b.dataset.locale){lang=b.dataset.locale;save('lang',lang);translate();$('#lang-toggle').focus();active();return}
 if(b.dataset.product!==undefined)detail(+b.dataset.product);
 if(b.hasAttribute('data-demo'))demo();
 if(b.hasAttribute('data-choice'))demo(+b.dataset.choice);
 if(b.hasAttribute('data-confirm'))demo(+b.dataset.confirm,true);
 if(b.id==='access'||b.matches('.footer-access'))access();
 if(b.id==='poster'||b.id==='preview-poster')showPoster(lang);
 if(b.id==='privacy')show('privacy','<h2 id="modal-title">'+t.privacy+'</h2><p>'+t.private+'</p>');
 if(b.id==='back'){modal.close();$('#products').scrollIntoView()}
 if(b.id==='close-modal')modal.close()
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.open){const b=buttons.find(btn=>btn.getAttribute('aria-expanded')==='true');if(b){setOpen(b,false);b.focus()}}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))closeMenus()});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
modal.onclose=()=>{stopVoice();body.innerHTML=''};
function active(){
 $('#header').classList.toggle('scrolled',scrollY>6);
 const a=['#home','#products','#about','#faq'];
 let idx=0;a.forEach((s,i)=>{if($(s).getBoundingClientRect().top<=innerHeight*.3)idx=i});
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)idx=3;
 $$('#links>a,#products-toggle').forEach((b,i)=>{b.classList.toggle('current',idx===i);if(idx===i)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')});
}
$$('[data-icon]').forEach(i=>{i.setAttribute('aria-hidden','true');i.innerHTML=svg(i.dataset.icon)});
settings();translate();active();window.addEventListener('scroll',active,{passive:true});window.addEventListener('resize',active);
