/* Table > Properties: leave a field empty to keep what is already there */
(()=>{
const F=(id,label,html)=>`<label>${label}${html}</label>`,sel=(id,list)=>`<select id="${id}">${list.map(v=>`<option value="${v[0]}">${v[1]}</option>`).join('')}</select>`,num=id=>`<input id="${id}" type="number" min="0" step="1">`,txt=id=>`<input id="${id}" class="hex" placeholder="#RRGGBB" maxlength="9">`;
const dlg=Object.assign(document.createElement('div'),{id:'tprops',hidden:true});
dlg.innerHTML=`<div class="box"><b>Table properties</b>
${F('','Apply to',sel('tpScope',[['cell','Selected cell(s)'],['row','Row'],['col','Column'],['table','Whole table']]))}
${F('','Cell color',txt('tpBg')+'<small>none = clear</small>')}${F('','Text color',txt('tpColor'))}${F('','Text size (px)',num('tpSize'))}
${F('','Text align',sel('tpAlign',[['','—'],['left','Left'],['center','Center'],['right','Right'],['justify','Justify']]))}${F('','Vertical align',sel('tpV',[['','—'],['top','Top'],['middle','Middle'],['bottom','Bottom']]))}
${F('','Padding (px)',num('tpPad'))}
<fieldset><legend>Border</legend><div class="sides"><label><input type="checkbox" id="tpT" checked>Top</label><label><input type="checkbox" id="tpR" checked>Right</label><label><input type="checkbox" id="tpB" checked>Bottom</label><label><input type="checkbox" id="tpL" checked>Left</label></div>
${F('','Style',sel('tpBS',[['','—'],['solid','Solid'],['dashed','Dashed'],['dotted','Dotted'],['double','Double'],['none','None']]))}${F('','Width (px)',num('tpBW'))}${F('','Color',txt('tpBC'))}</fieldset>
${F('','Column width (%)',num('tpCW'))}${F('','Row height (px)',num('tpRH'))}
<fieldset><legend>Whole table only</legend>${F('','Table width (%)',num('tpTW'))}${F('','Table position',sel('tpTA',[['','—'],['left','Left'],['center','Center'],['right','Right']]))}${F('','Alternate row color',txt('tpZ'))}</fieldset>
<div class="sw">${['#ffffff','#fff2b3','#d9e2f3','#c6efce','#f8cbad','#d9d9d9','#000000','#1d4e89'].map(c=>`<button data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
<div class="row"><button id="tpClose">Close</button><button id="tpGo">Apply</button></div></div>`;
document.body.append(dlg);
document.head.insertAdjacentHTML('beforeend',`<style>#tprops{position:fixed;inset:0;z-index:9;background:#000a;overflow:auto;padding:12px}#tprops[hidden]{display:none}#tprops .box{background:#fff;border-radius:10px;padding:12px;display:grid;gap:8px}
#tprops label{display:flex;justify-content:space-between;align-items:center;gap:8px}#tprops input:not([type=checkbox]),#tprops select{width:55%;height:40px;font-size:16px}#tprops fieldset{display:grid;gap:8px}#tprops .sides{display:flex;gap:10px;flex-wrap:wrap}
#tprops .sw,#tprops .row{display:flex;gap:6px}#tprops .row>button{flex:1}#tprops .sw button{width:36px;min-width:36px;flex:none;border:1px solid #888}</style>`);
let last=null;dlg.addEventListener('focusin',e=>{if(e.target.classList.contains('hex'))last=e.target});
dlg.querySelectorAll('[data-c]').forEach(b=>{b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{if(last)last.value=b.dataset.c}});
const v=id=>dlg.querySelector('#'+id).value.trim(),ok=x=>x==''||/^(none|#[0-9a-f]{3,8})$/i.test(x);
const open=Object.assign(document.createElement('button'),{textContent:'⚙ Properties',onpointerdown:e=>e.preventDefault(),onclick:()=>dlg.hidden=false});
$('#table').prepend(open);$('#tpClose').onclick=()=>dlg.hidden=true;

$('#tpGo').onclick=()=>{
 const marked=[...ed.querySelectorAll('td.sel')],td=marked[0]||Table.cell();if(!td){dlg.hidden=true;return alert('আগে টেবিলের কোনো ঘরে ট্যাপ করুন')}
 if(![v('tpBg'),v('tpColor'),v('tpBC'),v('tpZ')].every(ok))return alert('রং কোড: #RRGGBB');
 Pager.clean(ed);History.push();
 const t=td.closest('table'),rows=[...t.rows],g=Table.grid(t),W=Math.max(...g.map(x=>x.length)),scope=v('tpScope');
 let r=0,c;while((c=g[r].indexOf(td))<0)r++;
 const pos=new Map();g.forEach((row,i)=>row.forEach((x,j)=>x&&!pos.has(x)&&pos.set(x,[i,j])));
 const uniq=a=>[...new Set(a.filter(Boolean))];
 const list={cell:marked.length?marked:[td],row:uniq(g[r]),col:uniq(g.map(x=>x[c])),table:[...t.querySelectorAll('td')]}[scope];
 const side={T:['borderTop',(i,j)=>[i-1,j],'borderBottom'],B:['borderBottom',(i,j,x)=>[i+x.rowSpan,j],'borderTop'],L:['borderLeft',(i,j)=>[i,j-1],'borderRight'],R:['borderRight',(i,j,x)=>[i,j+x.colSpan],'borderLeft']};
 const bw=v('tpBW'),bs=v('tpBS'),bc=v('tpBC'),line=bs=='none'?'none':`${bw||1}px ${bs||'solid'} ${bc||'#333'}`,borderOn=bs||bw||bc;
 for(const x of list){
  if(v('tpBg'))x.style.background=v('tpBg')=='none'?'':v('tpBg');
  if(v('tpColor'))x.style.color=v('tpColor');if(v('tpSize'))x.style.fontSize=v('tpSize')+'px';
  if(v('tpAlign'))x.style.textAlign=v('tpAlign');if(v('tpV'))x.style.verticalAlign=v('tpV');if(v('tpPad'))x.style.padding=v('tpPad')+'px';
  if(borderOn){const[i,j]=pos.get(x);for(const k of 'TRBL')if(dlg.querySelector('#tp'+k).checked){const[prop,at,facing]=side[k];x.style[prop]=line;
    const[a,b]=at(i,j,x),n=g[a]&&g[a][b];if(n&&n!=x)n.style[facing]=line}}}
 if(v('tpRH')){(scope=='table'?rows:[rows[r]]).forEach(x=>x.style.height=v('tpRH')+'px')}
 if(v('tpCW')&&scope!='table'){const cols=Table.cols(t,W),now=cols.map(x=>parseFloat(x.style.width)||100/W),w=Math.min(90,Math.max(5,+v('tpCW'))),k=(100-w)/((100-now[c])||1);cols.forEach((x,i)=>x.style.width=(i==c?w:now[i]*k)+'%')}
 if(scope=='table'){
  if(v('tpTW'))t.style.width=Math.min(100,Math.max(10,+v('tpTW')))+'%';
  if(v('tpTA')){const a=v('tpTA');t.style.marginLeft=a=='left'?'0':a=='center'?'auto':'auto';t.style.marginRight=a=='right'?'0':a=='center'?'auto':'auto'}
  if(v('tpZ'))rows.forEach((tr,i)=>{if(i%2)[...tr.cells].forEach(x=>x.style.background=v('tpZ')=='none'?'':v('tpZ'))})}
 Table.clearPick();dlg.hidden=true;History.push();Pager.later()};
})();
