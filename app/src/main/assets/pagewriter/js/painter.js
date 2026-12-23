/* Format painter: copy the look of some text, then paste it onto other text */
const Painter=(()=>{
 const start=()=>{const r=Format.range;let n=r&&r.startContainer;if(n&&n.nodeType==3)n=n.parentElement;return n&&ed.contains(n)?n:null};
 const grab=()=>{const n=start();if(!n)return null;Format.back();const c=getComputedStyle(n),b=n.closest('p,h1,h2,h3,li,td')||n,q=x=>document.queryCommandState(x);
  const font=c.fontFamily.split(',')[0].replace(/["']/g,'').trim();
  return{font,size:Math.round(parseFloat(c.fontSize)),color:ColorPicker.rgb(c.color)||'#000000',bold:q('bold'),italic:q('italic'),underline:q('underline'),strike:q('strikeThrough'),
   bg:ColorPicker.rgb(document.queryCommandValue('hiliteColor')),align:getComputedStyle(b).textAlign,lh:b.style.lineHeight||'',after:Math.round(parseFloat(getComputedStyle(b).marginBottom))||0}};
 let saved=null;
 const copy=Object.assign(document.createElement('button'),{textContent:'Copy format',onpointerdown:e=>e.preventDefault()});
 const cancel=Object.assign(document.createElement('button'),{textContent:'✕',hidden:true,onpointerdown:e=>e.preventDefault()});
 const reset=()=>{saved=null;copy.textContent='Copy format';copy.classList.remove('active');cancel.hidden=true};
 copy.onclick=()=>{
  if(!saved){saved=grab();if(!saved)return alert('আগে যে লেখা থেকে ফরম্যাট নিতে চান সেখানে ট্যাপ করুন বা সিলেক্ট করুন');
   copy.textContent='Paste format';copy.classList.add('active');cancel.hidden=false;return}
  const r=Format.range;if(!r||r.collapsed)return alert('যে লেখায় ফরম্যাট বসাতে চান সেটা সিলেক্ট করুন (বাতিল করতে ✕)');
  const s=saved;Format.cmd('fontName',s.font);Format.size(s.size);Format.cmd('foreColor',s.color);
  for(const[cmd,key]of[['bold','bold'],['italic','italic'],['underline','underline'],['strikeThrough','strike']]){Format.back();if(document.queryCommandState(cmd)!==s[key])Format.cmd(cmd)}
  Format.cmd('hiliteColor',s.bg||'transparent');
  const al={left:'justifyLeft',center:'justifyCenter',right:'justifyRight',justify:'justifyFull'}[s.align];if(al)Format.cmd(al);
  if(s.lh)Format.blocks().forEach(b=>b.style.lineHeight=s.lh);
  reset();Pager.later()};
 cancel.onclick=reset;
 const all=[...$('#home').children].find(b=>b.textContent=='Select all');
 if(all)all.before(copy,cancel);else $('#home').append(copy,cancel);
 return{grab};
})();
