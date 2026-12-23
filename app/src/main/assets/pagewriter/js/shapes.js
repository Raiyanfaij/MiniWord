/* horizontal line, shapes and floating images (move + resize) */
const Obj={el:null,
 paths:{line:'M0 50H100',rect:'M1 1H99V99H1Z',circle:'M50 1C77 1 99 23 99 50S77 99 50 99S1 77 1 50S23 1 50 1Z',triangle:'M50 2L98 98H2Z',arrow:'M2 35H62V8L98 50L62 92V65H2Z',star:'M50 2L61 38H98L68 60L79 96L50 74L21 96L32 60L2 38H39Z'},
 src(k,line,fill,w){return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${this.paths[k]}" fill="${fill}" stroke="${line}" stroke-width="${w}" vector-effect="non-scaling-stroke"/></svg>`)},
 stride:()=>Page.px(Page.dims().h)+Pager.GAP,
 zoom:()=>ed.getBoundingClientRect().width/ed.offsetWidth,
 place(o,x,y){const s=this.stride(),page=Math.max(0,Math.floor(y/s)),max=Page.px(Page.dims().h)-o.offsetHeight;
  o.dataset.page=page;o.dataset.y=Math.round(Math.max(0,Math.min(y-page*s,max)));
  o.style.left=Math.round(Math.max(0,Math.min(x,ed.offsetWidth-o.offsetWidth)))+'px';o.style.top=page*s+ +o.dataset.y+'px'},
 // new objects appear in the middle of what is on screen
 add(src,w,h,shape){const o=new Image();o.className='obj';o.src=src;if(shape){o.dataset.shape=shape;o.dataset.line='#1d4e89';o.dataset.fill='none';o.dataset.w=2}
  o.style.cssText=`position:absolute;width:${w}px;height:${h}px;max-width:none;max-height:none`;History.push();ed.prepend(o);
  const d=$('#desk').getBoundingClientRect(),y=(d.top+d.height/3-ed.getBoundingClientRect().top)/this.zoom();
  this.place(o,(ed.offsetWidth-w)/2,y);this.select(o);this.done()},
 select(o){this.el=o;ed.blur();this.draw();$('#objBar').hidden=false},
 hide(){this.el=null;frame.hidden=$('#objBar').hidden=true},
 draw(){const o=this.el;if(!o||!o.isConnected)return this.hide();frame.hidden=false;
  Object.assign(frame.style,{left:o.offsetLeft+'px',top:o.offsetTop+'px',width:o.offsetWidth+'px',height:o.offsetHeight+'px'})},
 done(){Pager.run();History.push();Files.autosave();this.draw()},
 paint(){const d=this.el.dataset;this.el.src=this.src(d.shape,d.line,d.fill,d.w)},
 act(a){const o=this.el;if(!o)return;const d=o.dataset;
  if(a=='del'){o.remove();this.hide();return this.done()}
  if(a=='copy'){const c=o.cloneNode();o.after(c);this.place(c,o.offsetLeft+20,o.offsetTop+20);this.select(c);return this.done()}
  if(a=='ok')return this.hide();
  if(!d.shape)return alert('এটি শুধু শেপের জন্য');
  if(a=='line'||a=='fill'){const v=prompt('রং (#RRGGBB, না চাইলে none)',d[a]);if(v===null)return;if(!/^(none|#[0-9a-f]{6})$/i.test(v))return alert('Code: #RRGGBB');d[a]=v}
  if(a=='thick')d.w=+d.w%8+2;
  this.paint();this.done()}
};
document.head.insertAdjacentHTML('beforeend',`<style>#editor{z-index:0}#editor img.obj{z-index:2}#editor hr{border:0;border-top:2px solid #333;margin:8px 0}
#objBox{position:absolute;z-index:3;border:2px dashed #1d4e89;touch-action:none}#objBox i{position:absolute;right:-18px;bottom:-18px;width:36px;height:36px;border-radius:50%;background:#1d4e89;border:6px solid #fff}
#objBar{display:flex;gap:6px;overflow-x:auto;padding:6px 8px;background:#fff}#objBar[hidden],#objBox[hidden]{display:none}@media print{#objBox,#objBar{display:none!important}}</style>`);
const frame=Object.assign(document.createElement('div'),{id:'objBox',hidden:true,innerHTML:'<i></i>'});$("#paper").append(frame);
const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onpointerdown=e=>e.preventDefault();b.onclick=fn;return b};
const bar=Object.assign(document.createElement('div'),{id:'objBar',hidden:true});$('footer').prepend(bar);
for(const[k,v]of Object.entries({line:'Line color',fill:'Fill',thick:'Thickness',copy:'Duplicate',del:'Delete',ok:'Done'}))bar.append(button(v,()=>Obj.act(k)));
$('#insert').prepend(button('― Horizontal line',()=>Format.cmd('insertHTML','<hr><p><br></p>')),
 ...Object.entries({line:'╱ Line',rect:'▭ Box',circle:'◯ Circle',triangle:'△ Triangle',arrow:'⇨ Arrow',star:'☆ Star'}).map(([k,v])=>button(v,()=>Obj.add(Obj.src(k,'#1d4e89','none',2),160,k=='line'?20:k=='arrow'?70:120,k))));
// images: shrink big photos, then insert as movable objects
$('#imageFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const url=URL.createObjectURL(f),i=new Image();
 i.onload=()=>{const k=Math.min(1,1600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(url);
  const w=Math.min(300,c.width);Obj.add(c.toDataURL(f.type=='image/png'?'image/png':'image/jpeg',.85),w,w*c.height/c.width)};i.src=url};
ed.addEventListener('click',e=>{const t=e.target;if(t.tagName!='IMG')return Obj.hide();
 if(!t.classList.contains('obj')){ /* older inline image: make it movable where it is */
  const r=t.getBoundingClientRect(),er=ed.getBoundingClientRect(),z=Obj.zoom(),w=t.offsetWidth,h=t.offsetHeight;History.push();
  t.className='obj';t.style.cssText=`position:absolute;width:${w}px;height:${h}px;max-width:none;max-height:none`;ed.prepend(t);Obj.place(t,(r.left-er.left)/z,(r.top-er.top)/z);Obj.select(t);return Obj.done()}
 Obj.select(t)});
let drag=null;
frame.onpointerdown=e=>{e.preventDefault();frame.setPointerCapture(e.pointerId);const o=Obj.el;History.push();
 drag={size:e.target.tagName=='I',x:e.clientX,y:e.clientY,l:o.offsetLeft,t:o.offsetTop,w:o.offsetWidth,h:o.offsetHeight,z:Obj.zoom()}};
frame.onpointermove=e=>{if(!drag)return;const o=Obj.el,dx=(e.clientX-drag.x)/drag.z,dy=(e.clientY-drag.y)/drag.z;
 if(!drag.size)Obj.place(o,drag.l+dx,drag.t+dy);
 else{const w=Math.max(20,Math.min(drag.w+dx,ed.offsetWidth-drag.l));o.style.width=w+'px';const hh=(o.dataset.shape?Math.max(10,drag.h+dy):w*drag.h/drag.w)+'px';if(o.classList.contains('tbox')){o.style.minHeight=hh;o.style.height='auto'}else o.style.height=hh}
 Obj.draw()};
frame.onpointerup=frame.onpointercancel=()=>{if(drag){drag=null;Obj.done()}};
