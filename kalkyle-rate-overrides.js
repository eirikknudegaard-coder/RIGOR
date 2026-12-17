export const overrideFields={hourlyCost:{label:'Timekostnad før påslag (kr/t)',max:100000},laborMarkup:{label:'Arbeidspåslag (%)',max:1000},materialMarkup:{label:'Materialpåslag (%)',max:1000}};

export function validRateOverrides(value){
 return value===undefined||Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,n])=>Object.hasOwn(overrideFields,key)&&Number.isFinite(n)&&n>=0&&n<=overrideFields[key].max));
}
export function rowRates(row,rates,projectHourly){
 const override=row.rateOverrides;
 if(!validRateOverrides(override))throw Error('Ugyldige overstyrte satser på oppgaven.');
 const hourlyCost=override?.hourlyCost??projectHourly,laborMarkup=override?.laborMarkup??rates.laborMarkup,materialMarkup=override?.materialMarkup??rates.materialMarkup;
 return {hourlyCost,laborMarkup,materialMarkup,hourlySale:hourlyCost*(1+laborMarkup/100)};
}

export function editRateOverrides(rows,defaults,onSave){
 const dialog=document.createElement('dialog'),form=document.createElement('form');
 const heading=document.createElement('h2');heading.id='rate-override-title';heading.textContent=rows.length===1?'Satser: '+rows[0].name:'Satser for valgte oppgaver';
 dialog.id='rate-override-dialog';dialog.setAttribute('aria-labelledby',heading.id);
 const help=document.createElement('p');help.textContent='Tomt felt bruker prosjektets sats. På elementnivå erstattes overstyringene for alle valgte oppgaver i elementet.';
 form.append(heading,help);
 const fields=[];
 for(const [key,field] of Object.entries(overrideFields)){
  const label=document.createElement('label');label.textContent=field.label;
  const input=document.createElement('input');input.type='number';input.min='0';input.max=String(field.max);input.step='any';input.placeholder=String(Math.round(defaults[key]*100)/100);
  if(rows.length===1)input.value=rows[0].rateOverrides?.[key]??'';
  label.append(input);form.append(label);fields.push([key,input]);
 }
 const button=(label,type='button')=>{const b=document.createElement('button');b.type=type;b.textContent=label;return b;};
 const cancel=button('Avbryt'),reset=button('Bruk prosjektsatser'),save=button('Lagre satser','submit');
 const actions=document.createElement('div');actions.append(cancel,reset,save);form.append(actions);
 cancel.onclick=()=>dialog.close();
 const apply=override=>{onSave(override);dialog.close();};
 reset.onclick=()=>apply({});
 form.onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(fields.filter(([,input])=>input.value!=='').map(([key,input])=>[key,input.valueAsNumber]));if(validRateOverrides(values))apply(values);};
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.append(form);document.body.append(dialog);dialog.showModal();
}
