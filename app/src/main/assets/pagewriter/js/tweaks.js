/* Select all on Home, clearer table buttons, delete several rows/columns, select a row/column/table */
(()=>{
const sa=[...$('#more').children].find(b=>b.textContent=='Select all');if(sa){sa.remove();$('#home').append(sa)}
const panel=$('#table'),by=a=>panel.querySelector(`[data-act="${a}"]`);
const mk=(a,t)=>{const b=document.createElement('button');b.dataset.act=a;b.textContent=t;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>Table.edit(a);return b};
for(const[a,t]of Object.entries({delRow:'Delete row',delCol:'Delete column',delTable:'Delete table',valign:'Text: top / middle / bottom'})){const b=by(a);if(b)b.textContent=t}
for(const[a,t]of Object.entries({selRow:'Select row',selCol:'Select column',selTable:'Select table',unsel:'Clear selection'}))panel.append(mk(a,t));
const props=[...panel.children].find(b=>/Properties/.test(b.textContent));if(props)panel.append(props);
for(const a of['pick','selRow','selCol','selTable','unsel','rowUp','rowDown','colLeft','colRight','delRow','delCol','merge','split','wider','narrower','equal','taller','shorter','shade','border','valign','header','size','delTable'])panel.append(by(a));
const edit=Table.edit.bind(Table),cells=()=>[...ed.querySelectorAll('td.sel')];
const endPick=()=>{Table.picking=false;const p=by('pick');if(p)p.classList.remove('active');Table.clearPick()};
Table.edit=function(a){
 if(a=='unsel'){endPick();return}
 if(a=='selRow'||a=='selCol'||a=='selTable'){const td=cells()[0]||Table.cell();if(!td)return alert('আগে টেবিলের কোনো ঘরে ট্যাপ করুন');const before=cells().length;Table.clearPick();
  const t=td.closest('table'),g=Table.grid(t);let r=0,c;while((c=g[r].indexOf(td))<0)r++;
  const list=[...new Set((a=='selTable'?[...t.querySelectorAll('td')]:a=='selRow'?g[r]:g.map(x=>x[c])).filter(Boolean))];
  if(before===list.length&&before>0)return;/* same selection tapped again: switch it off */
  list.forEach(x=>x.classList.add('sel'));return}
 if((a=='delRow'||a=='delCol')&&cells().length>1){const marked=cells(),t=marked[0].closest('table'),g=Table.grid(t),idx=new Set();
  g.forEach((row,r)=>row.forEach((x,c)=>{if(marked.includes(x))idx.add(a=='delRow'?r:c)}));Table.clearPick();
  [...idx].sort((p,q)=>q-p).forEach(i=>{const g2=Table.grid(t),cell=a=='delRow'?(g2[i]||[]).find(Boolean):g2.map(x=>x[i]).find(Boolean);
   if(!cell||!cell.isConnected)return;const r=document.createRange();r.selectNodeContents(cell);Format.range=r;edit(a)});return}
 return edit(a)};
// the selection frame follows a text box while it grows
ed.addEventListener('input',()=>{if(Obj.el&&Obj.el.isConnected&&Obj.el.classList.contains('tbox'))Obj.draw()});
// tapping anywhere else, or typing, clears the selection
$('#desk').addEventListener('click',e=>{const inTable=!!e.target.closest('table');
 if(Table.picking){if(!inTable)endPick();return}
 if(cells().length)Table.clearPick()});
ed.addEventListener('keydown',()=>{if(cells().length)Table.clearPick()});
})();
