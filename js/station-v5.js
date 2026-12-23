(function(){
  'use strict';
  var NEXT_CODE='NIZ-3R6';
  var validation=0;
  var prefix='nitzanim_v1_station03_', memory=Object.create(null);
  function get(key){try{return localStorage.getItem(prefix+key)||memory[key]||'';}catch(e){return memory[key]||'';}}
  function set(key,value){memory[key]=value;try{if(value==='')localStorage.removeItem(prefix+key);else localStorage.setItem(prefix+key,value);}catch(e){/* current page still usable */}}
  function by(id){return document.getElementById(id);}
  var ui=window.StationV4, v5=window.StationV5, logo=by('staff-trigger'), overlay=by('staff'), box=by('staff-pin'), error=by('staff-error'), close=by('staff-close'), form=by('staff-form'), behind=document.querySelectorAll('body > header, body > main, body > footer'), timer=0, x=0, y=0, backdropDown=false;
  var menu=by('staff-menu'), menuClose=by('staff-menu-close');
  function cancel(){clearTimeout(timer);timer=0;}
  function open(){cancel();validation++;backdropDown=false;menu.hidden=true;form.hidden=false;overlay.setAttribute('aria-labelledby','staff-title');box.value='';error.hidden=true;overlay.hidden=false;behind.forEach(function(element){element.setAttribute('inert','');});box.removeAttribute('aria-invalid');box.focus();}
  function dismiss(){overlay.hidden=true;behind.forEach(function(element){element.removeAttribute('inert');});logo.focus();}
  function show(focus){by('pass').hidden=false;by('pass-code').textContent=NEXT_CODE;by('finish').hidden=true;if(focus){by('pass-title').focus();by('pass').scrollIntoView({block:'center',behavior:'instant'});}}
  function complete(){set('pass','1');document.dispatchEvent(new Event('station03:pass'));ui.reveal(by('pass'),function(){show(true);});}
  function markComplete(){var first=!['true','1'].includes(get('complete'));set('complete','true');by('practice-03').hidden=false;ui.progress();if(first){ui.beep('finish');ui.celebrate();v5.complete();}}
  function start(ev){if(ev.type==='pointerdown' && ev.button!==0)return;cancel();x=ev.clientX;y=ev.clientY;timer=setTimeout(open,1500);}
  logo.addEventListener('pointerdown',start);logo.setAttribute('aria-haspopup','dialog');logo.addEventListener('keydown',function(e){if(![' ','Enter'].includes(e.key))return;e.preventDefault();if(!e.repeat)open();});logo.addEventListener('contextmenu',function(e){e.preventDefault();});logo.addEventListener('pointermove',function(e){if(Math.abs(x-e.clientX)>10||Math.abs(y-e.clientY)>10)cancel();});['pointerleave','pointercancel','pointerup','keyup','blur'].forEach(function(e){logo.addEventListener(e,cancel);});
  if(!window.PointerEvent){logo.addEventListener('touchstart',start,{passive:true});['touchend','touchcancel','touchmove'].forEach(function(e){logo.addEventListener(e,cancel,{passive:true});});logo.addEventListener('mousedown',start);logo.addEventListener('mouseup',cancel);}
  close.addEventListener('click',dismiss);
  function armBackdrop(e){backdropDown=e.target===overlay;}
  if(window.PointerEvent)overlay.addEventListener('pointerdown',armBackdrop);else {overlay.addEventListener('mousedown',armBackdrop);overlay.addEventListener('touchstart',armBackdrop,{passive:true});}
  overlay.addEventListener('click',function(e){if(backdropDown&&e.target===overlay)dismiss();backdropDown=false;});overlay.addEventListener('keydown',function(e){
    if(e.key==='Escape'){e.preventDefault();dismiss();return;}
    if(e.key!=='Tab')return;
    var focusable=Array.from((menu.hidden?form:menu).querySelectorAll('button,input')).filter(function(node){return node.getClientRects().length>0;});
    if(!focusable.length)return;
    var index=focusable.indexOf(document.activeElement);
    if(e.shiftKey&&index<=0){e.preventDefault();focusable[focusable.length-1].focus();}
    else if(!e.shiftKey&&index===focusable.length-1){e.preventDefault();focusable[0].focus();}
  });
  menuClose.addEventListener('click',dismiss);
  by('staff-demo').addEventListener('click',function(){dismiss();v5.enterDemo();});
  by('staff-release').addEventListener('click',function(){
    if(document.documentElement.hasAttribute('data-demo'))return;
    dismiss();complete();markComplete();ui.announce('המעבר אושר לקבוצה.');
  });
  form.addEventListener('submit',async function(e){
    e.preventDefault();var value=box.value.trim().replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632;});
    var attempt=++validation,input=box.value,valid=false;
    try {valid=await window.RaceAssist?.verifyLocalPin(value);} catch { /* Fail closed if local verification is unavailable. */ }
    if(overlay.hidden||form.hidden||validation!==attempt||box.value!==input)return;
    if(!valid){error.textContent='הקוד לא תואם. בדקו את כרטיס המדריכה ונסו שוב.';error.hidden=false;box.setAttribute('aria-invalid','true');box.focus();return;}
    form.hidden=true;menu.hidden=false;overlay.setAttribute('aria-labelledby','staff-menu-title');by('staff-menu-title').focus();
  });
  if(get('pass')==='1')show(false);
  by('practice-03').hidden=!['true','1'].includes(get('complete'));
  window.ManifestoGate={get:get,set:set,complete:complete,markComplete:markComplete};
})();

