const RUNTIME = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
const LIB = new URL('transformers.min.js', RUNTIME).href;
const WASM = new URL('ort-wasm-simd-threaded.jsep.wasm', RUNTIME).href;
async function loadWasm() {
  let cache;
  try { cache = await caches.open('nitzanim-race03-model-runtime'); } catch (error) { /* optional storage */ }
  let response = cache && await cache.match(WASM);
  if (!response) {
    response = await fetch(WASM, {mode:'cors', credentials:'omit'});
    if (!response.ok || response.status !== 200) throw new Error('WASM download failed');
    if (cache) { try { await cache.put(WASM,response.clone()); } catch (error) { /* browser quota */ } }
  }
  return response.arrayBuffer();
}
const MODEL = 'onnx-community/paraphrase-multilingual-MiniLM-L12-v2-ONNX';
const REV = 'd4c06bf0d7680171ac30042a1387e1fdb7a90021';
const TOPICS = [
  'נערות שוברות סטריאוטיפים ותקרת זכוכית כדי לקבל הזדמנות שווה',
  'מנהיגות שקטה מקשיבה ונותנת מקום לקולות שונים',
  'נערות בוחרות בטכנולוגיה ללמוד תכנות ומדעי המחשב',
  'תלמידות מרימות יד ומקבלות זכות לדבר בכיתה',
  'נערות פועלות יחד, משתפות רעיונות ועושות שינוי בקהילה'
];
function similarity(a,b){let sum=0;for(let i=0;i<a.length;i++)sum+=a[i]*b[i];return sum;}
let begun = false;
self.onmessage = async ({data}) => {
  if (begun || !['webgpu','wasm'].includes(data.device)) return;
  begun = true;
  const {device, lines} = data;
  if(!Array.isArray(lines)||lines.length<2||lines.length>4||lines.some(t=>typeof t!=='string'||t.length>480))return;
  try {
    if (device === 'webgpu') {
      const adapter=navigator.gpu && await navigator.gpu.requestAdapter();
      const info=adapter&&adapter.info;
      if(!adapter||adapter.isFallbackAdapter||(info&&(info.isFallbackAdapter||/swiftshader|llvmpipe|software/i.test([info.vendor,info.architecture,info.description].join(' '))))){
        self.postMessage({kind:'unavailable'}); return;
      }
    }
    self.postMessage({kind:'phase',phase:'loading'});
    const {env, pipeline} = await import(LIB);
    env.allowLocalModels = false;
    env.useBrowserCache = typeof caches !== 'undefined';
    if (env.backends.onnx && env.backends.onnx.wasm) {
      env.backends.onnx.wasm.numThreads = 1;
      env.backends.onnx.wasm.wasmPaths = {mjs: new URL('ort-wasm-simd-threaded.jsep.mjs', RUNTIME).href, wasm: WASM};
      env.backends.onnx.wasm.wasmBinary = await loadWasm();
    }
    const model = await pipeline('feature-extraction', MODEL, {device, dtype:device==='webgpu'?'q4':'q8', revision:REV});
    self.postMessage({kind:'phase',phase:'writing'});
    const texts=lines.concat([lines.join('. ')],TOPICS), vec=[];
    const batch=device==='webgpu'?2:texts.length;
    for(let i=0;i<texts.length;i+=batch){
      const embedding=await model(texts.slice(i,i+batch),{pooling:'mean',normalize:true,truncation:true});
      vec.push(...embedding.tolist());
      if(typeof embedding.dispose==='function')embedding.dispose();
    }
    const draft=vec[lines.length];
    if(!draft||vec.length!==lines.length+1+TOPICS.length)throw new Error('Invalid embedding batch');
    const ranked=TOPICS.map((_,i)=>[i,similarity(draft,vec[lines.length+1+i])]).sort((a,b)=>b[1]-a[1]);
    if(!Number.isFinite(ranked[0][1]))throw new Error('Nonfinite embedding');
    const anchor=vec[lines.length+1+ranked[0][0]];
    const lead=lines.map((_,i)=>[i,similarity(vec[i],anchor)*.7+similarity(vec[i],draft)*.3]).sort((a,b)=>b[1]-a[1])[0];
    self.postMessage({kind:'done',value:{lead:lead[0],topic:ranked[0][0],confidence:ranked[0][1]-ranked[1][1]}});
  } catch(e) { self.postMessage({kind:'unavailable'}); }
};
