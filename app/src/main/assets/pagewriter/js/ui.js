/* fonts, colour picker, columns, and toolbar state at the cursor */
const fontSel=$('[data-val=fontName]'), pretty=f=>f.replace(/\.[ot]tf$/i,'').replace(/[_-]?regular$/i,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\b[a-z]/g,c=>c.toUpperCase());
if(window.Android){const files=JSON.parse(Android.fonts()),css=document.createElement('style');
 css.textContent=files.map(f=>`@font-face{font-family:"${pretty(f)}";src:url("https://appfonts.local/${encodeURIComponent(f)}")}`).join('');document.head.append(css);
 for(const f of files){const n=pretty(f);if(![...fontSel.options].some(o=>o.value==n))fontSel.add(new Option(n,n))}}
document.fonts.addEventListener('loadingdone',()=>Pager.run());

function sync(){const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode)||(Format.lock&&s.isCollapsed))return;
 let n=s.anchorNode;if(!s.isCollapsed){const r=s.getRangeAt(0);n=r.startContainer;if(n.nodeType==3&&r.startOffset==n.length){const w=document.createTreeWalker(ed,4);w.currentNode=n;n=w.nextNode()||n}}
 if(n.nodeType==3)n=n.parentElement;const cs=getComputedStyle(n);
 const pick=(sel,v,text)=>{if(![...sel.options].some(o=>o.value==v))sel.add(new Option(text||v,v));sel.value=v};
 document.querySelectorAll('[data-cmd]').forEach(b=>{if(/^(bold|italic|underline|strikeThrough|justify|insert)/.test(b.dataset.cmd))b.classList.toggle('active',document.queryCommandState(b.dataset.cmd))});
 const px=Math.round(parseFloat(cs.fontSize));pick($('#size'),String(px),px+' px');
 pick(fontSel,cs.fontFamily.split(',')[0].replace(/["']/g,''));
 const h=n.closest('h1,h2,h3');$('[data-val=formatBlock]').value=h?h.localName:'p';
 const block=n.closest('p,h1,h2,h3,li,td');$('#spacing').value=block?block.style.lineHeight:'';
 const c=n.closest('.cols');$('#cols').value=c?c.style.columnCount:'1';
 $('[data-pick=foreColor]').style.borderBottom='4px solid '+cs.color}
document.addEventListener('selectionchange',sync);
const runCmd=Format.cmd.bind(Format);Format.cmd=(c,v)=>{runCmd(c,v);sync()};
// size chosen with only a cursor applies to the next typed text
const setSize=Format.size.bind(Format);Format.size=px=>{Format.px=px;setSize(px);$('#size').value=px};
ed.addEventListener('input',()=>ed.querySelectorAll('font[size="7"]').forEach(e=>{e.removeAttribute('size');e.style.fontSize=Format.px+'px'}));

const box=document.createElement('div');box.id='picker';box.hidden=true;
const colours=['#000000','#ffffff','#c62828','#ef6c00','#fdd835','#2e7d32','#1565c0','#6a1b9a','#fff176','#a5d6a7'];
box.innerHTML=`<div>${colours.map(c=>`<button data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
<label>Hue<input type="range" id="hu" max="360" value="210"></label><label>Sat<input type="range" id="sa" max="100" value="70"></label><label>Light<input type="range" id="li" max="100" value="40"></label>
<div><input id="hex" value="#1f6ab2" maxlength="7" aria-label="Colour code"><button id="apply">Apply</button><button id="close">Close</button></div>`;
document.body.append(box);
let target='foreColor';
const show=v=>{$('#hex').value=v;$('#hex').style.borderLeft='28px solid '+v};
const hsl=()=>{const h=+$('#hu').value,s=$('#sa').value/100,l=$('#li').value/100,a=s*Math.min(l,1-l);
 show('#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join(''))};
['hu','sa','li'].forEach(i=>$('#'+i).oninput=hsl);
$('#hex').oninput=e=>e.target.style.borderLeft='28px solid '+e.target.value;
document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{target=b.dataset.pick;box.hidden=false;show($('#hex').value)});
box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>show(b.dataset.c));
$('#close').onclick=()=>box.hidden=true;
$('#apply').onclick=()=>{let v=$('#hex').value.trim().replace(/^#?/,'#');if(!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v))return alert('Code: #RRGGBB');box.hidden=true;Format.cmd(target,v)};

$('#cols').onchange=e=>{const count=+e.target.value,r=Format.range;Pager.clean(ed);History.push();
 const all=[...ed.children],hit=r&&!r.collapsed?all.filter(b=>r.intersectsNode(b)):r&&all.filter(b=>b.classList.contains('cols')&&b.contains(r.startContainer));
 const list=hit&&hit.length?hit:all;let box2=null;
 for(const b of list){if(b.classList.contains('pb')){box2=null;continue}
  const inner=b.classList.contains('cols')?[...b.children]:[b];
  if(count==1){b.before(...inner);if(b.classList.contains('cols'))b.remove();continue}
  if(!box2){box2=document.createElement('div');box2.className='cols';box2.style.columnCount=count;b.before(box2)}
  box2.append(...inner);if(b.classList.contains('cols'))b.remove()}
 if(ed.lastElementChild.classList.contains('cols'))ed.insertAdjacentHTML('beforeend','<p><br></p>');
 Pager.run();History.push();Files.autosave()};

// Kalpurush by default; Arabic letters inside it use Amiri
if(window.Android){const a=document.createElement('style');
 a.textContent=`@font-face{font-family:"Kalpurush";src:url("https://appfonts.local/amiri_regular.ttf");unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF}`;document.head.append(a)}
document.head.insertAdjacentHTML('beforeend',"<style>#editor{font-family:Kalpurush,'Noto Serif Bengali',serif}</style>");
fontSel.prepend([...fontSel.options].find(o=>o.value=='Kalpurush')||new Option('Kalpurush'));fontSel.value='Kalpurush';
// each paragraph and cell picks its own direction, so Arabic starts from the right
const direct=()=>ed.querySelectorAll('p,h1,h2,h3,li,td').forEach(b=>{if(!b.dir)b.dir='auto'});
new MutationObserver(direct).observe(ed,{childList:true,subtree:true});direct();
