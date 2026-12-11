import {finaleConfig as cfg} from './config.js'
const key='digital-christmas.wishes.v6'
const units=s=>/^[\x20-\x7e]+$/.test(s)?1:2
const clusters=s=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s),p=>p.segment):Array.from(s)
export function fitInput(value,limit){
 let text='',count=0
 for(const c of clusters(String(value).replace(/[\r\n\t]/g,' '))){const n=units(c);if(n+count>limit)break;text+=c;count+=n}
 return {text,count}
}
const cleanSize=n=>Number.isFinite(+n)?Math.min(130,Math.max(65,+n)):100
function validated(o){return {name:fitInput(o.name??'',cfg.nameLimit).text.trim()||cfg.defaults.name,wish:fitInput(o.wish??'',cfg.wishLimit).text.trim()||cfg.defaults.wish,nameSize:cleanSize(o.nameSize??100),wishSize:cleanSize(o.wishSize??100)}}
export const wishes={visible:true,...cfg.defaults}
try{const saved=JSON.parse(localStorage.getItem(key))||{};Object.assign(wishes,validated(saved),{visible:saved.visible!==false})}catch{}
export function wishControls(){
 const f=document.querySelector('#wishes'),fields=f.elements
 function update(k,truncate=true){const field=fields.namedItem(k),limit=cfg[k+'Limit'],v=fitInput(field.value,limit);if(truncate)field.value=v.text;document.querySelector('#'+k+'Count').textContent=v.count+' / '+limit}
 function sync(o){fields.visible.checked=o.visible!==false;for(const k of ['name','wish']){fields.namedItem(k).value=o[k];update(k);let size=fields.namedItem(k+'Size');size.value=o[k+'Size'];size.nextElementSibling.textContent=size.value+'%'}}
 let original={...wishes},saved=false
 function live(){if(f.matches(':popover-open')&&!composing.size)Object.assign(wishes,validated(Object.fromEntries(new FormData(f))))}
 fields.visible.onchange=()=>{wishes.visible=original.visible=fields.visible.checked;try{localStorage.setItem(key,JSON.stringify({...original,visible:wishes.visible}))}catch{}}
 const composing=new Set()
 for(const k of ['name','wish']){let el=fields.namedItem(k);el.oncompositionstart=()=>composing.add(k);el.oncompositionend=()=>{composing.delete(k);update(k);live()};el.oninput=()=>{update(k,!composing.has(k));live()};let range=fields.namedItem(k+'Size');range.oninput=()=>{range.nextElementSibling.textContent=range.value+'%';live()}}
 f.addEventListener('beforetoggle',e=>{if(e.newState==='open'){original={...wishes};saved=false;sync(wishes)}else if(!saved)Object.assign(wishes,original)})
 f.onsubmit=e=>{e.preventDefault();if(composing.size)return;Object.assign(wishes,validated(Object.fromEntries(new FormData(f))));try{localStorage.setItem(key,JSON.stringify(wishes))}catch{}saved=true;f.hidePopover()}
 document.querySelector('#defaultWish').onclick=()=>{sync({...cfg.defaults,visible:wishes.visible});live()}
 sync(wishes)
}
