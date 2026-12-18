/* crop, mask to a shape, rotate and border for pictures; the original is kept */
const Crop={o:null,img:null,
 masks:{none:'M0 0H100V100H0Z',circle:Obj.paths.circle,rounded:'M12 0H88Q100 0 100 12V88Q100 100 88 100H12Q0 100 0 88V12Q0 0 12 0Z',triangle:'M50 0L100 100H0Z',diamond:'M50 0L100 50L50 100L0 50Z',hexagon:'M25 0H75L100 50L75 100H25L0 50Z',star:'M50 0L62 36H100L69 59L81 97L50 74L19 97L31 59L0 36H38Z',heart:'M50 100C-30 50 5-15 50 20C95-15 130 50 50 100Z'},
 s:null,
 open(o){this.o=o;const d=o.dataset;d.orig=d.orig||o.getAttribute('src');
  this.s=d.crop?JSON.parse(d.crop):{x:0,y:0,w:1,h:1,rot:0,mask:'none',border:'',ratio:0};
  this.img=new Image();this.img.onload=()=>{ui.hidden=false;$('#mask').value=this.s.mask;$('#edge').value=this.s.border;$('#ratio').value=this.s.ratio;this.turn()};this.img.src=d.orig},
 turn(){const i=this.img,side=this.s.rot%2,k=Math.min(1,1600/Math.max(i.width,i.height)),w=i.width*k,h=i.height*k;
  cv.width=side?h:w;cv.height=side?w:h;const c=cv.getContext('2d');c.translate(cv.width/2,cv.height/2);c.rotate(this.s.rot*Math.PI/2);c.drawImage(i,-w/2,-h/2,w,h);this.draw()},
 draw(){const s=this.s;Object.assign(area.style,{left:s.x*100+'%',top:s.y*100+'%',width:s.w*100+'%',height:s.h*100+'%'});
  area.querySelector('path').setAttribute('d',this.masks[s.mask])},
 fit(){const r=+this.s.ratio;if(r){const c=cv.width/cv.height;const w=Math.min(1,r/c),h=Math.min(1,c/r);Object.assign(this.s,{w,h,x:(1-w)/2,y:(1-h)/2})}this.draw()},
 apply(){const s=this.s,out=document.createElement('canvas');out.width=Math.max(1,Math.round(s.w*cv.width));out.height=Math.max(1,Math.round(s.h*cv.height));
  const c=out.getContext('2d'),shape=new Path2D();shape.addPath(new Path2D(this.masks[s.mask]),new DOMMatrix().scale(out.width/100,out.height/100));
  c.save();c.clip(shape);c.drawImage(cv,s.x*cv.width,s.y*cv.height,out.width,out.height,0,0,out.width,out.height);c.restore();
  if(s.border){c.clip(shape);c.strokeStyle=s.border;c.lineWidth=Math.max(out.width,out.height)/30;c.stroke(shape)}
  const png=s.mask!='none'||/^data:image\/png/.test(this.o.dataset.orig),o=this.o,w=o.offsetWidth;History.push();
  o.onload=()=>{o.onload=null;Obj.place(o,o.offsetLeft,o.offsetTop);Obj.done()};
  o.dataset.crop=JSON.stringify(s);o.style.height=w*out.height/out.width+'px';o.src=out.toDataURL(png?'image/png':'image/jpeg',.9);ui.hidden=true}
};
const ui=Object.assign(document.createElement('div'),{id:'crop',hidden:true});
const options=list=>list.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
ui.innerHTML=`<div id="stage"><div id="frame"><canvas></canvas><div id="area"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path/></svg><i data-k="nw"></i><i data-k="ne"></i><i data-k="sw"></i><i data-k="se"></i></div></div></div>
<div class="row"><select id="mask" aria-label="Shape">${options(Object.keys(Crop.masks).map(k=>[k,k=='none'?'No shape':k]))}</select>
<select id="ratio" aria-label="Ratio">${options([[0,'Free'],[1,'1:1'],[4/3,'4:3'],[3/4,'3:4'],[16/9,'16:9'],[35/45,'Passport']])}</select>
<select id="edge" aria-label="Border">${options([['','No border'],['#ffffff','White'],['#000000','Black'],['#1d4e89','Blue'],['#c9a227','Gold']])}</select></div>
<div class="row"><button id="rot">Rotate</button><button id="reset">Reset</button><button id="cancel">Cancel</button><button id="use">Apply</button></div>`;
document.body.append(ui);
const cv=ui.querySelector('canvas'),area=ui.querySelector('#area');
document.head.insertAdjacentHTML('beforeend',`<style>#crop{position:fixed;inset:0;z-index:9;background:#111;display:flex;flex-direction:column;gap:8px;padding:12px}#crop[hidden]{display:none}
#stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}#frame{position:relative;overflow:hidden;line-height:0}#frame canvas{max-width:calc(100vw - 24px);max-height:calc(100vh - 170px)}
#area{position:absolute;box-shadow:0 0 0 2000px #000a;outline:1px solid #fff;touch-action:none}#area svg{width:100%;height:100%}#area path{fill:none;stroke:#fff;stroke-width:2;vector-effect:non-scaling-stroke}
#area i{position:absolute;width:32px;height:32px;border:4px solid #4da3ff}#area [data-k=nw]{left:0;top:0;border-width:4px 0 0 4px}#area [data-k=ne]{right:0;top:0;border-width:4px 4px 0 0}#area [data-k=sw]{left:0;bottom:0;border-width:0 0 4px 4px}#area [data-k=se]{right:0;bottom:0;border-width:0 4px 4px 0}
#crop .row{display:flex;gap:6px}#crop .row>*{flex:1;min-width:0}</style>`);
$('#mask').onchange=e=>{Crop.s.mask=e.target.value;Crop.draw()};
$('#edge').onchange=e=>Crop.s.border=e.target.value;
$('#ratio').onchange=e=>{Crop.s.ratio=+e.target.value;Crop.fit()};
$('#rot').onclick=()=>{Object.assign(Crop.s,{rot:(Crop.s.rot+1)%4,x:0,y:0,w:1,h:1});Crop.turn();Crop.fit()};
$('#reset').onclick=()=>{Crop.s={x:0,y:0,w:1,h:1,rot:0,mask:'none',border:'',ratio:0};$('#mask').value='none';$('#edge').value='';$('#ratio').value=0;Crop.turn()};
$('#cancel').onclick=()=>ui.hidden=true;$('#use').onclick=()=>Crop.apply();
let grab=null;
area.onpointerdown=e=>{e.preventDefault();area.setPointerCapture(e.pointerId);grab={k:e.target.dataset.k,px:e.clientX,py:e.clientY,...Crop.s}};
area.onpointerup=area.onpointercancel=()=>grab=null;
area.onpointermove=e=>{if(!grab)return;const g=grab,s=Crop.s,b=cv.getBoundingClientRect(),dx=(e.clientX-g.px)/b.width,dy=(e.clientY-g.py)/b.height,clamp=(v,a,z)=>Math.max(a,Math.min(v,z));
 if(!g.k){s.x=clamp(g.x+dx,0,1-g.w);s.y=clamp(g.y+dy,0,1-g.h)}
 else{const left=g.k[1]=='w',top=g.k[0]=='n',ax=left?g.x+g.w:g.x,ay=top?g.y+g.h:g.y,mw=left?ax:1-ax,mh=top?ay:1-ay;
  let w=clamp(g.w+(left?-dx:dx),.05,mw),h=clamp(g.h+(top?-dy:dy),.05,mh);
  if(+s.ratio){const f=cv.width/cv.height/s.ratio;h=w*f;if(h>mh){h=mh;w=h/f}}
  Object.assign(s,{w,h,x:left?ax-w:ax,y:top?ay-h:ay})}
 Crop.draw()};
// the button shows only for pictures, the colour tools only for shapes
const cropButton=Object.assign(document.createElement('button'),{textContent:'✂ Crop / Shape',onclick:()=>Crop.open(Obj.el)});
$('#objBar').prepend(cropButton);
const selectObj=Obj.select.bind(Obj);
Obj.select=o=>{selectObj(o);const shape=!!o.dataset.shape;cropButton.hidden=shape;[...$('#objBar').children].slice(1,4).forEach(b=>b.hidden=!shape)};
