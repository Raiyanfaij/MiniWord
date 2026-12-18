/* front/back order, select-any-object, and replace picture keeping its design */
(()=>{
const bar=$('#objBar'),mk=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onpointerdown=e=>e.preventDefault();b.onclick=fn;return b};
const zs=()=>[...ed.querySelectorAll('.obj')].map(o=>+o.style.zIndex||2);
const order=front=>()=>{const o=Obj.el;if(!o)return;o.style.zIndex=front?Math.max(2,...zs())+1:Math.min(-1,...zs())-1;Obj.done()};
const replace=mk('Replace picture',()=>$('#swapFile').click());
bar.append(mk('Bring to front',order(true)),mk('Send behind text',order(false)),replace);
$('#insert').prepend(mk('Select object',()=>{const all=[...ed.querySelectorAll('.obj')];if(!all.length)return alert('কোনো অবজেক্ট নেই');
 const o=all[(all.indexOf(Obj.el)+1)%all.length];o.scrollIntoView({block:'center'});Obj.select(o)}));
const pick=Obj.select.bind(Obj);Obj.select=function(o){pick(o);replace.hidden=!!o.dataset.shape};

const file=Object.assign(document.createElement('input'),{type:'file',accept:'image/*',id:'swapFile',hidden:true});document.body.append(file);
file.onchange=()=>{const f=file.files[0];file.value='';const o=Obj.el;if(!f||!o||o.dataset.shape)return;
 const url=URL.createObjectURL(f),img=new Image();
 img.onload=()=>{URL.revokeObjectURL(url);const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  // same box, mask, border and rotation; only the picture inside changes
  const s=o.dataset.crop?JSON.parse(o.dataset.crop):{rot:0,mask:'none',border:''};
  Object.assign(s,{x:0,y:0,w:1,h:1,ratio:o.offsetWidth/o.offsetHeight});
  o.dataset.orig=c.toDataURL('image/jpeg',.9);Crop.o=o;Crop.s=s;Crop.img=new Image();
  Crop.img.onload=()=>{Crop.turn();Crop.fit();Crop.apply()};Crop.img.src=o.dataset.orig};
 img.src=url};
})();
