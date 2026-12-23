/* more shapes, text boxes, and the "More" tab (header/footer, page numbers, watermark, links...) */
(()=>{
Object.assign(Obj.paths,{rrect:'M12 1H88Q99 1 99 12V88Q99 99 88 99H12Q1 99 1 88V12Q1 1 12 1Z',rtriangle:'M2 2V98H98Z',diamond:'M50 2L98 50L50 98L2 50Z',pentagon:'M50 2L98 38L80 96H20L2 38Z',hexagon:'M25 3H75L98 50L75 97H25L2 50Z',octagon:'M30 2H70L98 30V70L70 98H30L2 70V30Z',heart:'M50 92C-20 45 12 2 50 32C88 2 120 45 50 92Z',plus:'M35 2H65V35H98V65H65V98H35V65H2V35H35Z',larrow:'M98 35H38V8L2 50L38 92V65H98Z',uarrow:'M35 98V38H8L50 2L92 38H65V98Z',darrow:'M35 2V62H8L50 98L92 62H65V2Z',callout:'M5 5H95V68H40L18 95L22 68H5Z',cloud:'M25 80C5 80 2 55 20 52C15 30 40 22 50 38C58 20 88 25 85 48C100 52 98 80 78 80Z',moon:'M70 3C35 3 8 25 8 50S35 97 70 97C45 85 45 15 70 3Z',bolt:'M60 2L15 55H45L35 98L88 40H55Z',parallel:'M25 5H98L75 95H2Z',trapezoid:'M25 5H75L98 95H2Z'});
const names={rect:'Rectangle',rrect:'Rounded box',circle:'Circle',triangle:'Triangle',rtriangle:'Right triangle',diamond:'Diamond',pentagon:'Pentagon',hexagon:'Hexagon',octagon:'Octagon',star:'Star',heart:'Heart',plus:'Plus',arrow:'Arrow →',larrow:'Arrow ←',uarrow:'Arrow ↑',darrow:'Arrow ↓',callout:'Callout',cloud:'Cloud',moon:'Moon',bolt:'Lightning',parallel:'Parallelogram',trapezoid:'Trapezoid'};
const css=document.createElement('style');
css.textContent=`.tbox{position:absolute;overflow:hidden;background-size:100% 100%;background-repeat:no-repeat;line-height:1.3;overflow-wrap:anywhere;z-index:2}.tbox p{margin:0 0 4px}
#objBox.text{pointer-events:none}#objBox.text i,#objBox.text b{pointer-events:auto}#objBox b{display:none;position:absolute;left:-18px;top:-18px;width:36px;height:36px;border-radius:50%;background:#1d4e89;color:#fff;font:16px/30px sans-serif;text-align:center;border:3px solid #fff}#objBox.text b{display:block}
.nonum span{display:none}.hf{position:absolute;pointer-events:none;user-select:none;-webkit-user-select:none;font-size:10pt;color:#555;line-height:1.2;display:flex}.hf span{flex:1}.hf.wm{z-index:-1;justify-content:center;font-size:80px;color:#0000001f;white-space:nowrap;transform:rotate(-35deg);font-weight:700}`;
document.head.append(css);frame.insertAdjacentHTML('beforeend','<b>✥</b>');

const paint=Obj.paint.bind(Obj);
Obj.paint=function(){const o=this.el;if(o.tagName=='IMG')return paint();const d=o.dataset;o.style.backgroundImage=`url("${this.src(d.shape,d.line,d.fill,d.w)}")`};
Obj.addBox=function(k){const o=document.createElement('div');o.className='obj tbox';o.contentEditable='true';
 Object.assign(o.dataset,{shape:k,line:'#1d4e89',fill:'none',w:2});o.style.cssText=`width:200px;min-height:120px`;o.innerHTML='<p>Text</p>';
 History.push();ed.prepend(o);this.paint.call({el:o,src:this.src.bind(this)});
 const d=$('#desk').getBoundingClientRect();this.place(o,(ed.offsetWidth-200)/2,(d.top+d.height/3-ed.getBoundingClientRect().top)/this.zoom());
 this.select(o);this.done();const r=document.createRange();r.selectNodeContents(o.firstChild);const s=getSelection();s.removeAllRanges();s.addRange(r);o.focus()};
const pick=Obj.select.bind(Obj);
Obj.select=function(o){const bar=$('#objBar');if(!o.classList.contains('tbox')){frame.classList.remove('text');return pick(o)}
 this.el=o;this.draw();bar.hidden=false;frame.classList.add('text');[...bar.children].forEach((b,i)=>b.hidden=i==0)};
// padding in px (a % would follow the page width, not the box)
const pad=o=>{o.style.padding=/^(rect|rrect)$/.test(o.dataset.shape)?'8px 10px':Math.round(Math.min(o.offsetWidth,o.offsetHeight)*.16)+'px'};
const done=Obj.done.bind(Obj);Obj.done=function(){if(this.el&&this.el.classList.contains('tbox'))pad(this.el);done()};
const act=Obj.act.bind(Obj);
Obj.act=function(a){const o=this.el;if(o&&a=='copy'&&o.classList.contains('tbox')){const c=o.cloneNode(true);o.after(c);this.place(c,o.offsetLeft+20,o.offsetTop+20);this.select(c);return this.done()}act(a)};
ed.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.tbox');if(t&&Obj.el!=t)Obj.select(t)});

const menu=(label,fn)=>{const s=document.createElement('select');s.innerHTML=`<option value="">${label}</option>`+Object.entries(names).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
 s.onchange=()=>{if(s.value)fn(s.value);s.value=''};return s};
$('#insert').prepend(menu('Text box…',k=>Obj.addBox(k)),menu('More shapes…',k=>Obj.add(Obj.src(k,'#1d4e89','none',2),140,110,k)));

// header, footer, page numbers, watermark: drawn on every page, never saved in the text
const clean=Pager.clean.bind(Pager);Pager.clean=root=>{root.querySelectorAll('.hf').forEach(x=>x.remove());return clean(root)};
const run=Pager.run.bind(Pager);
Pager.run=function(){ed.querySelectorAll('.tbox').forEach(o=>{const h=o.style.height;if(h&&h!='auto'){o.style.minHeight=h;o.style.height='auto'}});run();ed.querySelectorAll('.hf').forEach(x=>x.remove());const h=Page.cfg.hf||{};$('#sheets').classList.toggle('nonum',!!h.num);if(!(h.header||h.footer||h.num||h.wm))return;
 const pages=$('#sheets').children.length,s=Obj.stride(),H=Page.px(Page.dims().h),m=Page.cfg.m,left=Page.px(m.left),width=ed.offsetWidth-left-Page.px(m.right);
 const row=(y,l,c,r,cls='')=>{const d=document.createElement('div');d.className='hf '+cls;d.contentEditable='false';d.style.cssText=`left:${left}px;width:${width}px;top:${y}px`;d.innerHTML=[l,c,r].map((t,i)=>`<span style="text-align:${['left','center','right'][i]}"></span>`).join('');
  [...d.children].forEach((x,i)=>x.textContent=[l,c,r][i]);ed.append(d)};
 for(let i=0;i<pages;i++){const bn=x=>h.digits=='bn'?String(x).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]):String(x),n=h.num=='xy'?(h.digits=='bn'?`পৃষ্ঠা ${bn(i+1)} / ${bn(pages)}`:`Page ${i+1} of ${pages}`):bn(i+1),slot={l:0,c:1,r:2,xy:1}[h.num],f=[ '',h.footer||'','' ];
  if(h.header)row(i*s+Math.max(4,Page.px(m.top)/2-8),'',h.header,'');
  if(slot!=undefined)f[slot]=f[slot]?f[slot]+'   '+n:n;
  if(h.footer||slot!=undefined)row(i*s+H-Math.max(16,Page.px(m.bottom)/2+8),...f);
  if(h.wm){const w=document.createElement('div');w.className='hf wm';w.contentEditable='false';w.textContent=h.wm;w.style.cssText=`left:0;width:100%;top:${i*s+H/2-50}px`;ed.append(w)}}};
