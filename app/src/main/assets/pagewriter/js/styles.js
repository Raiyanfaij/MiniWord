/* Styles: Normal, Headings, Title, Subtitle, Quote. Edit once, the whole document follows. */
const Styles=(()=>{
 const DEF={normal:{label:'Normal',sel:'p'},h1:{label:'Heading 1',sel:'h1',size:32,bold:1},h2:{label:'Heading 2',sel:'h2',size:24,bold:1},h3:{label:'Heading 3',sel:'h3',size:19,bold:1},
  title:{label:'Title',sel:'p.st-title',size:40,bold:1,align:'center',color:'#1d4e89',after:12},sub:{label:'Subtitle',sel:'p.st-sub',size:22,align:'center',color:'#666666',italic:1,after:12},
  quote:{label:'Quote',sel:'p.st-quote',italic:1,color:'#444444',extra:'border-left:3px solid #bbb;padding-left:12px;margin-left:8px'}};
 const always=k=>/^(title|sub|quote)$/.test(k);
 const over=()=>Page.cfg.styles||(Page.cfg.styles={});
 const get=k=>({...DEF[k],...(over()[k]||{})});
 const decl=s=>[s.font&&`font-family:"${s.font}"`,s.size&&`font-size:${s.size}px`,s.color&&`color:${s.color}`,s.bold!=null&&`font-weight:${s.bold?700:400}`,s.italic!=null&&`font-style:${s.italic?'italic':'normal'}`,
  s.align&&`text-align:${s.align}`,s.after!=null&&s.after!==''&&`margin-bottom:${s.after}px`,s.lh&&`line-height:${s.lh}`,s.extra].filter(Boolean).join(';');
 const css=prefix=>LIST_CSS+Object.keys(DEF).filter(k=>always(k)||over()[k]).map(k=>`${prefix} ${DEF[k].sel}{${decl(get(k))}}`).join('\n');
 const refresh=()=>{let s=$('#docStyles');if(!s){s=document.createElement('style');s.id='docStyles';document.head.append(s)}s.textContent=css('#editor')};
 const apply=k=>{Format.back();const blocks=Format.blocks().filter(b=>/^(P|H[1-3])$/.test(b.tagName));if(!blocks.length)return alert('আগে লেখার জায়গায় ট্যাপ করুন');
  Format.cmd('formatBlock',/^h[1-3]$/.test(k)?k:'p');
  Format.blocks().filter(b=>/^(P|H[1-3])$/.test(b.tagName)).forEach(b=>{b.className=b.className.replace(/\bst-\w+/g,'').trim();if(!b.className)b.removeAttribute('class');if(b.tagName=='P'&&always(k))b.classList.add('st-'+k)});
  Pager.later()};

 // style list
 const sheet=document.createElement('div');sheet.id='stsheet';sheet.hidden=true;document.body.append(sheet);
 const dlg=document.createElement('div');dlg.id='stdlg';dlg.hidden=true;document.body.append(dlg);
 document.head.insertAdjacentHTML('beforeend',`<style>#stsheet,#stdlg{position:fixed;inset:0;z-index:10;background:#0008;display:flex;align-items:flex-end}#stdlg{z-index:11;overflow:auto;align-items:flex-start;padding:12px}#stsheet[hidden],#stdlg[hidden]{display:none}
 #stsheet .box,#stdlg .box{background:#fff;width:100%;border-radius:14px 14px 0 0;padding:12px 12px calc(12px + env(safe-area-inset-bottom));display:grid;gap:8px;max-height:80vh;overflow:auto}#stdlg .box{border-radius:10px;max-height:none}
 #stsheet .row{display:flex;gap:6px;align-items:center}#stsheet .row .pv{flex:1;min-width:0;border:1px solid #ddd;border-radius:6px;padding:8px;text-align:start;height:auto;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 #stdlg label{display:flex;justify-content:space-between;align-items:center;gap:8px}#stdlg label>input:not([type=checkbox]),#stdlg label>select{width:52%;height:40px;font-size:16px}#stdlg .row{display:flex;gap:8px}#stdlg .row>button{flex:1}</style>`);
 const open=()=>{sheet.innerHTML=`<div class="box"><b>Styles</b>${Object.keys(DEF).map(k=>{const s=get(k);return`<div class="row"><button class="pv" data-a="${k}" style="${decl({...s,size:Math.min(s.size||16,26),extra:'',after:''}).replace(/text-align:[^;]+;?/,'')}">${s.label}  ·  আমার সুন্দর বাংলা</button><button data-e="${k}" aria-label="Edit">✎</button></div>`}).join('')}<button id="stx">Close</button></div>`;
  sheet.querySelectorAll('button').forEach(b=>b.onpointerdown=e=>e.preventDefault());
  sheet.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{sheet.hidden=true;apply(b.dataset.a)});
  sheet.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{sheet.hidden=true;edit(b.dataset.e)});
  $('#stx').onclick=()=>sheet.hidden=true;sheet.hidden=false};
 const fonts=()=>[...$('[data-val=fontName]').options].map(o=>o.value);
 const edit=k=>{const s=get(k),f=(id,label,html)=>`<label>${label}${html}</label>`;
  dlg.innerHTML=`<div class="box"><b>${DEF[k].label}</b>
  ${f('','Font',`<select id="sf"><option value="">— default —</option>${fonts().map(n=>`<option${n==s.font?' selected':''}>${n}</option>`).join('')}</select>`)}
  ${f('','Size (px)',`<input id="ss" type="number" min="6" max="300" value="${s.size||''}">`)}
  ${f('','Colour',`<span style="display:flex;gap:6px;width:52%"><input id="sc" style="flex:1;min-width:0;width:auto;height:40px;font-size:16px" maxlength="7" value="${s.color||''}" placeholder="#RRGGBB"><button id="scp" style="min-width:44px">🎨</button></span>`)}
  ${f('','Bold',`<input id="sb" type="checkbox"${s.bold?' checked':''}>`)}${f('','Italic',`<input id="si" type="checkbox"${s.italic?' checked':''}>`)}
  ${f('','Align',`<select id="sa">${['','left','center','right','justify'].map(a=>`<option value="${a}"${a==(s.align||'')?' selected':''}>${a||'— default —'}</option>`).join('')}</select>`)}
  ${f('','Space after (px)',`<input id="sp" type="number" min="0" max="200" value="${s.after??''}">`)}${f('','Line height',`<input id="sl" type="number" step="0.1" min="0.8" max="4" value="${s.lh||''}">`)}
  <button id="su">Use formatting of selected text</button>
  <div class="row"><button id="sr">Reset</button><button id="sx">Cancel</button><button id="so">Save</button></div></div>`;
  dlg.querySelectorAll('button').forEach(b=>b.onpointerdown=e=>e.preventDefault());
  $('#scp').onclick=()=>ColorPicker.pick({value:$('#sc').value},v=>$('#sc').value=v=='none'?'':v);
  $('#su').onclick=()=>{const g=Painter.grab();if(!g)return alert('আগে লেখায় ট্যাপ করুন');$('#sf').value=g.font;$('#ss').value=g.size;$('#sc').value=g.color;$('#sb').checked=g.bold;$('#si').checked=g.italic;if(/^(left|center|right|justify)$/.test(g.align))$('#sa').value=g.align;$('#sp').value=g.after};
  $('#sx').onclick=()=>dlg.hidden=true;
  $('#sr').onclick=()=>{delete over()[k];done()};
  $('#so').onclick=()=>{const c=$('#sc').value.trim();if(c&&!ColorPicker.norm(c))return alert('রং কোড: #RRGGBB');
   over()[k]={font:$('#sf').value||undefined,size:+$('#ss').value||undefined,color:c?ColorPicker.norm(c):undefined,bold:$('#sb').checked?1:0,italic:$('#si').checked?1:0,align:$('#sa').value||undefined,after:$('#sp').value===''?undefined:+$('#sp').value,lh:+$('#sl').value||undefined};
   Object.keys(over()[k]).forEach(x=>over()[k][x]===undefined&&delete over()[k][x]);done()};
  dlg.hidden=false};
 const done=()=>{dlg.hidden=true;refresh();Pager.run();Files.autosave()};

 const btn=Object.assign(document.createElement('button'),{textContent:'Styles',onpointerdown:e=>e.preventDefault(),onclick:open});$('#home [data-val=formatBlock]').after(btn);
 const load=Files.load.bind(Files);Files.load=d=>{Page.cfg.styles=(d.page&&d.page.styles)||{};refresh();load(d)};
 refresh();return{css,refresh,get}
})();
