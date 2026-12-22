(function(){
  'use strict';
  var by=function(id){return document.getElementById(id);};
  var gate=window.ManifestoGate, engine=window.ManifestoEngine, ui=window.StationV4;
  var tones={inspiring:{label:'מעורר השראה',closer:'שינוי גדול מתחיל בצעד קטן שנעשה יחד.',poster:'צעד קטן שלכן יכול לפתוח דלת'},bold:{label:'נועז',closer:'אנחנו לא מחכות שיתנו לנו מקום. אנחנו פותחות אותו עכשיו!',poster:'לא מחכות להזמנה, פותחות את הדלת'}};
  var values={leadership:{label:'מנהיגות',action:'לתת במה גם לקולות שפחות נשמעים'},creativity:{label:'יצירתיות',action:'לנסות פתרון שאף אחת עוד לא הציעה'},curiosity:{label:'סקרנות',action:'לשאול שאלות בלי לפחד לטעות'}};
  var audiences={nitzanim:{label:'נערות ניצנים',opening:'נערות ניצנים, יש לנו מקום בכל שולחן שבו בונים את העתיד.'},classmates:{label:'חברות לכיתה',opening:'חברות לכיתה, בואו ניצור מרחב שבו לכל אחת יש מקום להציע ולהוביל.'},staff:{label:'צוות בית הספר',opening:'צוות בית הספר, אנחנו מבקשות שתפתחו יותר הזדמנויות לנערות להשתתף ולהוביל.'}};
  var topicActions={
    representation:'השבוע נציע שבערב המגמה הבא תלמידות יציגו פרויקטים ויספרו איך התחילו.',
    'dismissed-idea':'השבוע נציע כלל לישיבת הצוות: מסיימות לשמוע כל רעיון ונותנות קרדיט למי שהציעה אותו.',
    letter:'השבוע נזמין נערה מכיתה ח׳ להתנסות איתנו בכתיבת שורת קוד ראשונה.',
    'quiet-leadership':'השבוע נציע סבב קצר שבו שומעות את כולן לפני שמחליטות על פתרון.'
  };
  var topicDefault={nitzanim:'השבוע נבחר רעיון של אחת מאיתנו וננסה אותו יחד.',classmates:'השבוע נתחיל עבודה קבוצתית בסבב שבו כל אחת מציעה רעיון.',staff:'השבוע נציע לכן להקדיש זמן להצגת פרויקטים של תלמידות.'};
  var oldTopics=['representation','quiet-leadership','letter','dismissed-idea'];
  var topic='', topicLabels=Object.create(null), stateKey='builder_v3', finalKey='manifesto';
  var model=by('try-ai'), modelText=model.textContent, draft=by('draft'), valueBoxes=Array.from(document.querySelectorAll('[name="value"]'));
  var job=null, edition=null, modelCache=gate.get('model_ready');
  function known(map,key){return Object.prototype.hasOwnProperty.call(map,key);}
  function join(items){return items.length<2?items.join(''):items.slice(0,-1).join(', ')+' ו'+items[items.length-1];}
  function settings(){return {tone:by('tone').value,audience:by('audience').value,values:valueBoxes.filter(function(box){return box.checked;}).map(function(box){return box.value;}),topic:topic,draft:draft.value.trim()};}
  function safeDraft(s){return typeof s==='string'&&s.length<=240&&!engine.issue(s)?s:'';}
  function preview(){
    var s=settings(), chosen=s.values.map(function(key){return values[key].label;});
    var text='כתבו מניפסט העצמה קצר של ניצנים עבור '+audiences[s.audience].label+', בטון '+tones[s.tone].label+'.';
    text+=chosen.length?' שלבו '+join(chosen)+'.':' בחרו ערך אחד לפחות לשילוב במניפסט.';
    if(topicLabels[topic])text+=' התייחסו לדילמה: '+topicLabels[topic].title;
    text+=' הציעו פעולה שאפשר להתחיל השבוע.';
    if(s.draft)text+='\nרעיון משלכן: '+s.draft;
    by('prompt-preview').textContent=text;
    by('count').textContent=draft.value.length+' / 240';
  }
  function setMode(mode,detail){by('mode').textContent=mode;by('ai-detail').textContent=detail;by('mode').dataset.busy=String(mode==='מודל מקומי בטעינה'||mode==='המודל המקומי מעבד');}
  function canEnhance(){return typeof Worker!=='undefined'&&typeof AbortController!=='undefined'&&typeof WebAssembly!=='undefined';}
  function fastMode(detail){setMode('עיבוד מקומי מהיר',detail||(canEnhance()?'המניפסט נוצר מיד במכשיר. אפשר להשוות גם למה שהמודל המקומי יבחר.':'הדפדפן לא תומך במודל המקומי. מנוע העברית המהיר נשאר זמין.'));}
  function stop(){if(job){var previous=job;job=null;previous.abort();}model.textContent=modelText;}
  function resetConfirmation(){['confirm','confirm-again'].forEach(function(id){by(id).checked=false;});['finish-button','save-button'].forEach(function(id){by(id).disabled=true;});}
  function syncFinal(){
    var saved=gate.get(finalKey), locked=gate.get('pass')==='1';
    by('save-again').hidden=!locked||!edition||edition.text===saved;
    by('save-status').textContent=edition&&saved===edition.text?'המניפסט הזה נשמר לתעודה במכשיר הזה.':edition&&locked&&saved?'לתעודה שמור המניפסט הקודם עד שתאשרו את הגרסה הזו.':'';
  }
  function store(){var s=settings();s.draft=safeDraft(s.draft);gate.set(stateKey,JSON.stringify({settings:s,edition:edition}));}
  function changed(){
    stop();edition=null;by('results').hidden=true;model.hidden=true;by('model-note').hidden=true;
    by('values-error').hidden=true;by('draft-error').hidden=true;draft.removeAttribute('aria-invalid');
    resetConfirmation();setMode('עיבוד מקומי מהיר','מנוע העברית המהיר עובד גם בלי קליטה.');preview();store();
  }
  function chooseTopic(id){
    topic=id;
    by('topics').querySelectorAll('button').forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.topic===id));});
    var selected=topicLabels[id];
    by('scenario').hidden=!selected;
    by('scenario').textContent=selected?selected.scenario:'';
    by('prompt').textContent=selected?selected.challenge:'בחרו דילמה, או חשבו על מקרה שבו רציתן שקול של נערה יישמע.';
    preview();
  }
  function loadPrompts(){
    by('topic-skeleton').hidden=false;
    var controller=typeof AbortController==='undefined'?null:new AbortController();
    var timeout=controller&&setTimeout(function(){controller.abort();},4500);
    fetch('./data/manifesto-prompts.json',controller?{signal:controller.signal}:{}).then(function(r){return r.ok?r.json():null;}).then(function(content){
      if(!content||!Array.isArray(content.prompts))throw new Error('Prompts unavailable');
      content.prompts.forEach(function(p){
        if(!p||!known(topicActions,p.id)||typeof p.title!=='string'||typeof p.scenario!=='string'||typeof p.challenge!=='string')return;
        topicLabels[p.id]=p;
        var b=document.createElement('button');b.className='topic';b.type='button';b.dataset.topic=p.id;b.textContent=p.title;
        b.addEventListener('click',function(){chooseTopic(topic===p.id?'':p.id);changed();});by('topics').appendChild(b);
      });
      if(typeof content.reflection==='string')by('reflection').textContent=content.reflection;
      by('topics').hidden=false;chooseTopic(topic);
    }).catch(function(){var status=by('topic-status');status.textContent='הדילמות לא נטענו. אפשר להמשיך עם הבחירות שלכן.';status.hidden=false;}).finally(function(){clearTimeout(timeout);by('topic-skeleton').hidden=true;});
  }
  function linesFor(s){
    var action=join(s.values.map(function(key){return values[key].action;}));
    return [audiences[s.audience].opening,(s.tone==='bold'?'אנחנו דורשות ':'אנחנו בוחרות ')+action+'.',topicActions[s.topic]||topicDefault[s.audience],tones[s.tone].closer];
  }
  function withIdea(text,idea){return text+(idea?'\n\nהרעיון שלנו: '+idea:'');}
  function paint(focus){
    var s=settings();
    by('result-tags').textContent=tones[s.tone].label+' / '+s.values.map(function(key){return values[key].label;}).join(' · ');
    by('statement').textContent=edition.text;by('poster-text').textContent=edition.poster;by('export-status').textContent='';
    by('results').hidden=false;model.hidden=!canEnhance();by('model-note').hidden=model.hidden;syncFinal();
    if(focus)by('results-title').focus();
  }
  function finish(alreadyOpen){
    var check=by(alreadyOpen?'confirm-again':'confirm');
    if(!edition||!check.checked)return;
    stop();gate.set(finalKey,edition.text);
    var persisted=false;
    try {persisted=localStorage.getItem('nitzanim_v1_station03_manifesto')===edition.text;}catch(error){/* Browser may block storage. */}
    if(!alreadyOpen)gate.complete();
    gate.markComplete();
    resetConfirmation();syncFinal();
    if(persisted)ui.announce('המניפסט נשמר לתעודה.');
    if(!persisted)by('save-status').textContent='המניפסט נשאר רק בעמוד הזה. הדפדפן לא אפשר לשמור אותו לתעודה.';
  }
  by('tone').addEventListener('change',changed);by('audience').addEventListener('change',changed);
  valueBoxes.forEach(function(input){input.addEventListener('change',changed);});
  draft.addEventListener('input',changed);
  by('forget').addEventListener('click',function(){draft.value='';gate.set('draft','');gate.set('submitted','');changed();draft.focus();});
  by('confirm').addEventListener('change',function(){by('finish-button').disabled=!this.checked||!edition;});
  by('confirm-again').addEventListener('change',function(){by('save-button').disabled=!this.checked||!edition;});
  by('finish-button').addEventListener('click',function(){finish(false);});
  by('save-button').addEventListener('click',function(){finish(true);});
  document.addEventListener('station03:pass',syncFinal);
  by('draft-form').addEventListener('submit',function(e){
    e.preventDefault();var s=settings();
    if(!s.values.length){by('values-error').hidden=false;valueBoxes[0].focus();return;}
    var error=s.draft&&engine.issue(s.draft);
    if(error){by('draft-error').textContent=error;by('draft-error').hidden=false;draft.setAttribute('aria-invalid','true');draft.focus();return;}
    stop();resetConfirmation();
    edition={text:withIdea(linesFor(s).join(' '),s.draft),poster:tones[s.tone].poster,device:''};
    fastMode();ui.reveal(by('results'),function(){paint(true);});store();ui.beep();
  });
  model.addEventListener('click',function(){
    if(!edition)return;
    if(job){stop();if(edition.device)setMode('AI מקומי','הניסיון הופסק. הגרסה שכבר יצרתן נשארה.');else fastMode('הניסיון הופסק. המניפסט המהיר עדיין זמין.');return;}
    var controller=new AbortController(), s=settings();job=controller;
    model.textContent='בטלו את ניסיון המודל';by('mode').dataset.busy='true';
    setMode('מודל מקומי בטעינה','אפשר להמשיך לקרוא, לשמור את המניפסט או להוריד כרזה בלי לחכות.');
    // Only station-authored template sentences go into the model worker. Typed ideas stay on the page.
    engine.enhance(linesFor(s).map(function(line){return line.replace(/[.!?]+$/, '');}),function(device,phase){
      if(job!==controller)return;
      setMode(phase==='loading'?'מודל מקומי בטעינה':'המודל המקומי מעבד','אפשר להמשיך עם המניפסט שמופיע כרגע בזמן ההמתנה.');
    },controller.signal,modelCache).then(function(answer){
      if(job!==controller)return;
      job=null;model.textContent=modelText;
      if(!answer){if(edition.device)setMode('AI מקומי','המודל לא היה זמין שוב. הגרסה שכבר יצרתן נשארה.');else fastMode(navigator.onLine?'המודל המקומי לא זמין כרגע. המניפסט המהיר נשאר, ואפשר להמשיך כרגיל.':'המודל לא נמצא במטמון. מנוע העברית המהיר עובד גם בלי קליטה.');return;}
      modelCache=answer.device;gate.set('model_ready',modelCache);
      var text=answer.edition.statement.replace(/!\.(?=\s|$)/g,'!');
      edition={text:withIdea(text,s.draft),poster:answer.edition.poster,device:answer.device};
      resetConfirmation();paint(false);store();setMode('AI מקומי','המודל בחר משפט מוביל וכרזה במכשיר. בדקו אם הם עדיין מבטאים את הכוונה שלכן.');
    }).catch(function(){
      if(job!==controller)return;
      job=null;model.textContent=modelText;
      if(edition.device)setMode('AI מקומי','הניסיון לא הסתיים. הגרסה שכבר יצרתן נשארה.');else fastMode('המודל לא היה זמין. המניפסט המהיר נשאר.');
    });
  });
  function paragraph(ctx,text,right,centerY,width){var list=text.split(/\s+/), lines, size=96;
    function measure(s){return ctx.measureText(s).width;}
    do {ctx.font='900 '+size+'px "Frank Ruhl Libre", Georgia, Arial, serif';lines=[];var line='';list.forEach(function(w){if(line&&measure(line+' '+w)>width){lines.push(line);line=w;}else line=line?line+' '+w:w;});if(line)lines.push(line);if(lines.length<=4&&lines.every(function(l){return measure(l)<=width;}))break;size-=6;}while(size>=30);
    var spacing=size*1.13;lines.forEach(function(l,i){ctx.fillText(l,right,centerY+spacing*(i-(lines.length-1)/2),width);});
  }
  by('export').addEventListener('click',function(){if(!edition)return;var status=by('export-status');try{var canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;var c=canvas.getContext('2d');if(!c)throw new Error('canvas');c.fillStyle='#f4f1ff';c.fillRect(0,0,1080,1080);c.fillStyle='#4634a8';c.fillRect(38,38,1004,1004);c.fillStyle='rgba(244,241,255,.19)';for(var ix=68;ix<1014;ix+=12)for(var iy=68;iy<1014;iy+=12)c.fillRect(ix,iy,2,2);c.strokeStyle='#f4f1ff';c.lineWidth=3;c.strokeRect(61,61,958,958);c.fillStyle='#f4f1ff';c.textAlign='right';c.textBaseline='middle';if('direction' in c)c.direction='rtl';c.font='800 38px Assistant, Arial, sans-serif';c.fillText('מכבש המניפסטים של ניצנים',954,136,828);c.font='700 32px Assistant, Arial, sans-serif';c.fillText('יום הנערה  /  כרזת רחוב',954,947,828);c.fillRect(125,183,830,3);c.fillRect(125,895,830,3);paragraph(c,edition.poster,944,554,804);
      var a=document.createElement('a');a.download='nitzanim-manifesto.png';a.href=canvas.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();status.textContent='הכרזה הוכנה להורדה.';ui.beep();}catch(e){status.textContent='לא הצלחנו לייצא תמונה במכשיר הזה. אפשר לצלם מסך של הכרזה.';}
  });
  function restore(){
    var stored;
    try {stored=JSON.parse(gate.get(stateKey)||'null');}catch(error){stored=null;}
    var s=stored&&stored.settings;
    if(!s){
      var old=gate.get('topic');if(/^[0-3]$/.test(old))old=oldTopics[Number(old)];
      topic=known(topicActions,old)?old:'';draft.value=safeDraft(gate.get('draft').slice(0,240));return;
    }
    if(known(tones,s.tone))by('tone').value=s.tone;
    if(known(audiences,s.audience))by('audience').value=s.audience;
    valueBoxes.forEach(function(box){box.checked=Array.isArray(s.values)&&s.values.includes(box.value);});
    topic=known(topicActions,s.topic)?s.topic:'';draft.value=safeDraft(s.draft);
    var prior=stored.edition;
    if(settings().values.length&&prior&&typeof prior.text==='string'&&prior.text.length<=800&&typeof prior.poster==='string'&&prior.poster.length<=100&&['','webgpu','wasm'].includes(prior.device)&&!engine.issue(prior.text)){
      edition=prior;paint(false);
      if(edition.device)setMode('AI מקומי','הגרסה שבחר המודל המקומי נשמרה במכשיר.');else fastMode();
    }
  }
  restore();preview();loadPrompts();
  var offline=by('offline-status');
  function paperFallback(){offline.textContent='רענון בלי קליטה אינו זמין כרגע. אם האתר לא נפתח, כתבו את הכרזה על נייר ופנו למדריכה.';}
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').then(function(registration){
      function ready(){if(registration.active&&registration.active.state==='activated'&&navigator.serviceWorker.controller)offline.textContent='התחנה מוכנה לרענון בלי קליטה, כל עוד הדפדפן שומר את מטמון האתר.';}
      if(registration.installing)registration.installing.addEventListener('statechange',function(event){if(event.target.state==='redundant'&&!registration.active)paperFallback();else ready();});
      navigator.serviceWorker.addEventListener('controllerchange',ready);
      ready();
    }).catch(paperFallback);
  }else paperFallback();
})();