const load=Files.load.bind(Files);Files.load=d=>{Page.cfg.hf=(d.page&&d.page.hf)||{};load(d)};

// the "More" tab
const hf=()=>Page.cfg.hf||(Page.cfg.hf={}),redo=()=>{Pager.run();Files.autosave()};
const ask=(label,key)=>()=>{const v=prompt(label,hf()[key]||'');if(v!==null){hf()[key]=v.trim();redo()}};
const link=()=>{const u=prompt('Link (https://…)','https://');if(u&&/^(https?:|mailto:|tel:)/i.test(u))Format.cmd('createLink',u.trim())};
const dir=v=>()=>{Format.blocks().forEach(b=>b.dir=v);Pager.later()};
const style=(k,v,off)=>()=>{Format.blocks().forEach(b=>b.style[k]=b.style[k]?off:v);Pager.later()};
const kase=()=>{Format.back();const t=getSelection().toString();if(!t)return;
 Format.cmd('insertText',t==t.toUpperCase()?t.toLowerCase():t==t.toLowerCase()?t.replace(/\p{L}[\p{L}\p{N}']*/gu,w=>w[0].toUpperCase()+w.slice(1)):t.toUpperCase())};
const tools={'x²':()=>Format.cmd('superscript'),'x₂':()=>Format.cmd('subscript'),'Link':link,'Unlink':()=>Format.cmd('unlink'),'aA Case':kase,'RTL ⇠':dir('rtl'),'LTR ⇢':dir('ltr'),
 'First-line indent':style('textIndent','1.5em',''),'Paragraph border':style('border','1px solid #333',''),'Date':()=>Format.cmd('insertText',new Date().toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})),
 'Select all':()=>{ed.focus();document.execCommand('selectAll')},'Header':ask('Header text (empty to remove)','header'),'Footer':ask('Footer text (empty to remove)','footer'),'Watermark':ask('Watermark text (empty to remove)','wm')};
const panel=document.createElement('div');panel.className='panel';panel.id='more';
for(const[k,fn]of Object.entries(tools)){const b=document.createElement('button');b.textContent=k;b.onpointerdown=e=>e.preventDefault();b.onclick=fn;panel.append(b)}
const num=document.createElement('select');num.innerHTML='<option value="">Page numbers: off</option><option value="r">Number: right</option><option value="c">Number: center</option><option value="l">Number: left</option><option value="xy">Page X of Y</option>';
num.onchange=()=>{hf().num=num.value;redo()};panel.append(num);
document.querySelector('footer nav').before(panel);
const tab=document.createElement('button');tab.dataset.tab='more';tab.textContent='More';tab.onpointerdown=e=>e.preventDefault();
tab.onclick=()=>document.querySelectorAll('.panel,nav button').forEach(x=>x.classList.toggle('on',x.id=='more'||x.dataset.tab=='more'));
document.querySelector('nav').append(tab);
document.addEventListener('selectionchange',()=>{if(panel.classList.contains('on'))num.value=hf().num||''});
})();