(function(){
  'use strict';
  var by=function(id){return document.getElementById(id);};
  var gate=window.ManifestoGate, engine=window.ManifestoEngine, ui=window.StationV4, v5=window.StationV5;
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
  var job=null, edition=null, lastText='', beforeText='', modelCache=gate.get('model_ready');
  var reverseCases=[
    {tone:'bold',value:'creativity',audience:'classmates',quote:'חברות לכיתה, אנחנו דורשות לנסות פתרון שאף אחת עוד לא הציעה. בעבודה הבאה, כל אחת תביא רעיון אחד מפתיע. אנחנו לא מחכות להזמנה!'},
    {tone:'inspiring',value:'curiosity',audience:'nitzanim',quote:'נערות ניצנים, לפעמים שאלה אחת פותחת דלת. בואו נשאל בלי לפחד לטעות. השבוע נבחר שאלה שמסקרנת אותנו ונחפש לה תשובה יחד.'},
    {tone:'bold',value:'leadership',audience:'staff',quote:'צוות בית הספר, אנחנו דורשות לתת במה גם לקולות שפחות נשמעים. בשבוע הבא תנו לתלמידות להוביל את הצגת הפרויקטים. אנחנו פותחות את הדלת עכשיו!'}
  ];
  var reverseIndex=Math.floor(Math.random()*reverseCases.length), reverseTried=false, assistStage=0;
  var reverseForm=by('reverse-form'), reverseFeedback=by('reverse-feedback');
  function showCase(){by('reverse-sample').textContent=reverseCases[reverseIndex].quote;}
  var advanced=by('advanced'), compareInstruction=by('compare-instruction'), compareJump=by('compare-jump');
  function checkButtons(){
    var confirmed=by('confirm').checked, confirmedAgain=by('confirm-again').checked;
    var mayFinish=edition&&reverseTried&&confirmed, maySave=edition&&confirmedAgain;
    by('finish-button').disabled=!mayFinish;
    by('save-button').disabled=!maySave;
    var required=by('reverse-required');
    if(by('save-required')){
      by('save-required').hidden=!!maySave;
      required.hidden=!!mayFinish;
      required.textContent=!reverseTried&&!confirmed?'כדי לפתוח מעבר: בדקו ניחוש אחד ב״פרומפט הפוך״ וסמנו שקראתן ושוחחתן.':
        !reverseTried?'כדי לפתוח מעבר, בדקו ניחוש אחד ב״פרומפט הפוך״.':'כדי לפתוח מעבר, סמנו שקראתן ושוחחתן.';
    }else required.hidden=reverseTried;
  }
  if(compareJump)compareJump.addEventListener('click',function(e){
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();by('builder-options').open=true;by('tone').focus();
  });
  var guessNote=by('guess-required');
  if(guessNote)reverseForm.addEventListener('change',function(){
    var missing=[['tone','סגנון'],['value','ערך'],['audience','קהל']].filter(function(pair){return !by('reverse-'+pair[0]).value;}).map(function(pair){return pair[1];});
    guessNote.hidden=!missing.length;
    guessNote.textContent=missing.length?'כדי לבדוק, בחרו '+join(missing)+'.':'';
  });
  reverseForm.addEventListener('submit',function(e){
    e.preventDefault();if(!edition)return;
    var q=reverseCases[reverseIndex], answers=[['tone',tones,'טון'],['value',values,'ערך'],['audience',audiences,'קהל']], matches=0;
    var heading=document.createElement('p'), list=document.createElement('ul'), hint=document.createElement('p');
    answers.forEach(function(pair){
      var value=by('reverse-'+pair[0]).value;
      if(value===q[pair[0]])matches++;
      var li=document.createElement('li');li.textContent=pair[2]+': '+pair[1][q[pair[0]]].label+(value===q[pair[0]]?' (כמו שבחרתן)':'');list.appendChild(li);
    });
    heading.textContent=matches===3?'שלב 3 הושלם. פענחתן את כל הבחירות.':'שלב 3 הושלם. זיהיתן '+matches+' מתוך 3 בחירות. כך נכתבה הדוגמה:';
    hint.textContent='חזרו לטקסט: איזו מילה עזרה לכן לנחש? יכול להיות יותר מפרומפט אחד שיוצר ניסוח דומה.';
    reverseFeedback.replaceChildren(heading,list,hint);reverseTried=true;checkButtons();syncAssistButtons();store();
  });
  showCase();
  var editorGame=by('editor-game');
  if(editorGame){
    var editorCases=[
      ['ישיבה של צוות בית הספר. איזה משפט מציע צעד שאפשר להתחיל כבר השבוע?',
        ['אנחנו משנות את העולם!','משפט חזק, אבל עוד לא ברור מי עושה מה ומתי.'],
        ['ביום רביעי נציע לצוות בית הספר ששתי תלמידות יציגו את הפרויקט בערב המגמה.','יש זמן, פעולה ולמי פונות. מה תעשו אם התשובה תהיה ״לא״?'],
        ['צריך שיותר תלמידות ישתתפו.','המטרה ברורה. עכשיו חפשו מי יכולה לעשות מה כדי להתקדם.']],
      ['עבודה בקבוצה בכיתה. איזה משפט נותן מקום לחברה שלא דיברה?',
        ['בסבב הראשון של השיעור הבא, כל אחת מקבלת דקה להציע רעיון לפני שמצביעות.','אפשר לנסות את הכלל בשיעור הבא ולבדוק אם באמת שמעתן את כולן.'],
        ['כולנו צריכות לדבר יותר!','הכוונה ברורה, אבל מה הקבוצה תשנה כדי לאפשר לכל אחת לדבר?'],
        ['בהזדמנות נעשה משהו אחר.','עדיין חסרות פעולה והזדמנות ברורה. נסו למצוא צעד שאפשר לבדוק בשיעור.']],
      ['הזמנה של תלמידות צעירות. איזה משפט מציע מקום להתחיל בלי להבטיח תוצאה?',
        ['כל מי שתבוא תאהב תכנות.','אי אפשר לדעת מראש מה כל אחת תאהב. חפשו הזמנה להתנסות.'],
        ['אנחנו יודעות שתכנות קל לכולן.','זו הבטחה שאי אפשר לבדוק מראש. איזה משפט מספר מה תעשו בפועל?'],
        ['ביום חמישי בהפסקה נזמין תלמידות מכיתה ח׳ לכתוב איתנו שורת קוד אחת.','יש קהל, זמן וצעד קטן. המשפט מזמין להתנסות בלי להבטיח איך זה ירגיש.']]
    ];
    var editorIndex=0, editorOptions=by('editor-options'), editorFeedback=by('editor-feedback');
    var editorNext=by('editor-next');
    var drawEditor=function(){
      var scene=editorCases[editorIndex];
      by('editor-situation').textContent=(editorIndex+1)+' מתוך '+editorCases.length+' · '+scene[0];
      editorOptions.setAttribute('aria-label',by('editor-situation').textContent);
      editorFeedback.textContent='';
      editorOptions.replaceChildren.apply(editorOptions,scene.slice(1).map(function(option){
        var button=document.createElement('button'); button.type='button'; button.className='quiet';
        button.textContent=option[0]; button.setAttribute('aria-pressed','false');
        button.addEventListener('click',function(){
          Array.from(editorOptions.children).forEach(function(choice){choice.setAttribute('aria-pressed', String(choice===button));});
          editorFeedback.textContent=option[1];
        });
        return button;
      }));
      editorNext.textContent=editorIndex===editorCases.length-1?'חזרו למצב הראשון':'עברו למצב הבא';
    };
    editorNext.addEventListener('click',function(){
      editorIndex=(editorIndex+1)%editorCases.length; drawEditor(); editorOptions.firstElementChild.focus();
    });
    editorGame.hidden=false; drawEditor();
    var actionForm=by('action-lab-form');
    if(actionForm){
      var actionPreview=by('action-lab-preview'), actionStatus=by('action-lab-status');
      var actionFields=[['action-do','action-view-step',80],['action-when','action-view-time',40],['action-proof','action-view-signal',80]];
      var peer=by('peer-read'), peerForm=by('peer-read-form'), peerResult=by('peer-read-result'), peerEdit=by('peer-read-edit');
      var peerChecks=Array.from(peerForm.querySelectorAll('[data-peer-check]')), peerField=-1;
      var peerRevision=by('peer-revision'), peerRevisionHeading=by('peer-revision-heading');
      var peerBefore=by('peer-revision-before'), peerAfter=by('peer-revision-after'), revisionDraft=null;
      function clearRevision(){peerBefore.textContent='';peerAfter.textContent='';peerRevision.hidden=true;}
      function resetPeer(){peerForm.reset();peerResult.textContent='';peerEdit.hidden=true;peerField=-1;peer.open=false;peer.hidden=true;clearRevision();}
      peerForm.addEventListener('change',function(){peerResult.textContent='';peerEdit.hidden=true;peerField=-1;});
      peerForm.addEventListener('submit',function(e){
        e.preventDefault();
        peerField=peerChecks.findIndex(function(box){return !box.checked;});
        var next=['נסו להשלים: ״בשבוע הזה אנחנו נעשה…״. בחרו פעולה שאפשר לראות או לשמוע.','נסו להשלים: ״נתחיל ביום… ב…״. בחרו זמן או רגע שכולן מכירות.','נסו להשלים: ״נדע שזה הצליח כשנראה…״. בחרו סימן שאפשר לראות או לספור.'];
        peerResult.textContent=peerField<0?'עכשיו החליפו תפקידים: הקוראת תספר מה תעשה קודם, והכותבת תקשיב ותראה אם הבינו אותו הדבר.':next[peerField];
        peerEdit.hidden=peerField<0;
      });
      peerEdit.addEventListener('click',function(){
        if(peerField<0)return;
        revisionDraft={index:peerField,before:by(actionFields[peerField][1]).textContent};
        by(actionFields[peerField][0]).focus();
      });
      actionForm.addEventListener('submit',function(e){
        e.preventDefault();
        var lines=actionFields.map(function(field){return by(field[0]).value.trim().slice(0,field[2]);});
        var missing=lines.indexOf('');
        if(missing!==-1){actionPreview.hidden=true;resetPeer();actionStatus.textContent='השלימו את כל שלוש השורות כדי לראות את הכרטיס.'; by(actionFields[missing][0]).focus(); return;}
        actionFields.forEach(function(field,i){by(field[1]).textContent=lines[i];});
        resetPeer();peer.hidden=false;actionPreview.hidden=false; actionStatus.textContent='כרטיס הניסוי מוכן. קראו אותו יחד: האם תוכלו להתחיל כבר השבוע?';
        if(revisionDraft){
          var after=lines[revisionDraft.index];
          if(after!==revisionDraft.before){
            peerBefore.textContent=revisionDraft.before;peerAfter.textContent=after;
            peerRevision.hidden=false;peer.open=true;peerRevisionHeading.focus();
            revisionDraft=null;
          }else{
            actionStatus.textContent='השורה שבחרתן לא השתנתה עדיין. אפשר לחדד אותה ולהציג את הכרטיס שוב.';
          }
        }
      });
      actionForm.addEventListener('input',function(){
        if(actionPreview.hidden)return;
        resetPeer();actionPreview.hidden=true; actionStatus.textContent='שיניתן את הכרטיס. אפשר להציג את הגרסה המעודכנת.';
      });
      actionForm.addEventListener('reset',function(){
        revisionDraft=null;resetPeer();actionPreview.hidden=true; actionStatus.textContent='הכרטיס נוקה.';
        actionFields.forEach(function(field){by(field[1]).textContent='';});
      });
    }
  }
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
    syncAssistButtons();
    by('save-status').textContent=edition&&saved===edition.text?'המניפסט הזה נשמר לתעודה במכשיר הזה.':edition&&locked&&saved?'לתעודה שמור המניפסט הקודם עד שתאשרו את הגרסה הזו.':'';
  }
  function store(){var s=settings();s.draft=safeDraft(s.draft);gate.set(stateKey,JSON.stringify({settings:s,edition:edition,lastText:lastText,beforeText:beforeText,pastChoices:pastChoices,lastChoices:lastChoices,reverseIndex:reverseIndex,reverseTried:reverseTried}));}
  function changed(){
    stop();showRepeat('');v5.silence();edition=null;assistStage=0;by('results').hidden=true;model.hidden=true;by('model-note').hidden=true;
    by('values-error').hidden=true;by('draft-error').hidden=true;draft.removeAttribute('aria-invalid');
    resetConfirmation();syncAssistButtons();setMode('עיבוד מקומי מהיר','מנוע העברית המהיר יוצר את הטקסט במכשיר שלכן.');preview();store();
  }
  function chooseTopic(id){
    topic=id;
    by('topics').querySelectorAll('button').forEach(function(button){
      var selected=button.dataset.topic===id;
      button.setAttribute('aria-pressed',String(selected));
      var state=button.querySelector('.choice-state');if(state)state.hidden=!selected;
    });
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
        if(advanced){var state=document.createElement('small');state.className='choice-state';state.textContent='נבחר';state.hidden=true;state.setAttribute('aria-hidden','true');b.appendChild(state);}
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
  var pastChoices=null, lastChoices=null;
  var comparisonNote=document.createElement('p');
  comparisonNote.id='comparison-choices';comparisonNote.hidden=true;
  by('compare-title').after(comparisonNote);
  var repeatNote=document.createElement('p');
  repeatNote.id='repeat-note';repeatNote.hidden=true;repeatNote.setAttribute('role','status');
  by('results').querySelector('.section-head').after(repeatNote);
  function showRepeat(message){repeatNote.textContent=message;repeatNote.hidden=!message;}
  function editionChoices(s){return {tone:s.tone,audience:s.audience,values:s.values.slice()};}
  function validChoices(s){
    return s&&known(tones,s.tone)&&known(audiences,s.audience)&&Array.isArray(s.values)&&s.values.length<=3&&s.values.every(function(key){return known(values,key);});
  }
  function paintChoiceDifference(){
    var current=edition.choices, changes=[];
    if(validChoices(pastChoices)&&validChoices(current)&&!edition.device){
      if(pastChoices.tone!==current.tone)changes.push('סגנון: '+tones[pastChoices.tone].label+' (לפני); '+tones[current.tone].label+' (אחרי)');
      if(pastChoices.audience!==current.audience)changes.push('קהל: '+audiences[pastChoices.audience].label+' (לפני); '+audiences[current.audience].label+' (אחרי)');
      var showValues=function(keys){return keys.map(function(key){return values[key].label;}).join(', ');};
      if(pastChoices.values.join()!==current.values.join())changes.push('ערכים: '+showValues(pastChoices.values)+' (לפני); '+showValues(current.values)+' (אחרי)');
    }
    comparisonNote.hidden=!changes.length;
    comparisonNote.textContent=changes.length ? (changes.length===1?'שיניתן בחירה אחת: ':'שיניתן כמה בחירות: ')+changes.join(' | ') : '';
  }
  function paint(focus,animated){
    var s=settings();
    by('results-title').textContent='השוו בין שתי גרסאות';
    by('result-tags').textContent=tones[s.tone].label+' / '+s.values.map(function(key){return values[key].label;}).join(' · ');
    by('statement').textContent=edition.text;v5.printPoster(edition.poster,animated);by('export-status').textContent='';
    v5.compare(beforeText,edition.text);paintChoiceDifference();if(compareInstruction)compareInstruction.hidden=!by('comparison').hidden;
    by('reverse').hidden=false;checkButtons();
    by('results').hidden=false;by('results').querySelector('.pair').hidden=false;model.hidden=!canEnhance();by('model-note').hidden=model.hidden;if(advanced)advanced.hidden=model.hidden;syncFinal();
    if(focus)by('results-title').focus();
  }
  function finish(alreadyOpen){
    var check=by(alreadyOpen?'confirm-again':'confirm');
    if(!edition||!check.checked||(!alreadyOpen&&!reverseTried))return;
    stop();gate.set(finalKey,edition.text);
    var persisted=false;
    try {persisted=localStorage.getItem('nitzanim_v1_station03_manifesto')===edition.text;}catch(error){/* Browser may block storage. */}
    if(!alreadyOpen)gate.complete();
    gate.markComplete();
    resetConfirmation();syncFinal();
    if(persisted)ui.announce('המניפסט נשמר לתעודה.');
    if(!persisted)by('save-status').textContent='המניפסט נשאר רק בעמוד הזה. הדפדפן לא אפשר לשמור אותו לתעודה.';
  }
  function assistFocus(id){by(id).focus();by(id).scrollIntoView({block:'start'});}
  function revealPractice(){
    if(!edition){
      by('results').hidden=false;
      by('results').querySelector('.pair').hidden=true;
      by('comparison').hidden=true;
      by('compare-instruction').hidden=true;
      by('results-title').textContent='תרגול עם דוגמה';
    }
    by('reverse').hidden=false;
  }
  function currentAssist(){return gate.get('pass')==='1' || !by('demo').hidden ? null : Math.max(assistStage, edition ? (reverseTried ? 4 : 2) : 1);}
  var assistButtons=[];
  function syncAssistButtons(){assistButtons.forEach(function(pair){if(pair[0])pair[0].hidden=pair[1]()===null;});}
  function mountAssist(host, current, advance){
    var button=window.RaceAssist?.mount(host,{current:current,advance:function(){advance();syncAssistButtons();}});
    assistButtons.push([button,current]);
  }
  mountAssist(by('desk'), function(){return currentAssist()===1?1:null;}, function(){
    assistStage=2;revealPractice();assistFocus('results-title');
  });
  mountAssist(by('results').querySelector('.section-head'), function(){return currentAssist()===2?2:null;}, function(){
    assistStage=3;revealPractice();assistFocus('reverse-title');
  });
  mountAssist(by('reverse'), function(){var stage=currentAssist();return stage===3||(stage===2&&edition)?stage:null;}, function(){
    assistStage=4;by('reflection-title').tabIndex=-1;assistFocus('reflection-title');
  });
  mountAssist(by('finish'), function(){return currentAssist()===4?4:null;}, function(){stop();gate.complete();gate.markComplete();syncFinal();});
  new MutationObserver(syncAssistButtons).observe(by('demo'),{attributes:true,attributeFilter:['hidden']});
  syncAssistButtons();
  by('tone').addEventListener('change',changed);by('audience').addEventListener('change',changed);
  valueBoxes.forEach(function(input){input.addEventListener('change',changed);});
  draft.addEventListener('input',changed);
  by('forget').addEventListener('click',function(){draft.value='';gate.set('draft','');gate.set('submitted','');changed();draft.focus();});
  by('confirm').addEventListener('change',checkButtons);
  by('confirm-again').addEventListener('change',checkButtons);
  by('finish-button').addEventListener('click',function(){finish(false);});
  by('save-button').addEventListener('click',function(){finish(true);});
  document.addEventListener('station03:pass',syncFinal);
  by('draft-form').addEventListener('submit',function(e){
    e.preventDefault();var s=settings();
    if(!s.values.length){by('values-error').hidden=false;valueBoxes[0].focus();return;}
    var error=s.draft&&engine.issue(s.draft);
    if(error){by('draft-error').textContent=error;by('draft-error').hidden=false;draft.setAttribute('aria-invalid','true');draft.focus();return;}
    var nextText=withIdea(linesFor(s).join(' '),s.draft);
    var sameTemplate=nextText===lastText&&!!lastChoices;
    var repeatMessage=sameTemplate ? (beforeText ? 'הטקסט לא השתנה. ההשוואה האחרונה נשארה. לשינוי נוסף, נסו לשנות בחירה אחת.' : 'הטקסט לא השתנה. כדי להשוות שתי גרסאות, שנו בחירה אחת וצרו שוב.') : '';
    stop();showRepeat(repeatMessage);
    if(sameTemplate&&edition&&!edition.device){
      fastMode();by('results-title').focus();return;
    }
    resetConfirmation();
    setEdition({text:nextText,poster:tones[s.tone].poster,device:'',choices:editionChoices(s)});
    fastMode();ui.reveal(by('results'),function(){if(edition)paint(true,true);});store();
  });
  function setEdition(candidate){
    if(candidate.text!==lastText){
      beforeText=lastText;
      pastChoices=edition&&edition.text===lastText ? (edition.choices||null) : (lastChoices||null);
      lastText=candidate.text;
    }
    lastChoices=candidate.choices||null;edition=candidate;
  }
  model.addEventListener('click',function(){
    if(!edition)return;
    showRepeat('');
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
      if(!answer){if(edition.device)setMode('AI מקומי','המודל לא היה זמין שוב. הגרסה שכבר יצרתן נשארה.');else fastMode('המודל המקומי לא זמין כרגע. המניפסט המהיר נשאר, ואפשר להמשיך כרגיל.');return;}
      modelCache=answer.device;gate.set('model_ready',modelCache);
      var text=answer.edition.statement.replace(/!\.(?=\s|$)/g,'!');
      setEdition({text:withIdea(text,s.draft),poster:answer.edition.poster,device:answer.device});
      resetConfirmation();paint(false,true);store();setMode('AI מקומי','המודל בחר משפט מוביל וכרזה במכשיר. בדקו אם הם עדיין מבטאים את הכוונה שלכן.');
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
    function safeComparison(text){return typeof text==='string'&&text.length<=800&&!engine.issue(text)?text:'';}
    beforeText=safeComparison(stored.beforeText);lastText=safeComparison(stored.lastText);
    pastChoices=validChoices(stored.pastChoices)?stored.pastChoices:null;
    lastChoices=validChoices(stored.lastChoices)?stored.lastChoices:null;
    if(Number.isInteger(stored.reverseIndex)&&reverseCases[stored.reverseIndex])reverseIndex=stored.reverseIndex;
    reverseTried=stored.reverseTried===true;
    if(reverseTried)reverseFeedback.textContent='שלב 3 הושלם. אפשר לנחש שוב או להמשיך לשלב 4: שוחחו על המשפט שבחרתן.';
    showCase();
    var prior=stored.edition;
    if(settings().values.length&&prior&&typeof prior.text==='string'&&prior.text.length<=800&&typeof prior.poster==='string'&&prior.poster.length<=100&&['','webgpu','wasm'].includes(prior.device)&&!engine.issue(prior.text)){
      edition=prior;lastText=prior.text;lastChoices=validChoices(prior.choices)?prior.choices:null;paint(false,false);
      if(edition.device)setMode('AI מקומי','הגרסה שבחר המודל המקומי נשמרה במכשיר.');else fastMode();
    }
  }
  restore();preview();loadPrompts();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(function(){/* Cache setup does not affect the workshop. */});
})();

// A quiet, contextual two-step hint. Delayed until a team stays on a task.
(function timedHints() {
  'use strict';
  const phases = [
  {
    "selector": "#reverse",
    "hints": [
      "קראו את הפוסטר לאחור: אילו מילים בו מרמזות על הבחירות שהובילו אליו?",
      "התחילו בזיהוי הערך המרכזי, ורק אז התאימו את הטון לקול של הקבוצה."
    ]
  },
  {
    "selector": "#comparison",
    "hints": [
      "קראו את שתי הגרסאות בקול ובחרו איזה משפט הייתן רוצות לשמוע בקבוצה שלכן.",
      "בחרו גרסה אחת לשמור. בדקו שיש בה פעולה שאפשר לעשות בפועל."
    ]
  },
  {
    "selector": "#desk",
    "hints": [
      "בחרו ערך שחשוב לכן, ואז חשבו על רגע אמיתי שבו אפשר לפעול לפיו.",
      "נסחו פעולה אחת במשפט קצר: ״בשבוע הבא ננסה…״. לא צריך לכתוב נאום."
    ]
  }
];
  const main = document.querySelector('main');
  if (!main) return;
  const block = document.createElement('div');
  block.id = 'station-hint'; block.hidden = true;
  const button = document.createElement('button');
  button.className = 'quiet'; button.type = 'button'; button.setAttribute('aria-controls', 'station-hint-copy');
  const text = document.createElement('p');
  text.id = 'station-hint-copy'; text.setAttribute('role', 'status');
  block.append(button, text);
  let current, host, index, timer, syncPending = false;
  function visible(selector) {
    const element = document.querySelector(selector);
    return element && !element.closest('[hidden], [inert]') && element.getClientRects().length ? element : null;
  }
  function arm() {
    clearTimeout(timer);
    if (!current || !block.hidden) return;
    timer = setTimeout(() => { if (current && host?.isConnected) block.hidden = false; }, 180000);
  }
  function sync() {
    const paused = Boolean(visible('#pass')) || document.documentElement.hasAttribute('data-demo');
    const candidate = paused ? null : phases.find(({ selector }) => visible(selector));
    const nextHost = candidate && visible(candidate.host || candidate.selector);
    if (candidate === current && nextHost === host) return;
    current = candidate; host = nextHost; index = 0;
    block.hidden = true; button.textContent = 'צריכות רמז?'; text.textContent = '';
    button.removeAttribute('aria-disabled');
    if (host) host.append(block);
    arm();
  }
  button.addEventListener('click', () => {
    if (!current || index >= current.hints.length) return;
    text.textContent = current.hints[index++];
    if (index === current.hints.length) {
      button.setAttribute('aria-disabled', 'true'); button.textContent = 'קיבלתן שני רמזים';
    } else button.textContent = 'רמז נוסף';
  });
  for (const kind of ['click','input']) main.addEventListener(kind, event => {
    if (!block.contains(event.target)) arm();
  });
  new MutationObserver(() => {
    if (syncPending) return;
    syncPending = true;
    requestAnimationFrame(() => { syncPending = false; sync(); });
  }).observe(main, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'inert'] });
  sync();
})();
