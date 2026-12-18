for(let s of [10,12,14,16,18,20,24,28,32,40,48,64])$('#size').add(new Option(s+' px',s,s==16,s==16));
for(const k in Page.cfg.m){const i=document.createElement('input');i.type='number';i.min=0;i.max=60;i.id='m_'+k;i.title=k;i.setAttribute('aria-label',k+' margin');
 i.oninput=()=>{if(i.value==='')return;Page.cfg.m[k]=Math.min(60,Math.max(0,+i.value||0));Page.apply();Files.autosave()};$('#margins').append(k[0].toUpperCase(),i)}
const acts={undo:()=>History.go(-1),redo:()=>History.go(1),table:()=>Table.insert(),
 image:()=>$('#imageFile').click(),find:()=>{$('#findBar').hidden=!$('#findBar').hidden},
 break:()=>Format.cmd('insertHTML','<div class="pb" contenteditable="false"></div><p><br></p>'),
 new:()=>{if(confirm('Start a new document? Unsaved work will be replaced.')){Files.load({});Files.autosave()}},
 open:()=>$('#openFile').click(),save:()=>Files.save(),pdf:()=>{if(!window.Android)return print();preparePrint();const {w,h}=Page.dims();
  Promise.all([...ed.querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))).then(()=>setTimeout(()=>Android.print($('#title').value||'document',w,h,0,0,0,0),300))},
 html:()=>Files.download(Files.doc(),'.html','text/html'),word:()=>Files.download('\ufeff'+Files.doc(),'.doc','application/msword')};
document.querySelectorAll('button').forEach(b=>{b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{const d=b.dataset;
 if(d.cmd)Format.cmd(d.cmd,d.v);else if(acts[d.act])acts[d.act]();else if(d.act)Table.edit(d.act);
 else if(d.tab)document.querySelectorAll('.panel,nav button').forEach(x=>x.classList.toggle('on',x.id==d.tab||x.dataset.tab==d.tab))}});
document.querySelectorAll('[data-val]').forEach(e=>e.onchange=()=>Format.cmd(e.dataset.val,e.value));
$('#size').onchange=e=>Format.size(e.target.value);
$('#spacing').onchange=e=>Format.spacing(e.target.value);
$('#paperSize').onchange=e=>{Page.cfg.size=e.target.value;Page.apply();Files.autosave()};
$('#orient').onchange=e=>{Page.cfg.orient=e.target.value;Page.apply();Files.autosave()};
$('#zoom').onchange=e=>{Page.scale=e.target.value=='fit'?0:+e.target.value;Page.zoom()};
$('#openFile').onchange=e=>{const f=e.target.files[0];if(f)Files.open(f);e.target.value=''};
$('#imageFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{Format.cmd('insertImage',r.result);setTimeout(()=>Pager.later(),300)};r.readAsDataURL(f);e.target.value=''};
$('#title').onchange=()=>Files.autosave();
document.addEventListener('selectionchange',()=>Format.keep());
ed.addEventListener('input',()=>{if(!ed.firstElementChild)document.execCommand('formatBlock',false,'p');Pager.later()});
ed.addEventListener('compositionstart',()=>Pager.composing=true);
ed.addEventListener('compositionend',()=>Pager.composing=false);
ed.addEventListener('beforeinput',e=>{if(/^history/.test(e.inputType)){e.preventDefault();History.go(e.inputType=='historyUndo'?-1:1)}});
ed.addEventListener('paste',e=>{const h=e.clipboardData.getData('text/html');if(h){e.preventDefault();document.execCommand('insertHTML',false,Files.safe(h))}});
addEventListener('resize',()=>Page.zoom());
// lay pages out with no gap between them, so each printed sheet equals one editor page
function preparePrint(){clearTimeout(Pager.timer);cancelAnimationFrame(Pager.frame);ed.blur();Obj&&Obj.hide();Pager.printing=false;Pager.GAP=0;Pager.run();Pager.printing=true;
 ed.style.height=(parseFloat(ed.style.minHeight)-2)+'px';ed.style.overflow='hidden';
 const {w,h}=Page.dims();$('#pageRule').textContent=`@page{size:${w}mm ${h}mm;margin:0}`}
const applyPage=Page.apply.bind(Page);
Page.apply=()=>{Pager.printing=false;Pager.GAP=20;ed.style.height=ed.style.overflow='';applyPage()};
addEventListener('beforeprint',()=>{document.title=$('#title').value;if(Pager.GAP)preparePrint()});
addEventListener('afterprint',()=>Page.apply());
document.execCommand('defaultParagraphSeparator',false,'p');
let saved;try{saved=JSON.parse(window.Android?Android.load():localStorage.getItem(Files.KEY))}catch(e){}
Files.load(saved||{});document.fonts.ready.then(()=>Pager.run());
if('serviceWorker' in navigator&&location.protocol!='file:')navigator.serviceWorker.register('sw.js');
if(window.Android)document.querySelectorAll('[data-act=new],[data-act=open]').forEach(b=>b.hidden=true);
document.addEventListener('pointerdown',e=>Format.lock=!e.target.closest('#desk'),true);
ed.addEventListener('keydown',()=>Format.lock=false);
// pinch to zoom the paper
let pinch=null;const spread=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
$('#desk').addEventListener('touchstart',e=>{if(e.touches.length==2)pinch={d:spread(e.touches),s:Page.scale||Page.fit()}},{passive:true});
$('#desk').addEventListener('touchmove',e=>{if(!pinch||e.touches.length!=2)return;e.preventDefault();
 Page.scale=Math.min(3,Math.max(.3,pinch.s*spread(e.touches)/pinch.d));Page.zoom();
 const o=$('#zoom').options[$('#zoom').length-1];o.text=Math.round(Page.scale*100)+'%';o.selected=true},{passive:false});
$('#desk').addEventListener('touchend',e=>{if(e.touches.length<2)pinch=null});
// search and replace
function findNext(){const q=$('#q').value;if(!q)return false;
 for(let i=0;i<5;i++){if(!window.find(q,false,false,true))break;if(ed.contains(getSelection().anchorNode)){Format.keep();getSelection().anchorNode.parentElement.scrollIntoView({block:'center'});return true}}
 $('#status').textContent='Not found';return false}
$('#next').onclick=findNext;
$('#one').onclick=()=>{const q=$('#q').value.toLowerCase();if(Format.range&&q&&Format.range.toString().toLowerCase()==q){Format.cmd('insertText',$('#rep').value)}findNext()};
$('#all').onclick=()=>{const q=$('#q').value;if(!q)return;Pager.clean(ed);History.push();let n=0,t;const w=document.createTreeWalker(ed,4);
 while(t=w.nextNode()){const p=t.data.split(q);n+=p.length-1;if(p.length>1)t.data=p.join($('#rep').value)}Pager.run();History.push();Files.autosave();$('#status').textContent=n+' replaced'};
