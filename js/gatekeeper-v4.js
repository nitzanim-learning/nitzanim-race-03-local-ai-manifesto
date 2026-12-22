(function(){
  'use strict';
  var NEXT_CODE='NIZ-3R6', STAFF_PIN='2912';
  var prefix='nitzanim_v1_station03_', memory=Object.create(null);
  function get(key){try{return localStorage.getItem(prefix+key)||memory[key]||'';}catch(e){return memory[key]||'';}}
  function set(key,value){memory[key]=value;try{if(value==='')localStorage.removeItem(prefix+key);else localStorage.setItem(prefix+key,value);}catch(e){/* current page still usable */}}
  function by(id){return document.getElementById(id);}
  var ui=window.StationV4, logo=by('staff-trigger'), overlay=by('staff'), box=by('staff-pin'), error=by('staff-error'), close=by('staff-close'), form=by('staff-form'), behind=document.querySelectorAll('body > header, body > main, body > footer'), timer=0, x=0, y=0, backdropDown=false;
  function cancel(){clearTimeout(timer);timer=0;}
  function open(){cancel();backdropDown=false;box.value='';error.hidden=true;overlay.hidden=false;behind.forEach(function(element){element.setAttribute('inert','');});box.removeAttribute('aria-invalid');box.focus();}
  function dismiss(){overlay.hidden=true;behind.forEach(function(element){element.removeAttribute('inert');});logo.focus();}
  function show(focus){by('pass').hidden=false;by('pass-code').textContent=NEXT_CODE;by('finish').hidden=true;if(focus){by('pass-title').focus();by('pass').scrollIntoView({block:'center',behavior:'instant'});}}
  function complete(){set('pass','1');document.dispatchEvent(new Event('station03:pass'));ui.reveal(by('pass'),function(){show(true);});}
  function markComplete(){var first=get('complete')!=='true';set('complete','true');ui.progress();if(first){ui.beep('finish');ui.celebrate();}}
  function start(ev){if(ev.type==='pointerdown' && ev.button!==0 || ev.type==='keydown' && (ev.repeat||![' ','Enter'].includes(ev.key)))return;cancel();x=ev.clientX;y=ev.clientY;timer=setTimeout(open,1500);}
  logo.addEventListener('pointerdown',start);logo.addEventListener('keydown',start);logo.addEventListener('contextmenu',function(e){e.preventDefault();});logo.addEventListener('pointermove',function(e){if(Math.abs(x-e.clientX)>10||Math.abs(y-e.clientY)>10)cancel();});['pointerleave','pointercancel','pointerup','keyup','blur'].forEach(function(e){logo.addEventListener(e,cancel);});
  if(!window.PointerEvent){logo.addEventListener('touchstart',start,{passive:true});['touchend','touchcancel','touchmove'].forEach(function(e){logo.addEventListener(e,cancel,{passive:true});});logo.addEventListener('mousedown',start);logo.addEventListener('mouseup',cancel);}
  close.addEventListener('click',dismiss);
  function armBackdrop(e){backdropDown=e.target===overlay;}
  if(window.PointerEvent)overlay.addEventListener('pointerdown',armBackdrop);else {overlay.addEventListener('mousedown',armBackdrop);overlay.addEventListener('touchstart',armBackdrop,{passive:true});}
  overlay.addEventListener('click',function(e){if(backdropDown&&e.target===overlay)dismiss();backdropDown=false;});overlay.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();dismiss();}if(e.key==='Tab'&&e.shiftKey&&document.activeElement===box){e.preventDefault();close.focus();}else if(e.key==='Tab'&&!e.shiftKey&&document.activeElement===close){e.preventDefault();box.focus();}});
  form.addEventListener('submit',function(e){e.preventDefault();var value=box.value.trim().replace(/[٠-٩]/g,function(s){return s.charCodeAt(0)-1632;});if(value!==STAFF_PIN){error.textContent='הקוד לא תואם. בדקו את כרטיס המדריכה ונסו שוב.';error.hidden=false;box.setAttribute('aria-invalid','true');box.focus();return;}dismiss();complete();ui.announce('קוד המעבר נפתח.');});
  if(get('pass')==='1')show(false);
  window.ManifestoGate={get:get,set:set,complete:complete,markComplete:markComplete};
})();
