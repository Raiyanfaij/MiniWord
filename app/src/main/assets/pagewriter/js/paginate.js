/* Real pages: invisible .gap spacers push lines/rows onto the next sheet. */
const Pager={GAP:20,timer:0,composing:false,
 printing:false,frame:0,
 later(){cancelAnimationFrame(this.frame);this.frame=requestAnimationFrame(()=>{if(!this.composing)this.run()});clearTimeout(this.timer);this.timer=setTimeout(()=>{if(this.composing)return this.later();this.run();History.push();Files.autosave()},450)},
 clean(root){root.querySelectorAll('.gap').forEach(g=>{const p=g.parentNode;g.remove();p.normalize()});
  root.querySelectorAll('.cols[data-cont]').forEach(c=>{const prev=c.previousElementSibling;if(prev&&prev.classList.contains('cols')){prev.append(...c.childNodes);c.remove()}else c.removeAttribute('data-cont')});return root},
 caret(){const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode))return null;
  const pt=(n,o)=>{let b=n.nodeType==1?n:n.parentNode;b=b.closest('p,h1,h2,h3,li,td,div')||ed;if(n.nodeType==1){let k=o;for(let i=0;i<o;i++){const c=n.childNodes[i];if(c&&c.classList&&c.classList.contains('gap'))k--}return[b,-1,n,k]}const r=document.createRange();r.setStart(b,0);r.setEnd(n,o);return[b,r.toString().length,n,o]};
  return[pt(s.anchorNode,s.anchorOffset),pt(s.focusNode,s.focusOffset)]},
 restore(c){if(!c)return;const find=([b,len,n,o])=>{if(len<0)return n.isConnected?[n,Math.min(o,n.childNodes.length)]:[b,0];if(!len)return n.isConnected?[n,o]:[b,0];const w=document.createTreeWalker(b,4);let t;while(t=w.nextNode()){if(len<=t.length)return[t,len];len-=t.length}return[b,b.childNodes.length]};
  try{getSelection().setBaseAndExtent(...find(c[0]),...find(c[1]))}catch(e){}},
 run(){if(this.printing)return;const c=this.caret(),desk=$('#desk'),top=desk.scrollTop;this.clean(ed);
  const {h}=Page.dims(),m=Page.cfg.m,H=Page.px(h),mt=Page.px(m.top),mb=Page.px(m.bottom),stride=H+this.GAP,room=H-mt-mb;
  const z=()=>ed.getBoundingClientRect().width/ed.offsetWidth, Y=r=>(r-ed.getBoundingClientRect().top)/z();
  const limit=y=>Math.floor(y/stride)*stride+H-mb, next=y=>(Math.floor(y/stride)+1)*stride+mt;
  const spacer=height=>{const s=document.createElement('span');s.className='gap';s.contentEditable=false;s.style.height=height+'px';return s};
  const rowGap=(tr,height)=>{const g=document.createElement('tr');g.className='gap';g.contentEditable=false;g.innerHTML=`<td colspan="${tr.cells.length}" style="height:${height}px"></td>`;tr.before(g)};
  const split=el=>{for(let n=0;n<60;n++){
    const w=document.createTreeWalker(el,4);let t,hit;
    while(!hit&&(t=w.nextNode())){const r=document.createRange(),bottom=i=>{r.setStart(t,i);r.setEnd(t,i+1);const q=r.getClientRects()[0];return q?Y(q.bottom):0};
     if(!t.length)continue;r.selectNodeContents(t);if(Y(r.getBoundingClientRect().bottom)<=this.edge)continue;
     let a=0,b=t.length-1;while(a<b){const mid=(a+b)>>1;bottom(mid)>this.edge?b=mid:a=mid+1}
     if(bottom(a)>this.edge){r.setStart(t,a);r.setEnd(t,a+1);hit={t,a,y:Y(r.getClientRects()[0].top)}}}
    if(!hit)return;
    const s=spacer(Math.max(0,next(hit.y)-hit.y));(hit.a?hit.t.splitText(hit.a):hit.t).before(s);
    this.edge=limit(next(hit.y))}};
  for(const el of [...ed.children]){
   if(el.classList.contains('gap')||el.classList.contains('obj'))continue;
   let r=el.getBoundingClientRect(),y=Y(r.top),end=Y(r.bottom);
   if(el.classList.contains('cols')){ /* move whole paragraphs to the next page */
    let cur=el;for(let n=0;n<80;n++){const bottom=()=>Y(cur.getBoundingClientRect().bottom),top=Y(cur.getBoundingClientRect().top),max=limit(top);
     if(bottom()<=max)break;const rest=cur.cloneNode(false);rest.dataset.cont=1;
     while(cur.children.length>1&&bottom()>max)rest.prepend(cur.lastElementChild);
     if(bottom()>max){cur.append(...rest.children);if(top>Math.floor(top/stride)*stride+mt+2){cur.before(spacer(next(top)-top));continue}break}
     cur.after(rest);const s=spacer(Math.max(0,next(top)-bottom()));cur.after(s);cur=rest}
    continue}
   if(el.classList.contains('pb')){const s=spacer(Math.max(0,next(y)-end));el.after(s);continue}
   if(end<=limit(y))continue;
   if(el.tagName=='TABLE'){/* rows joined by a merged cell stay together */
    const rows=[...el.rows];for(let i=0;i<rows.length;){let end=i;for(let j=i;j<=end&&j<rows.length;j++)for(const d of rows[j].cells)end=Math.max(end,j+d.rowSpan-1);
     const last=rows[Math.min(end,rows.length-1)],a=Y(rows[i].getBoundingClientRect().top),b=Y(last.getBoundingClientRect().bottom);
     if(b>limit(a)&&b-a<room)rowGap(rows[i],next(a)-a);i=end+1}}
   else if(/^(P|DIV|UL|OL|BLOCKQUOTE)$/.test(el.tagName)&&el.textContent){this.edge=limit(y);split(el)}
   else if(r.height/z()<=room){const s=spacer(next(y)-y);el.before(s)}
  }
  const count=Math.max(1,Math.floor(Math.max(0,ed.lastElementChild?Y(ed.lastElementChild.getBoundingClientRect().bottom)-1:0)/stride)+1);
  let pages=count;ed.querySelectorAll('.obj').forEach(o=>{o.style.top=+o.dataset.page*stride+ +o.dataset.y+'px';pages=Math.max(pages,+o.dataset.page+1)});
  const total=pages*stride-this.GAP;ed.style.minHeight=total+'px';
  const key=pages+'x'+H;if(key!==this.key){this.key=key;$('#sheets').innerHTML=Array.from({length:pages},(_,i)=>`<div style="top:${i*stride}px;height:${H}px"><span>${i+1}</span></div>`).join('')}
  const words=(this.clean(ed.cloneNode(true)).innerText||ed.textContent).trim().split(/\s+/).filter(Boolean).length;
  $('#status').textContent=`${pages} page${pages>1?'s':''}, ${words} words`;
  this.restore(c);desk.scrollTop=top}
};
