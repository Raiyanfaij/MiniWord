const Table={
 picking:false,first:null,
 cell(){let n=Format.range&&Format.range.startContainer;n=n&&(n.nodeType==1?n:n.parentNode);return n&&n.closest('#editor td')},
 insert(){const r=+prompt('Rows',3),c=+prompt('Columns',3);if(!(r>0&&c>0&&r<=200&&c<=20))return;
  Format.cmd('insertHTML',`<table><tbody>${('<tr>'+'<td><br></td>'.repeat(c)+'</tr>').repeat(r)}</tbody></table><p><br></p>`)},
 grid(t){const g=[];[...t.rows].forEach((tr,r)=>{g[r]=g[r]||[];let c=0;for(const td of tr.cells){while(g[r][c])c++;
   for(let i=0;i<td.rowSpan;i++)for(let j=0;j<td.colSpan;j++)(g[r+i]=g[r+i]||[])[c+j]=td;c+=td.colSpan}});g.length=t.rows.length;return g},
 make(){const d=document.createElement('td');d.innerHTML='<br>';return d},
 // put a cell into row r so that it lands at column c
 place(tr,row,c,cell){tr.insertBefore(cell,row.slice(c).find(x=>x&&x.parentNode==tr)||null)},
 cols(t,w){let g=t.querySelector('colgroup');if(!g){g=document.createElement('colgroup');t.prepend(g)}
  while(g.children.length<w)g.append(document.createElement('col'));while(g.children.length>w)g.lastChild.remove();return[...g.children]},
 clearPick(){ed.querySelectorAll('td.sel').forEach(x=>x.classList.remove('sel'));this.first=null},
 tap(td){if(!this.picking)return;if(!this.first||this.first.closest('table')!=td.closest('table')){this.clearPick();this.first=td;td.classList.add('sel');return}
  const g=this.grid(td.closest('table')),at=x=>{const p=[];g.forEach((row,r)=>row.forEach((v,c)=>{if(v==x)p.push([r,c])}));return p};
  let pts=[...at(this.first),...at(td)],set,size;
  do{size=pts.length;const rs=pts.map(p=>p[0]),cs=pts.map(p=>p[1]);set=new Set();
   for(let r=Math.min(...rs);r<=Math.max(...rs);r++)for(let c=Math.min(...cs);c<=Math.max(...cs);c++)if(g[r][c])set.add(g[r][c]);
   pts=[...set].flatMap(at)}while(pts.length!=size);
  set.forEach(x=>x.classList.add('sel'))},
 edit(a){const marked=[...ed.querySelectorAll('td.sel')];
  if(a=='pick'){this.picking=!this.picking;this.clearPick();document.querySelector('[data-act=pick]').classList.toggle('active',this.picking);if(this.picking)ed.blur();return}
  const td=marked[0]||this.cell();if(!td)return alert('আগে টেবিলের কোনো ঘরে ট্যাপ করুন');
  Pager.clean(ed);History.push();
  const t=td.closest('table'),rows=[...t.rows],g=this.grid(t),W=Math.max(...g.map(x=>x.length)),H=rows.length,list=marked.length?marked:[td];
  let r=0,c=-1;while((c=g[r].indexOf(td))<0)r++;
  if(a=='rowUp'||a=='rowDown'){const k=a=='rowUp'?r:r+td.rowSpan,tr=document.createElement('tr'),grown=new Set();
   for(let i=0;i<W;i++){const above=k>0&&k<H&&g[k-1][i];if(above&&above==g[k][i]){if(!grown.has(above)){above.rowSpan++;grown.add(above)}}else tr.append(this.make())}
   k<H?rows[k].before(tr):rows[H-1].after(tr)}
  if(a=='colLeft'||a=='colRight'){const k=a=='colLeft'?c:c+td.colSpan,grown=new Set();
   rows.forEach((tr,i)=>{const left=k>0&&k<W&&g[i][k-1];if(left&&left==g[i][k]){if(!grown.has(left)){left.colSpan++;grown.add(left)}}else this.place(tr,g[i],k,this.make())});
   t.querySelector('colgroup')?.remove()}
  if(a=='delRow'){new Set(g[r]).forEach(x=>{if(!x)return;if(x.rowSpan>1){const own=x.parentNode==rows[r];x.rowSpan--;if(own&&rows[r+1])this.place(rows[r+1],g[r+1],g[r].indexOf(x)+x.colSpan,x)}});rows[r].remove()}
  if(a=='delCol'){new Set(g.map(x=>x[c])).forEach(x=>{if(x)x.colSpan>1?x.colSpan--:x.remove()});t.querySelector('colgroup')?.remove()}
  if(a=='merge'){if(list.length<2)return alert('“Select cells” চালু করে প্রথম ও শেষ ঘরে ট্যাপ করুন');
   const pts=[];g.forEach((row,i)=>row.forEach((x,j)=>{if(list.includes(x))pts.push([i,j])}));
   const rs=pts.map(p=>p[0]),cs=pts.map(p=>p[1]),keep=g[Math.min(...rs)][Math.min(...cs)];
   const html=list.map(x=>x.innerHTML).filter(h=>h&&h!='<br>').join('<br>');
   list.forEach(x=>x!=keep&&x.remove());keep.innerHTML=html||'<br>';
   keep.colSpan=Math.max(...cs)-Math.min(...cs)+1;keep.rowSpan=Math.max(...rs)-Math.min(...rs)+1}
  if(a=='split'){const w=td.colSpan,h=td.rowSpan;if(w*h==1)return alert('শুধু মার্জ করা ঘর ভাগ করা যায়');
   td.colSpan=td.rowSpan=1;for(let i=0;i<h;i++)for(let j=w-1;j>=0;j--)if(i||j)this.place(rows[r+i],g[r+i],c+w,this.make())}
  if(a=='wider'||a=='narrower'){const col=this.cols(t,W),now=col.map(x=>parseFloat(x.style.width)||100/W);
   const v=Math.min(90,Math.max(5,now[c]+(a=='wider'?5:-5))),k=(100-v)/(100-now[c]||1);
   col.forEach((x,i)=>x.style.width=(i==c?v:now[i]*k)+'%')}
  if(a=='equal')this.cols(t,W).forEach(x=>x.style.width=100/W+'%');
  if(a=='taller'||a=='shorter'){const tr=td.parentNode;tr.style.height=Math.max(20,tr.offsetHeight+(a=='taller'?10:-10))+'px'}
  if(a=='shade'){const v=prompt('ঘরের রং (#RRGGBB, ফাঁকা দিলে রং থাকবে না)','#fff2b3');if(v!==null)list.forEach(x=>x.style.background=v)}
  if(a=='border'){const off=td.style.borderStyle!='none';t.querySelectorAll('td').forEach(x=>x.style.border=off?'none':'')}
  if(a=='valign'){const v={'':'middle',middle:'bottom',bottom:''}[td.style.verticalAlign];list.forEach(x=>x.style.verticalAlign=v)}
  if(a=='header')[...rows[0].cells].forEach(x=>{const on=!x.style.fontWeight;x.style.fontWeight=on?'700':'';x.style.background=on?'#d9e2f3':'';x.style.textAlign=on?'center':''});
  if(a=='size'){const v={'':'75%','75%':'50%','50%':''}[t.style.width]??'';t.style.width=v;t.style.marginLeft=t.style.marginRight=v?'auto':''}
  if(a=='delTable'||!t.querySelector('td'))t.remove();
  this.clearPick();History.push();Pager.later()}
};
(()=>{ // table tab, built here so this file is all that changes
 document.querySelectorAll('#insert [data-act$=Row],#insert [data-act$=Col],#insert [data-act=delTable]').forEach(b=>b.remove());
 const items={pick:'Select cells',merge:'Merge',split:'Split',rowUp:'Row ↑',rowDown:'Row ↓',colLeft:'Col ←',colRight:'Col →',delRow:'− Row',delCol:'− Col',wider:'Wider',narrower:'Narrower',equal:'Equal cols',taller:'Taller',shorter:'Shorter',shade:'Cell color',border:'Borders',valign:'V-align',header:'Header row',size:'Table width',delTable:'Delete table'};
 document.querySelector('nav').insertAdjacentHTML('beforebegin','<div class="panel" id="table">'+Object.entries(items).map(([k,v])=>`<button data-act="${k}">${v}</button>`).join('')+'</div>');
 document.querySelector('[data-tab=insert]').insertAdjacentHTML('afterend','<button data-tab="table">Table</button>');
 document.head.insertAdjacentHTML('beforeend','<style>@media screen{#editor td.sel{box-shadow:inset 0 0 0 99px #1d4e8933}}</style>');
 ed.addEventListener('click',e=>{const td=e.target.closest('td');if(td)Table.tap(td)});
})();
