const assert=require('node:assert/strict');const {BASE,preset,fit,ratio,tableWithCustom,multiple}=require('../javascript/resolution-advanced-plus.js');
let count=0;for(const [c,g] of Object.entries(BASE))for(const [r,d] of Object.entries(g)){assert.deepEqual(preset(BASE,c,r,false),d);assert.deepEqual(preset(BASE,c,r,true),[d[1],d[0]]);count+=r==='1:1'?1:2;}
assert.equal(count,67);assert.deepEqual(preset(BASE,'HD 720p','16:9',false),[1280,720]);assert.deepEqual(preset(BASE,'2K','16:9',true),[1152,2048]);assert.deepEqual(preset(BASE,'4K','1:1',false),[4096,4096]);const b={min:64,max:2048,step:8};assert.deepEqual(fit(3840,2160,b,b),[2048,1152]);assert.equal(multiple(8,16),16);assert.equal(ratio('bad'),null);assert.deepEqual(preset(tableWithCustom('{"Mine":{"16:9":[1600,900]}}'),'Mine','16:9',false),[1600,900]);assert.equal(Object.keys(tableWithCustom('broken')).length,7);console.log('PASS: 67 oriented presets, alignment, limits, custom presets');
const {lockedPair}=require('../javascript/resolution-advanced-plus.js');const large={min:64,max:4096,step:8};for(let v=640;v<=2048;v+=8){const [w,h]=lockedPair(v,0,16/9,large,large);assert.equal(w,v);assert.ok(Math.abs(h-v*9/16)<=4);const [w2,h2]=lockedPair(v,1,16/9,large,large);assert.equal(h2,v);assert.ok(Math.abs(w2-v*16/9)<=4);}console.log('PASS: locked ratio sweep in both directions');

const {fitsPreset,availableCategories}=require('../javascript/resolution-advanced-plus.js');
const rs=['1:1','5:4','4:3','3:2','16:9','21:9'];const small={min:64,max:2000,step:8};
assert.deepEqual(availableCategories(BASE,rs,false,small,small,''),['Auto','SD 1.5','SDXL','HD 720p','FHD 1080p']);
assert.deepEqual(availableCategories(BASE,rs,true,large,large,'4K,SDXL'),['Auto','4K','SDXL']);
assert.equal(availableCategories(BASE,rs,false,large,large,'').length,8);
assert.equal(availableCategories(BASE,rs,false,small,small,'4K').length,1);
assert.equal(availableCategories(BASE,rs,false,small,small,'4K',false).length,2);
assert.equal(fitsPreset([2520,1080],small,small),false);
assert.equal(fitsPreset([1920,1080],small,small),true);
assert.equal(fitsPreset([2048,1152],b,b),true);
console.log('PASS: live bounds, category allowlist, portrait, individual unavailable ratios');
// Exercise actual event/commit handlers using mocked host controls. Not a real Gradio browser test.
const vm=require('node:vm');const fs=require('node:fs');
let code=fs.readFileSync(require('node:path').join(__dirname,'../javascript/resolution-advanced-plus.js'),'utf8');
code=code.replace('let queued=false;function refresh()', 'globalThis.handlers={manual,sync,lockedPair,target,reset(){preferred=null;}};return;let queued=false;function refresh()');
class FakeInput {constructor(type,value){this.type=type;this._value=String(value);}get value(){return this._value;}set value(v){this._value=String(v);}get valueAsNumber(){return this.value===''?NaN:Number(this.value);}getAttribute(k){return {min:'64',max:'4096',step:'8'}[k]??null;}dispatchEvent(){}}
function fakeControl(v){const n=new FakeInput('number',v),r=new FakeInput('range',v);return {n,r,querySelector(q){return q.includes('number')?n:r;}};}
const tasks=[];const ctx={console,HTMLInputElement:FakeInput,Event:class{},queueMicrotask:f=>tasks.push(f),AbortController};vm.createContext(ctx);vm.runInContext(code,ctx);
const {manual,sync}=ctx.handlers;const state={w:fakeControl(1280),h:fakeControl(720),locked:true,lockRatio:16/9,last:[1280,720],buttons:[],label:{},lock:{textContent:'',getAttribute:()=>null,setAttribute:()=>{}},abort:new AbortController()};
function event(c,type,v,kind='number',i=0){const target=kind==='number'?c.n:c.r;target.value=v;manual(state,{type,target,isTrusted:true},i);}
function flush(){while(tasks.length)tasks.shift()();}
for(const v of ['','1','19','192','1920']){event(state.w,'input',v);sync(state);assert.equal(state.h.n.value,'720');assert.equal(state.lockRatio,16/9);}
event(state.w,'change','1920');flush();assert.equal(state.w.n.value,'1920');assert.equal(state.h.n.value,'1080');assert.equal(state.lockRatio,16/9);
event(state.h,'input','3000','number',1);event(state.h,'change','3000','number',1);flush();assert.equal(state.w.n.value,'4096');assert.equal(state.h.n.value,'2304');assert.equal(state.lockRatio,16/9);
event(state.w,'input','1600','range');assert.equal(state.h.n.value,'904');event(state.w,'change','1600','range');flush();assert.equal(state.w.n.value,'1600');assert.equal(state.h.n.value,'904');
console.log('PASS: mocked numeric input transaction, locked ratio preservation, both-axis bounds, live range input');

