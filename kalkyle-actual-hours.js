import {readCsv} from './kalkyle-prices.js?v=20261217-kalkyle2';
import {validateTimeCatalog} from './kalkyle-time.js?v=20261217-kalkyle2';

export const actualHoursKey='rigor-actual-hours-v1';
const rowKey=r=>r.taskKey||'';
const idPart=s=>typeof s==='string'&&s.length>0&&s.length<=200&&s!=='__proto__'&&s!=='constructor'&&s!=='prototype';
const finite=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
const textOk=s=>typeof s==='string'&&s.trim().length>0&&s.length<=300;
const decimal=s=>/^\d+(?:[.,]\d+)?$/.test(s)?Number(s.replace(',','.')):NaN;

export function reviewActualEntry(row,{hours,quantity,source},previous){
 if(!row?.enabled||row.materialOnly||!idPart(row.id)||!rowKey(row))throw Error('Velg en aktiv arbeidsoppgave med oppgavenøkkel.');
 if(!finite(hours,1e6)||!finite(quantity,1e6)||quantity<=0||!textOk(source))throw Error('Oppgi utførte timer, positiv utført mengde og kilde.');
 const sameTask=previous&&previous.taskKey===rowKey(row)&&previous.unit===row.unit;
 const planned=sameTask?previous.planned:!row.requiresTime&&row.quantity>0&&finite(row.quantity*row.hours*row.factor,1e6)?row.quantity*row.hours*row.factor:null;
 const plannedQuantity=sameTask?previous.plannedQuantity??null:planned!==null?row.quantity:null;
 return {taskKey:rowKey(row),name:row.name,unit:row.unit,hours,quantity,source:source.trim(),planned,plannedQuantity,recordedAt:new Date().toISOString()};
}

export function plannedForActual(entry){return Number.isFinite(entry?.planned)&&Number.isFinite(entry.plannedQuantity)&&entry.plannedQuantity>0?entry.planned*entry.quantity/entry.plannedQuantity:null;}

export function importActualHours(csv,rows,current={}){
 const [head,...data]=readCsv(csv);
 const labels=['post_id','timer','utfort_mengde','kilde'];
 if(head.length!==4||labels.some(k=>!head.includes(k))||data.length>500)throw Error('Bruk CSV-malen for utførte timer (maks. 500 poster).');
 const seen=new Set(),result={...current};
 const byId=new Map(rows.map(r=>[r.id,r]));
 for(const raw of data){
  if(raw.length!==4)throw Error('Ugyldig antall felt i CSV.');
  const read=k=>raw[head.indexOf(k)],id=read('post_id');
  if(seen.has(id)||!byId.has(id))throw Error('Duplisert eller ukjent post-ID i CSV.');
  seen.add(id);result[id]=reviewActualEntry(byId.get(id),{hours:decimal(read('timer')),quantity:decimal(read('utfort_mengde')),source:read('kilde')},Object.hasOwn(current,id)?current[id]:null);
 }
 return result;
}

export function referenceFromEntry(entry,{hoursPerUnit,source}){
 if(!entry||!finite(hoursPerUnit,10000)||!textOk(source))throw Error('Kontroller grunntid og kilde før lagring.');
 return validateTimeCatalog([{key:entry.taskKey,name:entry.name,unit:entry.unit,hours:hoursPerUnit,factor:null,source:source.trim()}])[0];
}

