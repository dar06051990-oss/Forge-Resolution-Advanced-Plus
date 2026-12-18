const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../javascript/resolution-advanced-plus.js'), 'utf8');
const code = source.replace('let queued=false;function refresh()', `globalThis.test={sync,remember,manual,choose,swapNative,allowNative,nativeAction,beginBuilder,states,normalizeState,loadShared,get preferred(){return preferred;},reset(){preferred=null;}};return;let queued=false;function refresh()`);
assert.notEqual(code, source);
class FakeInput {
  constructor(type,value,max){this.type=type;this._value=String(value);this.max=max;}
  get value(){return this._value;}
  set value(v){this._value=String(v);}
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
  getAttribute(k){return {min:'64',max:String(this.max),step:'8'}[k]??null;}
  dispatchEvent(){}
}
function control(v,max){const n=new FakeInput('number',v,max),r=new FakeInput('range',v,max);return {n,r,querySelector(q){return q.includes('number')?n:r;}};}
const kv = new Map();
const localStorage = {getItem:k=>kv.get(k)??null,setItem:(k,v)=>kv.set(k,v)};
function session(){const tasks=[];let now=1000;const elements=new Map();const ctx={console,localStorage,document:{querySelector:q=>elements.get(q)||null},location:{pathname:'/'},HTMLInputElement:FakeInput,Event:class{},queueMicrotask:f=>tasks.push(f),AbortController,Date:{now:()=>now}};vm.createContext(ctx);vm.runInContext(code,ctx);return {h:ctx.test,elements,flush(){while(tasks.length)tasks.shift()();},advance(ms){now+=ms;}};}
function state(page,w,h,max=4096){return {table:require('../javascript/resolution-advanced-plus.js').BASE,page,w:control(w,max),h:control(h,max),category:'Auto',selected:'16:9',vertical:w<h,autoAnchor:null,locked:false,lockRatio:w/h,last:[w,h],writing:false,matches:false,buttons:[],label:{},lock:{textContent:'',getAttribute:()=>null,setAttribute:()=>{}},abort:new AbortController()};}
const pair=s=>[+s.w.n.value,+s.h.n.value];
function set(s,w,h){s.w.n.value=w;s.h.n.value=h;s.w.r.value=w;s.h.r.value=h;}
function edit(sess,s,i,v,kind='number'){const c=i===0?s.w:s.h;const target=kind==='number'?c.n:c.r;target.value=v;sess.h.manual(s,{type:'input',target,isTrusted:true},i);sess.h.manual(s,{type:'change',target,isTrusted:true},i);sess.flush();}
let a=session();let t=state('txt2img',1280,720),i=state('img2img',1024,1024,2048);a.h.states.set('txt2img',t);a.h.states.set('img2img',i);
a.h.remember(t);assert.deepEqual(pair(i),[1280,720]);
// Native preset and tab remount do not become a new preference.
set(t,1024,1024);a.h.sync(t);assert.deepEqual(pair(t),[1280,720]);
set(i,512,512);a.h.sync(i);assert.deepEqual(pair(i),[1280,720]);
let replacement=state('txt2img',512,512);a.h.states.set('txt2img',replacement);t=replacement;a.h.sync(t);assert.deepEqual(pair(t),[1280,720]);
// Editing a dimension in either tab changes the common preferred size.
edit(a,i,0,1440);assert.deepEqual(pair(t),[1440,720]);assert.deepEqual(pair(i),[1440,720]);
// Save a 4K preference, then use an Img2Img slider limited to 2048.
set(t,3840,2160);a.h.remember(t,{size:[3840,2160],category:'4K',locked:true,lockRatio:16/9,vertical:false,autoAnchor:1});
a.h.sync(t);assert.deepEqual(pair(t),[3840,2160]);assert.deepEqual(pair(i),[2048,1152]);assert.equal(i.locked,true);assert.match(i.label.title,/3840 × 2160/);
set(i,1024,1024);a.h.sync(i);assert.deepEqual(pair(i),[2048,1152]);assert.deepEqual(Array.from(a.h.preferred.size),[3840,2160]);
// Full JS reload (new VM) simulates browser refresh/Forge restart.
a=session();t=state('txt2img',512,512);i=state('img2img',512,512,2048);a.h.states.set('txt2img',t);a.h.states.set('img2img',i);a.h.sync(t);a.h.sync(i);assert.deepEqual(pair(t),[3840,2160]);assert.deepEqual(pair(i),[2048,1152]);assert.equal(t.category,'4K');assert.equal(t.locked,true);assert.equal(t.autoAnchor,1);assert.equal(t.lockRatio,16/9);
// Restore the full requested resolution when the slider limits increase.
i.w.n.max=i.w.r.max=i.h.n.max=i.h.r.max=4096;a.h.sync(i);assert.deepEqual(pair(i),[3840,2160]);
// Native swap must preserve orientation and the intended dimensions even if
// the server's reply is delayed; the other tab sees the new preference.
a.h.swapNative(t);assert.deepEqual(pair(t),[3840,2160]);a.h.sync(t);assert.deepEqual(pair(t),[3840,2160]);set(t,2160,3840);a.h.sync(t);assert.deepEqual(pair(t),[2160,3840]);assert.deepEqual(pair(i),[2160,3840]);assert.equal(t.vertical,true);assert.equal(t.lockRatio,9/16);
// A trusted numeric edit must not be overwritten while the user is typing.
t.w.n.value='1';a.h.manual(t,{type:'input',target:t.w.n,isTrusted:true},0);a.h.sync(t);assert.equal(t.w.n.value,'1');assert.equal(t.h.n.value,'3840');edit(a,t,0,720);assert.deepEqual(pair(t),[720,1280]);assert.deepEqual(pair(i),[720,1280]);
// Explicit native size import is allowed. Only a settled response is saved.
a.h.allowNative(i);set(i,1024,768);a.h.sync(i);assert.deepEqual(pair(t),[720,1280]);a.advance(150);a.h.sync(i);assert.deepEqual(pair(t),[1024,768]);assert.deepEqual(Array.from(a.h.preferred.size),[1024,768]);
// A subsequent preset click cancels an outstanding native import permission.
a.h.allowNative(i);a.h.nativeAction({composedPath:()=>[{id:'forge_ui_preset'}]});set(i,512,512);a.h.sync(i);assert.deepEqual(pair(i),[1024,768]);
// A deliberate aspect-ratio/category selection also updates both tabs.
a.h.remember(t,{locked:false,vertical:false,autoAnchor:null,category:'HD 720p'});a.h.sync(t);t.available=['Auto','HD 720p'];a.h.choose(t,'16:9',true);assert.deepEqual(pair(t),[1280,720]);assert.deepEqual(pair(i),[1280,720]);
// A trusted unlocked slider adjustment remains saved, not the old preference.
edit(a,t,0,1600,'range');assert.deepEqual(pair(t),[1600,720]);assert.deepEqual(pair(i),[1600,720]);
// A no-op native import expires without changing the saved resolution.
a.h.allowNative(t);a.advance(11000);a.h.sync(t);assert.deepEqual(Array.from(a.h.preferred.size),[1600,720]);
// JSON Builder's real Gradio bridge is an explicit transaction, not a
// native preset change. Preserve the old stored size until a matching receipt.
let req={id:'json:1',mode:'prompt',width:768,height:1360};
const result={value:''};
a.elements.set('#fap_json_t2i_editor',{fapJBTransfer:()=>JSON.stringify(req)});
a.elements.set('#fap_json_t2i_transfer_result textarea, #fap_json_t2i_transfer_result input',result);
a.h.nativeAction({composedPath:()=>[{id:'fap_json_t2i_transfer'}]});
set(t,768,720);a.h.sync(t);assert.deepEqual(pair(t),[768,720]); // partial Gradio response held
assert.deepEqual(Array.from(a.h.preferred.size),[1600,720]);
// Ignore an old receipt and don't record it or restore the previous preference.
result.value=JSON.stringify({id:'stale',mode:'prompt',ok:true,width:512,height:512});
set(t,768,1360);a.h.sync(t);assert.deepEqual(pair(t),[768,1360]);
assert.deepEqual(Array.from(a.h.preferred.size),[1600,720]);
// Accept the backend-confirmed pair, then retain it on future sync and reload.
result.value=JSON.stringify({id:'json:1',mode:'prompt',ok:true,width:768,height:1360});
a.h.sync(t);assert.deepEqual(Array.from(a.h.preferred.size),[768,1360]);
assert.deepEqual(pair(i),[768,1360]);assert.equal(t.vertical,true);
set(t,1920,1080);a.h.sync(t);assert.deepEqual(pair(t),[768,1360]);
// Get Resolution is not an import and cannot change the RAP preference.
req={id:'json:get',mode:'get'};
a.h.nativeAction({composedPath:()=>[{id:'fap_json_t2i_transfer'}]});
set(t,512,512);a.h.sync(t);assert.deepEqual(pair(t),[768,1360]);
// Failed native request restores the previous preferred size, not partial data.
req={id:'json:fail',mode:'send',width:1232,height:832};
a.h.nativeAction({composedPath:()=>[{id:'fap_json_t2i_transfer'}]});
set(t,1232,832);result.value=JSON.stringify({id:'json:fail',mode:'send',ok:false});
a.h.sync(t);assert.deepEqual(pair(t),[768,1360]);
// Fallback can notice an actual pending request even if click was not captured.
req={id:'json:2',mode:'send',width:1280,height:720};
a.h.sync(t);set(t,1280,720);a.h.sync(t);
result.value=JSON.stringify({id:'json:2',mode:'send',ok:true,width:1280,height:720});
a.h.sync(t);assert.deepEqual(Array.from(a.h.preferred.size),[1280,720]);
// Img2img has a different bridge and may have a smaller allowed native size.
let iReq={id:'img2img:1',mode:'prompt',width:4096,height:2304};
let iResult={value:''};
a.elements.set('#fap_json_i2i_editor',{fapJBTransfer:()=>JSON.stringify(iReq)});
a.elements.set('#fap_json_i2i_transfer_result textarea, #fap_json_i2i_transfer_result input',iResult);
a.h.nativeAction({composedPath:()=>[{id:'fap_json_i2i_transfer'}]});
set(i,2048,1152);iResult.value=JSON.stringify({id:'img2img:1',mode:'prompt',ok:true,width:2048,height:1152,adjusted:true});
a.h.sync(i);assert.deepEqual(Array.from(a.h.preferred.size),[2048,1152]);assert.deepEqual(pair(t),[2048,1152]);
// Reapply 1280x720 as in the previous check.
req={id:'json:3',mode:'send'};a.h.nativeAction({composedPath:()=>[{id:'fap_json_t2i_transfer'}]});
set(t,1280,720);result.value=JSON.stringify({id:'json:3',mode:'send',ok:true,width:1280,height:720});
a.h.sync(t);assert.deepEqual(Array.from(a.h.preferred.size),[1280,720]);
// Timeout can't persist an incomplete response.
req={id:'json:timeout',mode:'prompt',width:2000,height:2000};
a.h.nativeAction({composedPath:()=>[{id:'fap_json_t2i_transfer'}]});
set(t,2000,720);a.advance(17000);a.h.sync(t);assert.deepEqual(pair(t),[1280,720]);
// The confirmed external dimensions survive a real new page/session.
a=session();t=state('txt2img',512,512);a.h.states.set('txt2img',t);a.h.sync(t);assert.deepEqual(pair(t),[1280,720]);

// Invalid persisted state is ignored.
kv.set('forge-rap:/:shared:state-v1','{"size":[0,1280]}');assert.equal(session().h.preferred,null);
console.log('PASS: shared state, native presets, remount, trusted edits, temporary limits, restart, lock, swap, explicit native imports, invalid state');
