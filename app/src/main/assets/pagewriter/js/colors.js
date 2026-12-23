/* One colour picker (sliders + swatches + code box) used everywhere */
const ColorPicker=(()=>{
 const el=document.createElement('div');el.id='cp';el.hidden=true;
 const sw=['#000000','#434343','#7f7f7f','#bfbfbf','#ffffff','#c62828','#ef6c00','#fdd835','#2e7d32','#00897b','#1565c0','#6a1b9a','#d81b60','#795548','#fff176','#a5d6a7','#90caf9','#f8bbd0'];
 el.innerHTML=`<div class="cpbox"><b id="cpt">Colour</b><div class="cpsw">${sw.map(c=>`<button data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
 <label>Hue<input type="range" id="cph" max="360"></label><label>Saturation<input type="range" id="cps" max="100"></label><label>Lightness<input type="range" id="cpl" max="100"></label>
 <div class="cprow"><span id="cpv"></span><input id="cphex" maxlength="7" placeholder="#RRGGBB" aria-label="Colour code"></div>
 <div class="cprow"><button id="cpn">No colour</button><button id="cpc">Cancel</button><button id="cpo">OK</button></div></div>`;
 document.body.append(el);
 document.head.insertAdjacentHTML('beforeend',`<style>#cp{position:fixed;inset:0;z-index:12;background:#0008;display:flex;align-items:flex-end}#cp[hidden]{display:none}
 #cp .cpbox{background:#fff;width:100%;padding:12px;display:grid;gap:8px;border-radius:14px 14px 0 0;padding-bottom:calc(12px + env(safe-area-inset-bottom))}
 #cp label{display:grid;grid-template-columns:90px 1fr;align-items:center}#cp input[type=range]{width:100%}
 #cp .cpsw{display:flex;flex-wrap:wrap;gap:6px}#cp .cpsw button{width:36px;min-width:36px;height:36px;border:1px solid #888}
 #cp .cprow{display:flex;gap:8px;align-items:center}#cp .cprow>button{flex:1}#cpv{width:44px;height:40px;border:1px solid #888;border-radius:6px;flex:none}#cphex{flex:1;min-width:0;height:40px;font-size:16px;text-transform:lowercase}</style>`);
 const q=s=>el.querySelector(s);let cb=null;
 const norm=v=>{v=String(v||'').trim().toLowerCase();if(/^#?[0-9a-f]{3}$/.test(v)){v=v.replace('#','');v='#'+[...v].map(c=>c+c).join('')}else if(/^#?[0-9a-f]{6}$/.test(v))v='#'+v.replace('#','');else return null;return v};
 const toHsl=h=>{const n=parseInt(h.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let H=0,S=0;if(d){S=d/(1-Math.abs(2*l-1));H=mx==r?((g-b)/d+(g<b?6:0)):mx==g?(b-r)/d+2:(r-g)/d+4;H*=60}return[H,S*100,l*100]};
 const toHex=(h,s,l)=>{s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)};
 const show=(hex,sliders)=>{q('#cphex').value=hex;q('#cpv').style.background=hex;if(sliders){const[h,s,l]=toHsl(hex);q('#cph').value=h;q('#cps').value=s;q('#cpl').value=l}};
 ['cph','cps','cpl'].forEach(i=>q('#'+i).oninput=()=>show(toHex(+q('#cph').value,+q('#cps').value,+q('#cpl').value),false));
 q('#cphex').oninput=e=>{const h=norm(e.target.value);if(h){q('#cpv').style.background=h;const[a,b,c]=toHsl(h);q('#cph').value=a;q('#cps').value=b;q('#cpl').value=c}};
 el.querySelectorAll('button').forEach(b=>b.onpointerdown=e=>e.preventDefault());
 el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>show(b.dataset.c,true));
 q('#cpc').onclick=()=>{el.hidden=true;cb=null};
 q('#cpn').onclick=()=>{el.hidden=true;const f=cb;cb=null;f&&f('none')};
 q('#cpo').onclick=()=>{const h=norm(q('#cphex').value);if(!h)return alert('রং কোড: #RRGGBB');el.hidden=true;const f=cb;cb=null;f&&f(h)};
 return{norm,rgb(s){const m=/rgba?\((\d+)\D+(\d+)\D+(\d+)(?:\D+([\d.]+))?/.exec(s||'');if(!m||m[4]==='0')return null;return'#'+[1,2,3].map(i=>(+m[i]).toString(16).padStart(2,'0')).join('')},
  pick(o,fn){cb=fn;q('#cpt').textContent=o.title||'Colour';q('#cpn').hidden=!o.none;show(norm(o.value)||'#1f6ab2',true);el.hidden=false}}
})();
(()=>{
 const old=$('#picker');if(old)old.remove();
 // text colour and highlight
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const hl=b.dataset.pick=='hiliteColor',n=Format.range&&Format.range.startContainer,el=n&&(n.nodeType==1?n:n.parentElement);
  ColorPicker.pick({title:hl?'Highlight colour':'Text colour',value:hl?'#fff176':(el?ColorPicker.rgb(getComputedStyle(el).color):'#000000'),none:hl},v=>Format.cmd(b.dataset.pick,v=='none'?'transparent':v))});
 // shape line and fill
 const act=Obj.act.bind(Obj);
 Obj.act=function(a){const o=this.el;if((a=='line'||a=='fill')&&o&&o.dataset.shape){const d=o.dataset;
  return ColorPicker.pick({title:a=='line'?'Line colour':'Fill colour',value:d[a],none:true},v=>{d[a]=v;this.paint();this.done()})}act(a)};
 // table cell colour
 const te=Table.edit.bind(Table);
 Table.edit=function(a){if(a!='shade')return te(a);const marked=[...ed.querySelectorAll('td.sel')],td=marked[0]||Table.cell();if(!td)return alert('আগে টেবিলের কোনো ঘরে ট্যাপ করুন');
  ColorPicker.pick({title:'Cell colour',value:ColorPicker.rgb(getComputedStyle(td).backgroundColor),none:true},v=>{Pager.clean(ed);History.push();(marked.length?marked:[td]).forEach(x=>x.style.background=v=='none'?'':v);Table.clearPick();History.push();Pager.later()})};
 // table properties: a picker button beside every colour code box
 document.head.insertAdjacentHTML('beforeend','<style>#tprops .hex{width:36%!important}#tprops .pk{width:44px;min-width:44px;height:40px}</style>');
 document.querySelectorAll('#tprops input.hex').forEach(i=>{const b=document.createElement('button');b.type='button';b.className='pk';b.textContent='🎨';b.onpointerdown=e=>e.preventDefault();
  b.onclick=()=>ColorPicker.pick({value:i.value,none:true},v=>i.value=v);i.after(b)});
 // picture border: any colour
 const edge=$('#edge');edge.add(new Option('Custom…','custom'));
 edge.onchange=e=>{if(e.target.value!='custom')return Crop.s.border=e.target.value;
  ColorPicker.pick({value:Crop.s.border||'#ffffff'},v=>{const o=new Option(v,v);edge.add(o,edge.options[edge.options.length-1]);edge.value=v;Crop.s.border=v});edge.value=Crop.s.border||''};
})();