const element=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const button=(label,callback)=>{const n=element('button',label);n.type='button';n.className='secondary';n.onclick=callback;return n};
const label=(text,input)=>{const n=element('label',text);n.append(input);return n};
const fmt=n=>Number.isFinite(n)?new Intl.NumberFormat('nb-NO',{maximumFractionDigits:4}).format(n):'mangler';
function input(name,type,value=''){
 const e=element('input');e.type=type;e.value=value;e.setAttribute('aria-label',name);
 if(type==='number'){e.step='any';e.min='0';e.max='1000000';}else e.maxLength=300;
 return label(name,e);
}
export function setupActualHours({anchor,storage,getState,downloadCsv,adoptCatalog}){
 const panel=element('details'),summary=element('summary','Utførte timer og eget grunntidsbibliotek'),body=element('div'),status=element('p');
 status.setAttribute('role','status');panel.id='actual-hours';panel.append(summary,body,status);anchor.after(panel);
 const read=()=>{
  const raw=storage.getItem(actualHoursKey);if(!raw)return {version:1,projects:{},catalog:[]};
  const data=JSON.parse(raw);
  if(data?.version!==1||!data.projects||Array.isArray(data.projects)||typeof data.projects!=='object')throw Error('Timegrunnlaget kunne ikke leses. Ingen data er endret.');
  validateTimeCatalog(data.catalog);return data;
 };
 const persist=d=>storage.setItem(actualHoursKey,JSON.stringify(d));
 const feedback=(message)=>{status.textContent=message;};
 function safe(fn){try{fn()}catch(error){feedback(error.message||'Kunne ikke lagre timegrunnlaget.');}}
 function render(){
  body.replaceChildren();
  const project=getState().project;
  if(!project){body.append(element('p','Opprett eller åpne et prosjekt først.'));return;}
  safe(()=>{
   const state=read(), entries=Object.hasOwn(state.projects,project.id)?state.projects[project.id]:{},taskRows=getState().rows.filter(r=>r.enabled&&!r.materialOnly&&idPart(r.id)&&rowKey(r));
   body.append(element('p','Registrer faktisk utført mengde og personarbeidstimer. Planen låses ved første registrering og justeres lineært til faktisk utført mengde før sammenligning. Sammenlign bare like arbeidsomfang. Data og bibliotek lagres på denne kontoen i nettleseren.'));
   body.append(button('Last ned CSV-mal for utførte timer',()=>downloadCsv([['post_id','timer','utfort_mengde','kilde'],...taskRows.map(r=>[r.id,'','',''])],'rigor-utforte-timer-mal.csv')));
   const upload=element('input');upload.type='file';upload.accept='.csv,text/csv';
   upload.onchange=async()=>{
    const f=upload.files[0];if(!f)return;
    try{
     if(f.size>2e6)throw Error('CSV-filen er for stor (maks. 2 MB).');
     const data=await f.text(),live=getState();
     if(live.project?.id!==project.id)throw Error('Prosjektet er byttet. Importer på nytt.');
     const next=read();next.projects[project.id]=importActualHours(data,live.rows,next.projects[project.id]||{});persist(next);render();feedback('Utførte timer importert.');
    }catch(error){feedback(error.message);}
    finally{upload.value='';}
   };
   body.append(label('Importer utførte timer (CSV)',upload));
   const selection=element('select'),placeholder=element('option','Velg arbeidsoppgave');placeholder.value='';selection.append(placeholder);
   for(const r of taskRows){const o=element('option',r.name+' · '+fmt(r.quantity)+' '+r.unit+' · '+r.id);o.value=r.id;selection.append(o);}
   body.append(label('Arbeidsoppgave',selection));
   const fields=element('div');body.append(fields);
   selection.onchange=()=>{
    fields.replaceChildren();
    const row=taskRows.find(r=>r.id===selection.value);if(!row)return;
    const previous=Object.hasOwn(entries,row.id)?entries[row.id]:null;
    const a=input('Utførte timer','number',previous?.hours??''), q=input('Utført mengde ('+row.unit+')','number',previous?.quantity??row.quantity),s=input('Kilde (timeliste eller referanse)','text',previous?.source??'');
    fields.append(a,q,s,button('Lagre utførte timer',()=>safe(()=>{
     const live=getState();
     if(live.project?.id!==project.id)throw Error('Prosjektet er byttet.');
     const next=read(),records=next.projects[project.id]||{};
     const readNumber=e=>e.querySelector('input').valueAsNumber;
     next.projects[project.id]={...records,[row.id]:reviewActualEntry(live.rows.find(r=>r.id===row.id),{hours:readNumber(a),quantity:readNumber(q),source:s.querySelector('input').value},records[row.id])};persist(next);render();feedback('Utførte timer lagret.');
    })));
   };
   const active=taskRows.filter(r=>Object.hasOwn(entries,r.id)&&entries[r.id].taskKey===rowKey(r)&&entries[r.id].unit===r.unit);
   if(active.length){
    const comparable=active.map(r=>({...entries[r.id],planned:plannedForActual(entries[r.id])})).filter(e=>Number.isFinite(e.planned));
    const sum=key=>comparable.reduce((s,e)=>s+e[key],0);
    body.append(element('h3','Plan mot faktisk'),element('p',fmt(sum('planned'))+' t mengdejustert plan · '+fmt(sum('hours'))+' t utført · '+fmt(sum('hours')-sum('planned'))+' t avvik for '+comparable.length+' av '+active.length+' registrerte oppgaver.'));
    for(const row of active){
     const entry=entries[row.id],detail=element('details'),plan=plannedForActual(entry);
     detail.append(element('summary',row.name+': '+fmt(entry.hours)+' t faktisk / '+fmt(plan)+' t planlagt'+(plan===null?'':' (utført mengde) · '+fmt(entry.hours-plan)+' t avvik')));
     detail.append(element('p',fmt(entry.quantity)+' '+entry.unit+' utført. Kilde: '+entry.source+'. Observert: '+fmt(entry.hours/entry.quantity)+' t/'+entry.unit+'.'));
     const rate=input('Kontrollert grunntid (t/'+entry.unit+')','number',entry.hours/entry.quantity);
     const source=input('Kilde for grunntiden','text',('Utført prosjekt '+project.name+': '+entry.source).slice(0,300));
     detail.append(element('p','Det observerte tallet er ikke en norm. Juster grunntiden dersom tilkomst, vanskelighetsgrad eller omfang ikke er representativt.'),rate,source,button('Godkjenn og lagre i eget bibliotek',()=>safe(()=>{
      const live=getState();
      if(live.project?.id!==project.id)throw Error('Prosjektet er byttet.');
      const next=read(),latest=next.projects[project.id]?.[row.id];
      if(!latest||latest.recordedAt!==entry.recordedAt)throw Error('Observasjonen er endret. Åpne verktøyet på nytt.');
      const record=referenceFromEntry(entry,{hoursPerUnit:rate.querySelector('input').valueAsNumber,source:source.querySelector('input').value});
      const old=next.catalog.find(x=>x.key===record.key&&x.unit===record.unit);
      if(old&&!window.confirm('Erstatt eksisterende bibliotekstid for denne oppgaven?'))return;
      next.catalog=validateTimeCatalog([...next.catalog.filter(x=>x!==old),record]);persist(next);render();feedback('Kontrollert grunntid lagret i biblioteket. Kalkylen er ikke endret.');
     })));body.append(detail);
    }
   }
   if(state.catalog.length){
    body.append(element('h3','Eget grunntidsbibliotek'));
    const available=element('ul');
    for(const entry of state.catalog){
     const li=element('li',entry.name+' · '+fmt(entry.hours)+' t/'+entry.unit+' · '+entry.source+' ');
     li.append(button('Bruk i dette prosjektet',()=>safe(()=>{
      if(getState().project?.id!==project.id)throw Error('Prosjektet er byttet.');
      adoptCatalog([entry]);feedback('Grunntiden brukes i prosjektet. Manuelle tider er beholdt.');
     })));available.append(li);
    }
    body.append(available,button('Eksporter bibliotek (CSV)',()=>downloadCsv([['oppgavenokkel','oppgave','enhet','timer_per_enhet','tidsfaktor','kilde'],...state.catalog.map(r=>[r.key,r.name,r.unit,r.hours,'',r.source])],'rigor-eget-grunntidsbibliotek.csv')));
   }
  });
 }
 panel.ontoggle=()=>{if(panel.open){feedback('');render();}};
 return {refresh:()=>{if(panel.open){feedback('');render();}}};
}
