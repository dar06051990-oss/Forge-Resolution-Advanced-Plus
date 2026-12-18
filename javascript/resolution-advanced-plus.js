/* Forge Resolution Advanced Plus v1.1.1. Independent UI implementation.
 * Preset data adapted from ComfyUI-Empty-Latent-Advanced-Plus (MIT).
 * Original Empty Latent Advanced by ameyukisora, copyright 2025.
 */
(() => {
'use strict';
const BASE = {
 'SD 1.5': {'1:1':[512,512],'4:3':[640,480],'3:2':[768,512],'16:9':[896,512]},
 'SDXL': {'1:1':[1024,1024],'4:3':[1152,896],'3:2':[1216,832],'16:9':[1344,768],'21:9':[1536,640]},
 'HD 720p': {'1:1':[720,720],'5:4':[896,720],'4:3':[960,720],'3:2':[1080,720],'16:9':[1280,720],'21:9':[1680,720]},
 'FHD 1080p': {'1:1':[1080,1080],'5:4':[1352,1080],'4:3':[1440,1080],'3:2':[1624,1080],'16:9':[1920,1080],'21:9':[2520,1080]},
 '2K': {'1:1':[2048,2048],'5:4':[2048,1632],'4:3':[2048,1536],'3:2':[2048,1360],'16:9':[2048,1152],'21:9':[2048,880]},
 'QHD': {'1:1':[2560,2560],'4:3':[2560,1920],'3:2':[2560,1712],'16:9':[2560,1440]},
 '4K': {'1:1':[4096,4096],'5:4':[3840,3072],'4:3':[3840,2880],'3:2':[3840,2560],'16:9':[3840,2160],'21:9':[3840,1648]}
};
const RATIOS='1:1,5:4,4:3,3:2,16:9,21:9';
function ratio(s){const a=String(s).trim().split(':').map(Number);return a.length===2&&a.every(x=>Number.isFinite(x)&&x>0)?a[0]/a[1]:null;}
function additionalRatios(raw){const seen=new Set(RATIOS.split(',').map(r=>Math.max(ratio(r),1/ratio(r)).toFixed(8)));return String(raw||'').split(',').map(x=>x.trim()).filter(r=>{const n=ratio(r);if(!n||!Number.isFinite(n))return false;const key=Math.max(n,1/n).toFixed(8);if(seen.has(key))return false;seen.add(key);return true;}).slice(0,24);}
function gcd(a,b){return b?gcd(b,a%b):a;}
function multiple(a,b){return a*b/gcd(a,b);}
function aligned(x,b){return Math.max(Math.ceil(b.min/b.step)*b.step,Math.min(Math.floor(b.max/b.step)*b.step,Math.round(x/b.step)*b.step));}
function fit(w,h,bw,bh){const low=Math.max(bw.min/w,bh.min/h),high=Math.min(bw.max/w,bh.max/h);if(low>high)return null;const k=Math.max(low,Math.min(1,high));return [aligned(w*k,bw),aligned(h*k,bh)];}
function preset(table,cat,r,vertical){const group=table[cat];if(!group)return null;let p=group[r];if(!p){const n=ratio(r);if(!n)return null;const ref=group['16:9']||group['1:1']||Object.values(group)[0];if(!ref)return null;const long=Math.max(...ref);p=n>=1?[long,long/n]:[long*n,long];}return vertical?[p[1],p[0]]:p.slice();}
function autoPair(w,h,r,vertical,anchor=null){let n=ratio(r);if(!n||![w,h].every(x=>Number.isFinite(x)&&x>0))return null;if(vertical)n=1/n;if(anchor===0)return [w,w/n];if(anchor===1)return [h*n,h];return n>1?[h*n,h]:n<1?[w,w/n]:[Math.min(w,h),Math.min(w,h)];}
function target(s,r){return s.category==='Auto'?autoPair(...read(s),r,s.vertical,s.autoAnchor):preset(s.table,s.category,r,s.vertical);}
function tableWithCustom(raw){const result=Object.assign(Object.create(null),BASE);try{const data=JSON.parse(raw||'{}');if(!data||Array.isArray(data)||typeof data!=='object')return result;for(const [cat,values] of Object.entries(data).slice(0,30)){if(!cat||!values||typeof values!=='object'||Array.isArray(values))continue;const group=Object.assign(Object.create(null),result[cat]||{});for(const [r,d] of Object.entries(values).slice(0,40)){if(ratio(r)&&Array.isArray(d)&&d.length===2&&d.every(x=>Number.isFinite(x)&&x>=64&&x<=16384))group[r]=d;}if(Object.keys(group).length)result[cat]=group;}}catch(e){console.warn('[RAP] Invalid custom presets JSON',e);}return result;}
// A category is available if at least one configured ratio fits at its intended size.
function fitsPreset(p,bw,bh){return !!p&&p.every((v,i)=>{const b=i?bh:bw;const a=Math.round(v/b.step)*b.step;return v>=b.min&&v<=b.max&&a>=b.min&&a<=b.max;});}
function availableCategories(table,rs,vertical,bw,bh,configured,hide=true){const names=(Array.isArray(configured)?configured:String(configured||'').split(',')).map(x=>String(x).trim()).filter(Boolean);const all=Object.keys(table);return ['Auto',...(Array.isArray(configured)||names.length?[...new Set(names)].filter(x=>Object.hasOwn(table,x)):all).filter(c=>!hide||rs.some(r=>fitsPreset(preset(table,c,r,vertical),bw,bh)))];}
function ratioIconGeometry(label){const n=ratio(label);if(!n)return null;const w=18*Math.min(1,n),h=18*Math.min(1,1/n);return {x:(22-w)/2,y:(22-h)/2,width:w,height:h};}
if(typeof module!=='undefined'&&module.exports){module.exports={BASE,ratio,fit,preset,tableWithCustom,multiple,lockedPair,fitsPreset,availableCategories,autoPair,ratioIconGeometry,additionalRatios};return;}
const states=new Map();
// One preferred state for both generation tabs. Native preset changes and
// temporary slider limits must never overwrite the user's requested size.
function validPair(d){return Array.isArray(d)&&d.length===2&&d.every(x=>Number.isFinite(x)&&x>0&&x<=65536);}
function normalizeState(v){
 if(!v||!validPair(v.size))return null;
 const size=v.size.slice();
 return {size,category:v.category==='Auto'||Object.hasOwn(BASE,v.category)?v.category:'Auto',
 selected:ratio(v.selected)&&Number.isFinite(ratio(v.selected))?v.selected:'16:9',
 vertical:typeof v.vertical==='boolean'?v.vertical:size[0]<size[1],
 locked:v.locked===true,lockRatio:Number.isFinite(v.lockRatio)&&v.lockRatio>0?v.lockRatio:size[0]/size[1],
 autoAnchor:v.autoAnchor===0||v.autoAnchor===1?v.autoAnchor:null};
}
function loadShared(){try{return normalizeState(JSON.parse(storage('shared','state-v1')||'null'));}catch{return null;}}
let preferred=loadShared();
function remember(s,changes={}){
 const initial={size:read(s),category:s.category,selected:s.selected,vertical:s.vertical,
 locked:s.locked,lockRatio:s.lockRatio,autoAnchor:s.autoAnchor};
 const next=normalizeState({...initial,...preferred,...changes});
 if(!next)return;
 preferred=next;
 storage('shared','state-v1',JSON.stringify(next));
 // The other tab may have different maximum dimensions. It gets a fitted
 // copy, not permission to change the saved preferred size.
 for(const other of states.values())if(other!==s&&!other.nativeEdit)sync(other);
}
function samePair(a,b){return !!a&&!!b&&a.length===2&&b.length===2&&a[0]===b[0]&&a[1]===b[1];}
function restoreState(s){
 if(!preferred)return false;
 const d=fit(...preferred.size,bounds(s.w),bounds(s.h));
 if(!d)return false;
 s.category=preferred.category;s.selected=preferred.selected;s.vertical=preferred.vertical;
 s.locked=preferred.locked;s.lockRatio=preferred.lockRatio;s.autoAnchor=preferred.autoAnchor;
 if(!s.buttons.some(b=>b.dataset.ratio===s.selected))s.selected='16:9';
 const current=read(s);
 if(!samePair(current,d)){
  s.writing=true;
  try{if(current[0]!==d[0])setInput(s.w,d[0]);if(current[1]!==d[1])setInput(s.h,d[1]);}
  finally{s.writing=false;}
 }
 s.last=d;
 s.adjustment=samePair(d,preferred.size)?'':`Saved ${preferred.size[0]} × ${preferred.size[1]}; temporarily fitted to Forge limits`;
 if(s.label.title!==s.adjustment)s.label.title=s.adjustment;
 refreshCategories(s);
 const p=target(s,s.selected),a=p&&fit(...p,bounds(s.w),bounds(s.h));
 s.matches=samePair(d,a);
 draw(s);
 return true;
}
// Native explicit actions (detect image size, paste generation parameters,
// send to a tab) may legitimately supply new dimensions asynchronously.
// A normal UI preset change is not such an action.
function allowNative(s,kind='import'){
 if(!s)return;
 s.nativeEdit={kind,before:read(s),until:Date.now()+10000,changed:null,changedAt:0};
}
// JSON Builder sends native Gradio outputs and a transaction receipt.
 // Accept only its explicit Send Resolution / Send to Prompt actions,
 // not Get Resolution or ordinary Forge preset changes.
function builderKey(s){return 'fap_json_'+(s.page==='img2img'?'i2i':'t2i');}
function builderRequest(s){
 try{
  const host=root().querySelector('#'+builderKey(s)+'_editor');
  const req=JSON.parse(host?.fapJBTransfer?.()||'null');
  return req&&typeof req.id==='string'&&(req.mode==='send'||req.mode==='prompt')?req:null;
 }catch{return null;}
}
function beginBuilder(s){
 if(!s)return false;
 const req=builderRequest(s);
 if(!req||s.builderLast===req.id)return false;
 s.builderLast=req.id;
 s.editing=undefined;s.pendingCommit=null;
 s.nativeEdit={kind:'json-builder',id:req.id,mode:req.mode,until:Date.now()+16000};
 return true;
}
function builderReceipt(s){
 try{
  const field=root().querySelector('#'+builderKey(s)+'_transfer_result textarea, #'+builderKey(s)+'_transfer_result input');
  return JSON.parse(field?.value||'null');
 }catch{return null;}
}
function adoptBuilder(s,result){
 const d=[Number(result.width),Number(result.height)];
 if(result.ok!==true||!validPair(d))return false;
 s.nativeEdit=null;s.last=d;s.vertical=d[0]<d[1];s.lockRatio=d[0]/d[1];s.autoAnchor=null;s.matches=false;s.adjustment='';
 // This deliberate transfer is now the user's preferred size, so the
 // persistence feature will restore it rather than the previous size.
 remember(s,{size:d,vertical:s.vertical,lockRatio:s.lockRatio,autoAnchor:null});
 console.info('[RAP] JSON Builder resolution accepted:',s.page,d.join(' × '));
 return true;
}
function nativePending(s){
 // Fallback if the custom button click was not visible at document level.
 if(!s.nativeEdit)beginBuilder(s);
 const tx=s.nativeEdit;if(!tx)return false;
 if(tx.kind==='json-builder'){
  const result=builderReceipt(s);
  if(result?.id===tx.id&&result.mode===tx.mode){
   s.nativeEdit=null;
   if(result.ok===true)adoptBuilder(s,result);
   return false;
  }
  if(Date.now()>=tx.until){s.nativeEdit=null;return false;}
  return true;
 }
 const d=read(s),now=Date.now();
 if(tx.kind==='swap'){
  if(samePair(d,tx.before)&&now<tx.until)return true;
  s.nativeEdit=null;return false;
 }
 if(validPair(d)&&!samePair(d,tx.before)){
  if(!samePair(d,tx.changed)){tx.changed=d.slice();tx.changedAt=now;}
  if(now-tx.changedAt>=100||now>=tx.until){
   s.nativeEdit=null;s.last=d;s.lockRatio=d[0]/d[1];s.matches=false;s.adjustment='';
   remember(s,{size:d,lockRatio:s.lockRatio});return false;
  }
 }else{tx.changed=null;}
 if(now>=tx.until){s.nativeEdit=null;return false;}
 return true;
}
function swapNative(s){
 const d=preferred?.size||read(s);if(!validPair(d))return;
 allowNative(s,'swap');s.nativeEdit.until=Date.now()+3000;
 s.vertical=!s.vertical;s.autoAnchor=null;
 s.lockRatio=s.locked&&s.lockRatio>0?1/s.lockRatio:d[1]/d[0];
 remember(s,{size:[d[1],d[0]],vertical:s.vertical,autoAnchor:null,lockRatio:s.lockRatio});
 draw(s);
}
function nativeAction(e){
 const path=e.composedPath?.()||[];const ids=path.map(x=>x?.id).filter(Boolean);
 // This is the hidden Gradio bridge button already present in Preview 15.
 // Read its request synchronously before Forge sends the native response.
 if(ids.includes('fap_json_t2i_transfer')){beginBuilder(states.get('txt2img'));return;}
 if(ids.includes('fap_json_i2i_transfer')){beginBuilder(states.get('img2img'));return;}
 if(ids.includes('forge_ui_preset')||ids.includes('setting_sd_model_checkpoint')){
  for(const s of states.values())s.nativeEdit=null;
  return;
 }
 if(ids.includes('img2img_detect_image_size_btn')||ids.some(x=>/^(?:txt2img|img2img|extras)_send_to_(?:img2img|inpaint)$/.test(x))||ids.includes('img2img_tab')||ids.includes('inpaint_tab'))allowNative(states.get('img2img'));
 else if(ids.includes('txt2img_tab'))allowNative(states.get('txt2img'));
 else if(ids.includes('paste')){
  if(ids.includes('tab_txt2img'))allowNative(states.get('txt2img'));
  else if(ids.includes('tab_img2img'))allowNative(states.get('img2img'));
 }
}

function option(k,d){try{return (typeof opts!=='undefined'?opts:window.opts)?.[k]??d;}catch{return d;}}
function root(){return typeof gradioApp==='function'?gradioApp():document;}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function control(page,key){return root().querySelector('#'+page+'_'+key);}
function number(c){return c?.querySelector('input[type=number]');}
function bounds(c){const n=number(c),r=c?.querySelector('input[type=range]');const vals=(k)=>[n,r].map(e=>e?.getAttribute(k)).filter(v=>v!=null&&v!=='').map(Number).filter(Number.isFinite);const min=vals('min'),max=vals('max'),step=vals('step').filter(x=>x>0&&Number.isInteger(x));let s=step.reduce((a,b)=>multiple(a,b),1);if(s===1)s=8;return {min:min.length?Math.max(...min):64,max:max.length?Math.min(...max):4096,step:s};}
function read(s){return [Number(number(s.w)?.value),Number(number(s.h)?.value)];}
function setRaw(input,value){if(input)Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,String(value));}
function setInput(c,value){const n=number(c),r=c.querySelector('input[type=range]');if(!n)return;setRaw(n,value);setRaw(r,value);if(typeof updateInput==='function')updateInput(n);else n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));}
function storage(page,key,val){try{const k='forge-rap:'+location.pathname+':'+page+':'+key;if(val!==undefined)localStorage.setItem(k,val);return localStorage.getItem(k);}catch{return null;}}
function drawRatioButton(b,title){if(b.dataset.displayRatio===title)return;const g=ratioIconGeometry(title);const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 22 22');svg.setAttribute('class','rap-ratio-icon');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [k,v] of Object.entries(g))rect.setAttribute(k,String(v));rect.setAttribute('rx','1');rect.setAttribute('fill','none');rect.setAttribute('stroke','currentColor');rect.setAttribute('stroke-width','1.5');svg.append(rect);b.replaceChildren(svg,el('span','rap-ratio-text',title));b.dataset.displayRatio=title;}
function draw(s){refreshCategories(s);const [w,h]=read(s);const label=option('rap_show_mp',true)&&w>0&&h>0?`${w} × ${h} · ${(w*h/1e6).toFixed(2)} MP${s.adjustment?' · adjusted':''}`:'';if(s.label.textContent!==label)s.label.textContent=label;const icon=s.locked?'🔒':'🔓';if(s.lock.textContent!==icon)s.lock.textContent=icon;if(s.lock.getAttribute('aria-pressed')!==String(s.locked))s.lock.setAttribute('aria-pressed',String(s.locked));for(const b of s.buttons){const a=b.dataset.ratio;const title=s.vertical?a.split(':').reverse().join(':'):a;drawRatioButton(b,title);b.classList.toggle('rap-active',a===s.selected&&s.matches);const pressed=String(a===s.selected&&s.matches);if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);const p=target(s,a);const disabled=!p||(s.category!=='Auto'&&!fitsPreset(p,bounds(s.w),bounds(s.h)));if(b.disabled!==disabled)b.disabled=disabled;if(p){const d=fit(...p,bounds(s.w),bounds(s.h));const tip=d?`${d[0]} × ${d[1]}`: 'Unavailable';if(b.title!==tip)b.title=tip;}}}
function apply(s,w,h){s.editing=undefined;s.pendingCommit=null;const d=fit(w,h,bounds(s.w),bounds(s.h));if(!d){s.label.textContent='Resolution exceeds Forge limits';return false;}s.writing=true;try{setInput(s.w,d[0]);setInput(s.h,d[1]);s.last=d;s.lockRatio=d[0]/d[1];}finally{s.writing=false;}draw(s);s.adjustment=(Math.abs(d[0]-w)>1||Math.abs(d[1]-h)>1)?`Requested ${Math.round(w)} × ${Math.round(h)}; aligned to Forge limits`:'';s.label.title=s.adjustment;draw(s);return true;}
function choose(s,r,categoryChanged=false){if(s.category==='Auto'&&s.editing!==undefined)s.autoAnchor=s.editing;const p=target(s,r);if(!p||!s.available?.includes(s.category)||(s.category!=='Auto'&&!fitsPreset(p,bounds(s.w),bounds(s.h))))return;s.nativeEdit=null;s.selected=r;s.matches=true;if(apply(s,...p))remember(s,{size:read(s),selected:r,vertical:s.vertical,autoAnchor:s.autoAnchor,lockRatio:s.lockRatio,...(categoryChanged?{category:s.category}:{})});}
function sync(s){if(s.writing||s.dragging||s.editing!==undefined||s.pendingCommit)return;if(nativePending(s))return;if(preferred&&restoreState(s))return;const d=read(s);if(!d.every(x=>x>0&&Number.isFinite(x)))return;if(!s.last||d.some((x,i)=>x!==s.last[i])){s.last=d;s.adjustment='';s.matches=false;s.lockRatio=d[0]/d[1];const p=target(s,s.selected);if(p){const a=fit(...p,bounds(s.w),bounds(s.h));s.matches=!!a&&a.every((x,i)=>x===d[i]);}}draw(s);}
// Keep the initial locked ratio, never derive it from a rounded intermediate pair.
function lockedPair(v,i,r,bw,bh){return fit(i===0?v:v*r,i===0?v/r:v,bw,bh);}
// Numeric typing is a transaction: intermediate digits must never change the
// partner dimension or the captured ratio. Commit on change/blur/Enter.
function commitManual(s,i,v){
 if(!Number.isFinite(v)||v<=0){const prev=s.last;if(prev){s.writing=true;try{setInput(i===0?s.w:s.h,prev[i]);}finally{s.writing=false;}}return;}
 s.nativeEdit=null;
 if(s.category==='Auto')s.autoAnchor=i;
 const r=s.lockRatio,current=read(s);current[i]=v;
 const d=s.locked&&r>0?lockedPair(v,i,r,bounds(s.w),bounds(s.h)):validPair(current)?fit(...current,bounds(s.w),bounds(s.h)):null;
 if(!d)return;
 s.writing=true;try{if(!samePair(read(s),d)){setInput(s.w,d[0]);setInput(s.h,d[1]);}s.last=d;s.matches=false;s.adjustment='';if(!s.locked)s.lockRatio=d[0]/d[1];}finally{s.writing=false;}
 remember(s,{size:d,autoAnchor:s.autoAnchor,lockRatio:s.lockRatio});draw(s);
}
function queueCommit(s,i,v){
 s.editing=undefined;const token={};s.pendingCommit=token;
 queueMicrotask(()=>{if(s.pendingCommit!==token||s.abort.signal.aborted)return;try{commitManual(s,i,v);}finally{s.pendingCommit=null;}if(!s.locked)sync(s);});
}
function manual(s,e,i){
 if(s.writing||!e.isTrusted)return;
 const input=e.target,v=input.valueAsNumber;
 if(input.type==='number'){
   if(e.type==='input'){s.editing=i;s.typedValue=v;return;}
   if(e.type==='change'||e.type==='focusout'||(e.type==='keydown'&&e.key==='Enter')){
     if(e.type!=='change'&&s.editing!==i)return;
     queueCommit(s,i,s.editing===i?s.typedValue:v);
   }
   return;
 }
 if(input.type!=='range'||!Number.isFinite(v)||v<=0)return;
 if(s.category==='Auto')s.autoAnchor=i;
 s.editing=undefined;
 if(!s.locked){if(e.type==='input')s.dragging=true;if(e.type==='change'){s.dragging=false;queueCommit(s,i,v);}return;}
 if(e.type==='change'){s.dragging=false;queueCommit(s,i,v);return;}
 if(e.type!=='input')return;
 const d=lockedPair(v,i,s.lockRatio,bounds(s.w),bounds(s.h));if(!d)return;
 s.writing=true;try{const source=i===0?s.w:s.h,other=i===0?s.h:s.w;setRaw(number(source),v);if(Number(number(other).value)!==d[1-i])setInput(other,d[1-i]);s.last=[i===0?v:d[0],i===0?d[1]:v];s.matches=false;s.adjustment='';}finally{s.writing=false;}draw(s);
}
function refreshCategories(s){
 if(!s.menu||!s.buttons.length)return;
 const bw=bounds(s.w),bh=bounds(s.h),rs=s.buttons.map(b=>b.dataset.ratio),hide=true;
 const available=availableCategories(s.table,rs,s.vertical,bw,bh,option('rap_visible_categories',Object.keys(BASE)),hide);
 s.available=available;
 if(!available.includes(s.category)){s.category=available[0]||'Auto';s.matches=false;}
 if(s.trigger.textContent!==(s.category||'—'))s.trigger.textContent=s.category||'—';
 s.trigger.disabled=!available.length;
 const key=JSON.stringify(available);
 if(s.menuKey!==key){s.menuKey=key;s.menu.replaceChildren();for(const c of available){const b=el('button','rap-option',c);b.type='button';b.setAttribute('role','option');b.addEventListener('click',()=>{s.category=c;s.closeMenu();s.nativeEdit=null;if(c==='Auto'){s.autoAnchor=null;s.matches=false;remember(s,{category:c,autoAnchor:null});draw(s);s.trigger.focus();return;}const r=rs.find(r=>r===s.selected&&(!hide||fitsPreset(preset(s.table,c,r,s.vertical),bounds(s.w),bounds(s.h))))||rs.find(r=>!hide||fitsPreset(preset(s.table,c,r,s.vertical),bounds(s.w),bounds(s.h)));if(r)choose(s,r,true);draw(s);s.trigger.focus();});s.menu.append(b);}}
 for(const b of s.menu.children){const v=String(b.textContent===s.category);if(b.getAttribute('aria-selected')!==v)b.setAttribute('aria-selected',v);}
}
function categoryPicker(s){const wrap=el('div','rap-picker');const trigger=s.trigger=el('button','rap-category',s.category);trigger.type='button';trigger.title='Resolution category';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');const menu=s.menu=el('div','rap-menu');menu.hidden=true;menu.setAttribute('role','listbox');const close=s.closeMenu=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');};trigger.addEventListener('click',()=>{refreshCategories(s);if(!s.available.length)return;const color=getComputedStyle(trigger).color;const rgb=color.match(/[\d.]+/g);const lightText=rgb&&rgb.length>=3&&(.2126*Number(rgb[0])+.7152*Number(rgb[1])+.0722*Number(rgb[2]))>145;menu.style.backgroundColor=lightText?'#171b26':'#f3f4f6';menu.hidden=!menu.hidden;trigger.setAttribute('aria-expanded',String(!menu.hidden));});document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(wrap))close();},{signal:s.abort.signal});wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){close();trigger.focus();}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();refreshCategories(s);if(!s.available.length)return;menu.hidden=false;trigger.setAttribute('aria-expanded','true');const a=[...menu.children],i=a.indexOf(root().activeElement||document.activeElement);a[(i+(e.key==='ArrowDown'?1:-1)+a.length)%a.length]?.focus();}});wrap.append(trigger,menu);return wrap;}
function mount(page){const w=control(page,'width'),h=control(page,'height'),side=control(page,'dimensions_row'),seed=control(page,'seed_row'),col=control(page,'column_size');if(!number(w)||!number(h)||!side||!col)return;let old=states.get(page);if(old&&old.w===w&&old.h===h&&old.sideBox.isConnected&&old.panel.isConnected){if(seed&&old.panel.previousElementSibling!==seed)seed.after(old.panel);if(!preferred&&validPair(read(old)))remember(old);sync(old);return;}if(old){old.abort.abort();old.sideBox.remove();old.panel.remove();}const table=BASE;let category=storage(page,'category')||'Auto';if(category!=='Auto'&&!Object.hasOwn(table,category))category='Auto';const current=[Number(number(w).value),Number(number(h).value)];const s={page,w,h,table,category,selected:storage(page,'ratio')||'16:9',vertical:current[0]<current[1],autoAnchor:null,locked:false,lockRatio:current[0]/current[1],last:current,writing:false,matches:false,buttons:[],abort:new AbortController()};states.set(page,s);const sideBox=s.sideBox=el('div','rap-side');sideBox.append(categoryPicker(s));side.prepend(sideBox);const panel=s.panel=el('div','rap-panel');const row=el('div','rap-ratios');const lock=s.lock=el('button','rap-btn rap-lock');lock.type='button';lock.title='Lock current width/height ratio';lock.addEventListener('click',()=>{s.editing=undefined;s.pendingCommit=null;s.locked=!s.locked;const d=read(s);s.lockRatio=d[0]/d[1];remember(s,{locked:s.locked,lockRatio:s.lockRatio});draw(s);});row.append(lock);function addButtons(parent,rs){for(const a of rs){const b=el('button','rap-btn',a);b.type='button';b.dataset.ratio=a;b.addEventListener('click',()=>choose(s,a));parent.append(b);s.buttons.push(b);}}addButtons(row,RATIOS.split(','));panel.append(row);const extra=additionalRatios(option('rap_ratios',''));if(extra.length){const extraRow=el('div','rap-ratios rap-extra-ratios');addButtons(extraRow,extra);panel.append(extraRow);}if(!s.buttons.some(b=>b.dataset.ratio===s.selected))s.selected='16:9';s.label=el('div','rap-info');panel.append(s.label);const seedAnchor=seed;const anchor=seedAnchor&&seedAnchor!==document.body?seedAnchor:col.parentElement;anchor.after(panel);for(const [i,c] of [w,h].entries()){
 for(const type of ['input','change','focusout','keydown'])c.addEventListener(type,e=>{if(e.target.matches?.('input[type=range],input[type=number]'))manual(s,e,i);},{capture:true,signal:s.abort.signal});
 c.addEventListener('pointerdown',e=>{if(e.target.type==='range'){s.dragging=true;s.editing=undefined;}},{signal:s.abort.signal});
}document.addEventListener('pointerup',()=>{s.dragging=false;},{signal:s.abort.signal});document.addEventListener('pointercancel',()=>{s.dragging=false;},{signal:s.abort.signal});const nativeSwap=control(page,'res_switch_btn');nativeSwap?.addEventListener('click',()=>swapNative(s),{capture:true,signal:s.abort.signal});const generate=control(page,'generate');generate?.addEventListener('click',()=>sync(s),{capture:true,signal:s.abort.signal});if(!preferred&&validPair(read(s)))remember(s);sync(s);console.info('[RAP] Mounted',page);}
let queued=false;function refresh(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(!option('rap_enabled',true))return;for(const p of ['txt2img','img2img'])try{mount(p);}catch(e){console.warn('[RAP]',p,e);}});}
document.addEventListener('click',nativeAction,true);
if(typeof onUiUpdate==='function')onUiUpdate(refresh);if(typeof onOptionsAvailable==='function')onOptionsAvailable(refresh);setInterval(refresh,750);refresh();
})();
