(function(root){
  'use strict';
  var ban = ['מטומטם','מטומטמת','מטומטמות','אידיוט','אידיוטית','סתומה','סתומות','זונה','שרמוטה','כוסאמק','כוסעמק','לפוצץ אותך','תהרגי את עצמך','תתאבד','תתאבדי','נהרוג אותך','להרוג אותך','אונס אותך','יהרוג אותך','kill yourself','faggot','nigger','fuck','whore','bitch','retard'];
  var fillers = ['מאוד','ממש','כזה','כאילו','בעצם','פשוט','את','אתן','אתם','אנחנו','אני','הן','הם','היא','הוא','של','שלנו','על','עם','אם','כל','כי','גם','רק','זה','זאת','יש','אין','לא','יותר','כדי','צריך','צריכות','יכולה','יכולות','להיות','לעשות','רוצה','רוצות','מרגישה','מרגישות','כשאני','אפשר','אפשרות','צריכה','הייתי','הזה','הזאת','ככה','כאן','שם','שאנחנו','שאני','שלא','שיש','שזה','שגם','אולי','באמת','בה','לו','לה','לכן','ואז','מתוך','אחד','אחת','אותנו','אותן','אליהן','היום','עוד','מול','מבלי','אצלנו','בנו','לנו','ולרצות','בכל','יותר','ועם','ולא','נמאס'];
  var power = ['טכנולוגיה','מנהיגות','מדעים','תכנות','מחשבים','אומץ','הזדמנות','שוויון','קול','קולות','ביטחון','סטריאוטיפים','זכוכית','שותפות','בחירה','חופש','במה','מקום','מגמה','עתיד','נשים','נערות','יוזמה','רעיונות','ייצוג','יכולת','קהילה','כיתה','חלום','שינוי','סקרנות','יצירתיות','מצליחות','לומדות','משמיעות','פותחות','בונות','שוברות','מובילות'];
  function clean(t){return String(t||'').normalize('NFKC').replace(/[\u0591-\u05BD\u05BF-\u05C2\u05C4-\u05C5\u05C7\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,'').replace(/[ \t]+/g,' ').trim();}
  function words(t){return clean(t).match(/[א-תA-Za-z]+(?:[-־'״׳][א-תA-Za-z]+)*/g)||[];}
  function sentences(t){return clean(t).split(/(?:[.!?…]+|\r?\n)+/).map(function(x){return x.trim();}).filter(function(x){return x;});}
  function issue(t){var s=clean(t).toLowerCase().replace(/[^א-תa-z0-9]+/g,' ').replace(/(.)\1{2,}/g,'$1'); var padded=' '+s+' ';var compact=s.replace(/ /g,'');
    if(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(t)||/(?:\+972[- .]?[2-9]|0[2-9]\d?)[-. ]?\d{3}[-. ]?\d{4}\b/.test(t)||/https?:\/\//i.test(t))return 'פרטי קשר וקישורים נשארים מחוץ למכבש. הסירו אותם ונסו שוב.';
    if(ban.some(function(w){return padded.indexOf(' '+w+' ')!==-1 || (w.length>=5 && w.indexOf(' ')===-1 && s.indexOf(w)===-1 && compact.indexOf(w)!==-1) || new RegExp('(?:^| )[וכלבשמה]{1,2}'+w+'(?: |$)').test(s);}))return 'הטיוטה מכילה ביטוי שעלול לפגוע. נסחו את הרעיון בלי כינויי גנאי או איומים, ונסו שוב.';
    return '';
  }
  function keywords(t){var found=Object.create(null); words(t).forEach(function(w,i){w=w.toLowerCase(); if(filllersHas(w)||w.length<2)return;var key=w.replace(/[־'״׳]/g,'');if(!found[key])found[key]={w:w,positions:0,i:i,base:power.some(function(p){return w===p||w.slice(1)===p||w.slice(2)===p;})?8:0};found[key].positions++;});
    var list=Object.keys(found).map(function(k){return found[k];});list.sort(function(a,b){return (b.base+Math.min(4,b.positions)*2+Math.min(b.w.length,8)/10)-(a.base+Math.min(4,a.positions)*2+Math.min(a.w.length,8)/10)||a.i-b.i;});return list.slice(0,6).map(function(x){return x.w;});
  }
  function filllersHas(w){return fillers.indexOf(w)!==-1;}
  var verbMap = {יכולה:'יכולות',רוצה:'רוצות',חושבת:'חושבות',מרגישה:'מרגישות',יודעת:'יודעות',בוחרת:'בוחרות',מובילה:'מובילות',מתחילה:'מתחילות',לומדת:'לומדות',מזמינה:'מזמינות',עומדת:'עומדות',מקשיבה:'מקשיבות',מתכנתת:'מתכנתות',מנסה:'מנסות',מאמינה:'מאמינות',מבקשת:'מבקשות',מסכימה:'מסכימות',נכנסת:'נכנסות',צריכה:'צריכות',מבינה:'מבינות',חולמת:'חולמות',מחליטה:'מחליטות',יוצרת:'יוצרות',דורשת:'דורשות',אומרת:'אומרות',מציעה:'מציעות'};
  var activeRules=[[/^(?:הדעה שלנו|ההצעה שלנו|העמדה שלנו) (?:מתבטלת|בוטלה|נדחתה) /,'נבקש שיקשיבו להצעה שלנו '],[/^(?:אפשר|ניתן) (?:להציע|ליזום) /,'נציע '],[/^(?:אפשר|ניתן) להזמין /,'נזמין '],[/^(?:חשוב ש|כדאי ש)(נערות|בנות|תלמידות) /,'חשוב ש$1 '],[/^(?:אני|אנחנו) (?:חושבת|חושבות|מאמינה|מאמינות) ש(?=[א-ת])/,''],[/^(?:אני|אנחנו) (?:חושבת|חושבות|מאמינה|מאמינות) ש\s+/,''],[/^ניתן /,'אפשר '],[/^לא ניתנת(?: לנו)? (?:ה)?הזדמנות/,'אנחנו מבקשות הזדמנות'],[/^(?:ניתנת|תינתן)(?: לנו)? (?:ה)?הזדמנות/,'אנחנו לוקחות את ההזדמנות'],[/^(?:נפתחו|ייפתחו) /,'נפתח '],[/^(?:נשמע|יישמע) הקול (?:שלנו|שלי)/,'נשמיע את הקול שלנו'],[/^(?:נשמעות|יישמעו) הדעות שלנו/,'נשמיע את הדעות שלנו'],[/^(?:מתקבלות|התקבלו) החלטות(?: עלינו)? בלעדינו/,'נדרוש להיות חלק מההחלטות'],[/^(?:אף אחת לא מוזמנת|בנות לא מוזמנות) /,'נזמין בנות '],[/^(?:נאמר לי ש|אמרו לי ש)(?:זה )?לא /,'לא נקבל כמובן מאליו שאי אפשר '],[/^אני רוצה ש(?=\s*[א-ת])/,'אני דורשת ש'],[/^(?:צריך|חייבים) (?:לפתוח|לתת) (?:לנערות |לבנות )?מקום/,'נפתח מקום לנערות']];
  function active(line){return activeRules.reduce(function(a,r){return a.replace(r[0],r[1]);},line).trim();}
  function plural(line){var single=/^אני\s+([א-ת]+)(.*)$/.exec(line);if(single&&verbMap[single[1]])line='אנחנו '+verbMap[single[1]]+single[2];else if(single) line='אצלנו יש מי שאומרת: '+line;
    return line.replace(/(^|[ ,])שלי(?=\s|$|[,;])/g,'$1שלנו').replace(/(^|[ ,])לי(?=\s|$|[,;])/g,'$1לנו').replace(/(^|[ ,])אותי(?=\s|$|[,;])/g,'$1אותנו');}
  function end(s){return s.replace(/[,:; ]+$/,'')+'.';}
  function posterFor(source,phrases){
    if(/תקרת זכוכית|סטריאוטיפ/.test(source))return 'שוברות תקרות, פותחות דלתות';
    if(/(?:(?:להקשיב|שקטה|שקטות).*(?:מנהיג|מוביל)|(?:מנהיג|מוביל).*(?:שקטה|שקטות|להקשיב))/.test(source))return 'גם קול שקט יכול להוביל';
    if(/מדעי המחשב|טכנולוג|תכנות|מחשבים|מגמת.{0,8}מדעים/.test(source))return 'יש לנו מקום בטכנולוגיה';
    if(/(?:להרים יד|ראשונה|לדבר|להישמע|קטעו|רשות הדיבור|קרדיט)/.test(source))return 'הקול שלנו שייך לחדר הזה';
    var line=phrases.find(function(s){var w=words(s);return w.length>=3&&w.length<=8;});if(line)return words(line).slice(0,8).join(' ');
    return ['הקול','שלנו:'].concat(words(phrases[0]).slice(0,6)).join(' ');
  }
  function fast(t){var original=sentences(t);var fixed=original.map(active).filter(Boolean);if(!fixed.length)fixed=original;
    var rally=/מנהיג|מקשיב/.test(t)?'כשאנחנו נותנות מקום לקולות שונים, יותר נערות יכולות להוביל.':/תכנות|טכנולוג|מחשב|מגמה/.test(t)?'נערות ניצנים, בואו נפתח זו לזו דלת לטכנולוגיה.':'נערות ניצנים, אנחנו נותנות זו לזו מקום לפעול.';
    return {statement:fixed.map(end).join(' '),community:fixed.map(plural).map(end).join(' ')+' '+rally,poster:posterFor(t,fixed),keywords:keywords(t)};
  }
  function validate(t){var checked=issue(t);if(checked)return checked;var parts=sentences(t);if(parts.length<2||parts.length>4||parts.some(function(p){return words(p).filter(function(w){return /[א-ת]/.test(w);}).length<2;}))return 'כתבו 2 עד 4 משפטים בעברית. הפרידו ביניהם בנקודה, סימן שאלה או מעבר שורה.';return '';}
  var modelPosters=['פותחות דלת, שוברות תקרת זכוכית','מקשיבות אחרת, מובילות יחד','טכנולוגיה מתחילה גם אצלנו','כל קול ראוי להישמע','שינוי מתחיל בהחלטה משותפת'];
  function summarize(raw,t){
    var parts=Array.isArray(t)?t:sentences(t);if(!raw||!Number.isInteger(raw.lead)||raw.lead<0||raw.lead>=parts.length||!Number.isInteger(raw.topic)||raw.topic<0||raw.topic>=modelPosters.length||typeof raw.confidence!=='number')return null;
    var lead=active(parts[raw.lead])||parts[raw.lead];var rem=parts.filter(function(_,i){return i!==raw.lead;});var ordered=[lead].concat(rem);var source=Array.isArray(t)?t.join(' '):t;var fallback=fast(source);
    var values={statement:ordered.map(active).map(end).join(' '),community:['אנחנו בוחרות להתחיל מכאן: '+end(plural(lead))].concat(rem.map(plural).map(end)).join(' '),poster:raw.confidence>=.02?modelPosters[raw.topic]:posterFor(source,ordered),keywords:fallback.keywords};
    return issue(values.statement+' '+values.community+' '+values.poster)||words(values.poster).length>8?null:values;
  }
  var workerURL=typeof document!=='undefined'&&document.currentScript?new URL('./model-worker-v4.js',document.currentScript.src).href:'';
  function attempt(device,text,onStage,signal,warm){return new Promise(function(resolve){if(!root.Worker||!workerURL||signal.aborted){resolve(null);return;}var worker,timer;function finish(x){clearTimeout(timer);if(worker)worker.terminate();signal.removeEventListener('abort',abort);resolve(x);}function abort(){finish(null);}try{worker=new Worker(workerURL,{type:'module'});}catch(e){finish(null);return;}
    timer=setTimeout(abort,warm?30000:90000);signal.addEventListener('abort',abort,{once:true});worker.onmessage=function(ev){var d=ev.data;if(d.kind==='phase'){onStage(device,d.phase);return;}finish(d.kind==='done'?summarize(d.value,text):null);};worker.onerror=function(e){e.preventDefault();finish(null);};worker.onmessageerror=abort;worker.postMessage({device:device,lines:Array.isArray(text)?text:sentences(text)});});}
  var inFlightKey='nitzanim_v1_station03_gpu_in_flight';
  function gpuInFlight(){try{return root.sessionStorage.getItem(inFlightKey)==='1';}catch(e){return false;}}
  function flagGPU(active){try{if(active)root.sessionStorage.setItem(inFlightKey,'1');else root.sessionStorage.removeItem(inFlightKey);}catch(e){/* storage optional */}}
  async function enhance(text,onStage,signal,cached){if(!root.navigator||!root.WebAssembly||signal.aborted)return null;
    var gpu=Boolean(root.navigator.gpu && !gpuInFlight() && (!root.navigator.deviceMemory||root.navigator.deviceMemory>=6));
    var devices=gpu?(cached==='wasm'?['wasm','webgpu']:['webgpu','wasm']):['wasm'];
    for(var device of devices){
      if(signal.aborted)return null;
      if(device==='webgpu')flagGPU(true);
      try{var edition=await attempt(device,text,onStage,signal,cached===device);if(edition)return {edition:edition,device:device};}
      finally{if(device==='webgpu')flagGPU(false);}
    }
    return null;
  }
  root.ManifestoEngine={fast:fast,validate:validate,enhance:enhance,words:words,summarize:summarize,issue:issue};
})(typeof window!=='undefined'?window:globalThis);