const {autoPair}=require('../javascript/resolution-advanced-plus.js');
assert.deepEqual(autoPair(1280,720,'3:2',false),[1080,720]);
assert.deepEqual(autoPair(1280,720,'4:3',false),[960,720]);
assert.deepEqual(autoPair(720,1280,'3:2',true),[720,1080]);
assert.deepEqual(autoPair(1280,720,'1:1',false),[720,720]);
assert.deepEqual(fit(...autoPair(1800,1800,'16:9',false),small,small),[2000,1128]);
assert.equal(autoPair(0,720,'16:9',false),null);
console.log('PASS: Auto uses current short-side anchor, orientation, square, and bounds');

// Regression: portrait selection must survive manual height input, even if width is temporarily larger.
ctx.handlers.reset();state.category='Auto';state.locked=false;state.vertical=true;state.autoAnchor=null;state.w.n.value='512';state.h.n.value='912';state.last=[512,912];
event(state.h,'input','256','number',1);event(state.h,'change','256','number',1);flush();sync(state);
assert.equal(state.vertical,true);assert.equal(state.autoAnchor,1);
assert.deepEqual(Array.from(ctx.handlers.target(state,'16:9')),[144,256]);
assert.deepEqual(autoPair(512,1280,'16:9',true,1),[720,1280]);
assert.deepEqual(autoPair(512,1280,'16:9',true,0),[512,512*16/9]);
assert.deepEqual(autoPair(1280,720,'16:9',false,1),[1280,720]);
console.log('PASS: portrait remains selected after crossing square; Auto anchors last edited axis');

const {ratioIconGeometry}=require('../javascript/resolution-advanced-plus.js');
for(const r of ['1:1','5:4','4:3','3:2','16:9','21:9','1.85:1','2.39:1']){const a=ratioIconGeometry(r),b=ratioIconGeometry(r.split(':').reverse().join(':'));assert.ok(Math.abs(a.width/a.height-ratio(r))<1e-10);assert.ok(Math.abs(a.width-b.height)<1e-10);assert.ok(Math.abs(a.height-b.width)<1e-10);assert.equal(Math.max(a.width,a.height),18);assert.ok(a.x>=2&&a.y>=2);}assert.equal(ratioIconGeometry('bad'),null);console.log('PASS: proportional icons, custom ratios, orientation reversal');

const {additionalRatios}=require('../javascript/resolution-advanced-plus.js');
assert.deepEqual(additionalRatios(''),[]);
assert.deepEqual(additionalRatios('1:1,9:16,1.85:1,2.39:1,1.85:1,16:10,bad'),['1.85:1','2.39:1','16:10']);
assert.deepEqual(availableCategories(BASE,rs,false,large,large,[]),['Auto']);
assert.deepEqual(availableCategories(BASE,rs,false,large,large,['SDXL','4K']),['Auto','SDXL','4K']);
console.log('PASS: separate custom ratios, duplicates, checkbox category selection');
