(function(){
  'use strict';
  var by=function(id){return document.getElementById(id);};var gate=window.ManifestoGate, engine=window.ManifestoEngine;
  var draft=by('draft'), result=by('results'), model=by('try-ai'), control=null, edition=null, submitted='', generated='', locked=gate.get('pass')==='1';
  var hints=[
    'איך אפשר לפתוח דלת למגמה שיש בה מעט בנות? כתבו שינוי אחד שהכיתה יכולה להתחיל.',
    'מתי הקשבה משפרת החלטה יותר מקול רם? תארו איך תיראה מנהיגות שקטה אצלכן.',
    'מה הייתן כותבות לנערה שמתלבטת אם ללמוד מדעי המחשב? תנו לה משפט עידוד וצעד אחד שאפשר לעשות מחר.',
    'מה תעשו אם בדיון רק אותן תלמידות מדברות? הציעו כלל שייתן גם לקולות אחרים מקום.'
  ];
  function select(which){Array.prototype.forEach.call(document.querySelectorAll('.topic'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-topic')===which));});by('prompt').textContent=hints[Number(which)];gate.set('topic',which);}
  Array.prototype.forEach.call(document.querySelectorAll('.topic'),function(b){b.addEventListener('click',function(){select(b.getAttribute('data-topic'));});});
  function counters(){by('count').textContent=draft.value.length+' / 480';}
  function resetConfirmation(){by('confirm').checked=false;by('finish-button').disabled=true;}
  function canEnhance(){return typeof Worker!=='undefined'&&typeof AbortController!=='undefined'&&typeof WebAssembly!=='undefined';}
  function setFast(detail){by('mode').textContent='עיבוד מקומי מהיר';by('ai-detail').textContent=detail||'העיבוד המהיר זמין גם בלי קליטה. אפשר לנסות שכתוב נוסף במודל מקומי.';}
  function stop(){if(control){control.abort();control=null;}model.textContent='נסו גם AI מקומי';model.disabled=false;}
  function paint(value,focus){edition=value;by('before-text').textContent=submitted;by('statement').textContent=value.statement;by('community').textContent=value.community;by('poster-text').textContent=value.poster;var container=by('keywords');container.textContent='';value.keywords.forEach(function(w){var el=document.createElement('span');el.textContent=w;container.appendChild(el);});result.hidden=false;by('export-status').textContent='';model.hidden=!canEnhance();if(focus)by('results-title').focus();}
  draft.addEventListener('input',function(){stop();counters();by('draft-error').hidden=true;draft.removeAttribute('aria-invalid');gate.set('draft',engine.issue(draft.value)?'':draft.value);gate.set('submitted','');edition=null;submitted='';generated='';result.hidden=true;model.hidden=true;resetConfirmation();setFast();});
  by('draft-form').addEventListener('submit',function(e){e.preventDefault();var t=draft.value.trim(), err=engine.validate(t), error=by('draft-error');if(err){error.textContent=err;error.hidden=false;draft.setAttribute('aria-invalid','true');draft.focus();return;}stop();error.hidden=true;draft.removeAttribute('aria-invalid');submitted=t;generated='';gate.set('submitted',t);resetConfirmation();setFast();paint(engine.fast(t),true);});
  by('forget').addEventListener('click',function(){draft.value='';draft.dispatchEvent(new Event('input'));draft.focus();});
  by('confirm').addEventListener('change',function(){by('finish-button').disabled=!this.checked||!edition;});
  by('finish-button').addEventListener('click',function(){if(edition&&by('confirm').checked){gate.complete();locked=true;}});
  model.addEventListener('click',function(){if(!edition)return;
    if(control){stop();model.textContent='נסו גם AI מקומי';setFast('הניסיון הופסק. הגרסאות המהירות עדיין זמינות.');return;}
    var job=new AbortController(), original=submitted;control=job;if(!locked)resetConfirmation();paint(engine.fast(original),false);model.textContent='בטלו את ניסיון ה-AI';setFast('מכינות את המודל. אפשר להמשיך לקרוא, להוריד כרזה או לעבור הלאה.');
    engine.enhance(original,function(device,phase){if(control!==job)return;by('ai-detail').textContent=(phase==='loading'?'טוענות מודל מקומי':'משכתבות במודל המקומי')+' ('+(device==='wasm'?'WASM':'WebGPU')+'). הגרסאות המהירות זמינות בינתיים.';},job.signal).then(function(response){if(control!==job)return;control=null;model.textContent='נסו גם AI מקומי';if(!response){setFast('המודל לא היה זמין בזמן או שלא החזיר שכתוב מתאים. הגרסאות המהירות נשארו.');return;}generated=response.device;if(!locked)resetConfirmation();paint(response.edition,false);by('mode').textContent='AI מקומי';by('ai-detail').textContent='הגרסאות שוכתבו במכשיר באמצעות '+(generated==='wasm'?'WASM':'WebGPU')+'.';}).catch(function(){if(control===job){control=null;model.textContent='נסו גם AI מקומי';setFast('המודל לא היה זמין. הגרסאות המהירות נשארו.');}});
  });
  function paragraph(ctx,text,right,centerY,width){var list=text.split(/\s+/), lines, size=96;
    function measure(s){return ctx.measureText(s).width;}
    do {ctx.font='900 '+size+'px "Frank Ruhl Libre", Georgia, Arial, serif';lines=[];var line='';list.forEach(function(w){if(line&&measure(line+' '+w)>width){lines.push(line);line=w;}else line=line?line+' '+w:w;});if(line)lines.push(line);if(lines.length<=4&&lines.every(function(l){return measure(l)<=width;}))break;size-=6;}while(size>=30);
    var spacing=size*1.13;lines.forEach(function(l,i){ctx.fillText(l,right,centerY+spacing*(i-(lines.length-1)/2),width);});
  }
  by('export').addEventListener('click',function(){if(!edition)return;var status=by('export-status');try{var canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;var c=canvas.getContext('2d');if(!c)throw new Error('canvas');c.fillStyle='#f7f3ea';c.fillRect(0,0,1080,1080);c.fillStyle='#2138b8';c.fillRect(38,38,1004,1004);c.fillStyle='rgba(247,243,234,.19)';for(var ix=68;ix<1014;ix+=12)for(var iy=68;iy<1014;iy+=12)c.fillRect(ix,iy,2,2);c.strokeStyle='#f7f3ea';c.lineWidth=3;c.strokeRect(61,61,958,958);c.fillStyle='#f7f3ea';c.textAlign='right';c.textBaseline='middle';if('direction' in c)c.direction='rtl';c.font='800 38px Assistant, Arial, sans-serif';c.fillText('מכבש המניפסטים של ניצנים',954,136,828);c.font='700 32px Assistant, Arial, sans-serif';c.fillText('יום הנערה  /  כרזת רחוב',954,947,828);c.fillRect(125,183,830,3);c.fillRect(125,895,830,3);paragraph(c,edition.poster,944,554,804);
      var a=document.createElement('a');a.download='nitzanim-manifesto.png';a.href=canvas.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();status.textContent='הכרזה הוכנה להורדה.';}catch(e){status.textContent='לא הצלחנו לייצא תמונה במכשיר הזה. אפשר לצלם מסך של הכרזה.';}
  });
  var topic=gate.get('topic');if(/^[0-3]$/.test(topic))select(topic);draft.value=(gate.get('draft')||gate.get('submitted')).slice(0,480);counters();if(gate.get('submitted')&&!engine.validate(gate.get('submitted'))){submitted=gate.get('submitted');paint(engine.fast(submitted),false);}
  if('serviceWorker' in navigator){var service=new URL('./sw.js',document.baseURI);navigator.serviceWorker.register(service.href).catch(function(){/* Offline opening requires a previous successful load in a browser that supports caching. */});}
})();
