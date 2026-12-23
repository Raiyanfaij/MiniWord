/* Page border: many designs, colour, thickness and distance from the page edge */
(()=>{
const motifs={
 diamond:(x,y)=>`<path d="M${x} ${y-11}L${x+11} ${y}L${x} ${y+11}L${x-11} ${y}Z"/>`,
 beads:(x,y)=>`<circle cx="${x}" cy="${y}" r="8"/>`,
 stars:(x,y)=>{const p=[];for(let i=0;i<10;i++){const r=i%2?5.5:12,a=Math.PI*i/5-Math.PI/2;p.push((x+r*Math.cos(a)).toFixed(1)+','+(y+r*Math.sin(a)).toFixed(1))}return`<polygon points="${p.join(' ')}"/>`},
 octagram:(x,y)=>`<g fill="none" stroke-width="2.4"><rect x="${x-9}" y="${y-9}" width="18" height="18"/><rect x="${x-9}" y="${y-9}" width="18" height="18" transform="rotate(45 ${x} ${y})"/></g>`,
 triangles:(x,y)=>`<path d="M${x-10} ${y+9}L${x} ${y-10}L${x+10} ${y+9}Z"/>`,
 waves:(x,y)=>`<path d="M${x-14} ${y}Q${x-7} ${y-12} ${x} ${y}T${x+14} ${y}" fill="none" stroke-width="3"/>`};
const ornament=(m,c)=>(w)=>{const parts=[[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]].map(([i,j])=>motifs[m](i*30+15,j*30+15)).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90" width="90" height="90" fill="${c}" stroke="${c}">${parts}</svg>`;
 return`border:${8+w*3}px solid transparent;border-image:url("data:image/svg+xml,${encodeURIComponent(svg)}") 30 round`};
const D={
 solid:['Line',(w,c)=>`border:${w}px solid ${c}`],thick:['Thick',(w,c)=>`border:${w*3}px solid ${c}`],double:['Double',(w,c)=>`border:${w*3}px double ${c}`],
 triple:['Triple',(w,c)=>`border:${w}px solid ${c};outline:${w}px solid ${c};outline-offset:${-w*4}px`],dashed:['Dashed',(w,c)=>`border:${w*2}px dashed ${c}`],dotted:['Dotted',(w,c)=>`border:${w*2}px dotted ${c}`],
 groove:['Groove',(w,c)=>`border:${w*3}px groove ${c}`],ridge:['Ridge',(w,c)=>`border:${w*3}px ridge ${c}`],rounded:['Rounded',(w,c)=>`border:${w}px solid ${c};border-radius:22px`],
 shadow:['Shadow',(w,c)=>`border:${w}px solid ${c};box-shadow:5px 5px 0 ${c}`],
 diamond:['Diamonds',(w,c)=>ornament('diamond',c)(w)],beads:['Beads',(w,c)=>ornament('beads',c)(w)],stars:['Stars',(w,c)=>ornament('stars',c)(w)],
 octagram:['Octagram',(w,c)=>ornament('octagram',c)(w)],triangles:['Triangles',(w,c)=>ornament('triangles',c)(w)],waves:['Waves',(w,c)=>ornament('waves',c)(w)]};
const cfg=()=>Page.cfg.border||(Page.cfg.border={});

// draw on every page (not saved in the text; the setting itself is saved with the document)
const run=Pager.run.bind(Pager);
Pager.run=function(){const r=run();if(Page.mobile||Pager.printing)return r;const b=Page.cfg.border;if(!b||!D[b.design])return r;
 const pages=$('#sheets').children.length,s=Obj.stride(),H=Page.px(Page.dims().h),W=ed.offsetWidth,inset=Page.px(b.inset??6);
 for(let i=0;i<pages;i++){const d=document.createElement('div');d.className='hf pbd';d.contentEditable='false';
  d.style.cssText=`left:${inset}px;top:${i*s+inset}px;width:${W-2*inset}px;height:${H-2*inset}px;box-sizing:border-box;z-index:1;display:block;${D[b.design][1](b.w||2,b.color||'#1d4e89')}`;ed.append(d)}
 return r};
const load=Files.load.bind(Files);Files.load=d=>{Page.cfg.border=(d.page&&d.page.border)||{};load(d)};

// dialog
const dlg=document.createElement('div');dlg.id='pbd';dlg.hidden=true;document.body.append(dlg);
document.head.insertAdjacentHTML('beforeend',`<style>#pbd{position:fixed;inset:0;z-index:9;background:#000a;overflow:auto;padding:12px}#pbd[hidden]{display:none}#pbd .box{background:#fff;border-radius:10px;padding:12px;display:grid;gap:10px}
#pbd .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#pbd .grid button{height:auto;padding:6px 2px;display:grid;gap:4px;justify-items:center;font-size:11px}#pbd .grid button.on{outline:3px solid #1d4e89}#pbd .pv{width:46px;height:60px;background:#fff;box-sizing:border-box}
#pbd label{display:flex;justify-content:space-between;align-items:center;gap:8px}#pbd input{width:40%;height:40px;font-size:16px}#pbd .row{display:flex;gap:8px}#pbd .row>button{flex:1}</style>`);
let design='solid';
const paint=()=>{const c=ColorPicker.norm($('#pbc').value)||'#1d4e89';dlg.querySelectorAll('.grid button').forEach(b=>{b.classList.toggle('on',b.dataset.d==design);b.firstChild.style.cssText=D[b.dataset.d][1](1,c)})};
const open=()=>{const b=cfg();design=D[b.design]?b.design:'solid';
 dlg.innerHTML=`<div class="box"><b>Page border</b><div class="grid">${Object.entries(D).map(([k,v])=>`<button data-d="${k}"><div class="pv"></div>${v[0]}</button>`).join('')}</div>
 <label>Colour<span style="display:flex;gap:6px;width:60%"><input id="pbc" style="flex:1;width:auto" value="${b.color||'#1d4e89'}" maxlength="7"><button id="pbp" style="min-width:44px">🎨</button></span></label>
 <label>Thickness (1–10)<input id="pbw" type="number" min="1" max="10" value="${b.w||2}"></label><label>Distance from page edge (mm)<input id="pbi" type="number" min="2" max="40" value="${b.inset??6}"></label>
 <div class="row"><button id="pbr">Remove</button><button id="pbx">Cancel</button><button id="pbo">Apply</button></div></div>`;
 dlg.querySelectorAll('button').forEach(x=>x.onpointerdown=e=>{if(x.tagName=='BUTTON')e.preventDefault()});
 dlg.querySelectorAll('.grid button').forEach(x=>x.onclick=()=>{design=x.dataset.d;paint()});
 $('#pbc').oninput=paint;$('#pbp').onclick=()=>ColorPicker.pick({value:$('#pbc').value},v=>{$('#pbc').value=v;paint()});
 $('#pbx').onclick=()=>dlg.hidden=true;
 $('#pbr').onclick=()=>{Page.cfg.border={};dlg.hidden=true;Pager.run();Files.autosave()};
 $('#pbo').onclick=()=>{const c=ColorPicker.norm($('#pbc').value);if(!c)return alert('রং কোড: #RRGGBB');
  Page.cfg.border={design,color:c,w:Math.min(10,Math.max(1,+$('#pbw').value||2)),inset:Math.min(40,Math.max(2,+$('#pbi').value||6))};dlg.hidden=true;Pager.run();Files.autosave()};
 paint();dlg.hidden=false};
const btn=document.createElement('button');btn.textContent='Page border';btn.onpointerdown=e=>e.preventDefault();btn.onclick=open;$('#layout').prepend(btn);
})();
