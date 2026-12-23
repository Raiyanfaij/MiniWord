/* Text size: [ − ] number [ + ]; tap the number for the usual sizes or type any size */
(()=>{
const sel=$('#size');sel.style.display='none';
const ctl=document.createElement('div');ctl.id='sizeCtl';ctl.innerHTML='<button id="szm" aria-label="Smaller">−</button><button id="szn">16</button><button id="szp" aria-label="Larger">+</button>';sel.before(ctl);
document.head.insertAdjacentHTML('beforeend',`<style>#sizeCtl{display:flex;flex:none}#sizeCtl button{min-width:40px;border-radius:0}#sizeCtl #szm{border-radius:6px 0 0 6px}#sizeCtl #szp{border-radius:0 6px 6px 0}#szn{min-width:52px;font-weight:700}
#szs{position:fixed;inset:0;z-index:10;background:#0008;display:flex;align-items:flex-end}#szs[hidden]{display:none}#szs .sheet{background:#fff;width:100%;padding:12px 12px calc(12px + env(safe-area-inset-bottom));border-radius:14px 14px 0 0;display:grid;gap:10px}
#szs .chips{display:flex;flex-wrap:wrap;gap:6px}#szs .chips button{min-width:52px}#szs .row{display:flex;gap:8px}#szs .row>*{flex:1;min-width:0;height:44px;font-size:16px}</style>`);
const num=()=>parseFloat(sel.value)||16,show=()=>{$('#szn').textContent=Math.round(num())};
const set=v=>{v=Math.max(1,Math.min(500,Math.round(v)));if(![...sel.options].some(o=>+o.value==v))sel.add(new Option(v+' px',v));sel.value=v;Format.size(v);show()};
const step=(v,dir)=>{const s=v<20?1:v<60?2:v<200?5:10;return dir>0?(Math.floor(v/s)+1)*s:(Math.ceil(v/s)-1)*s};
let hold=0,rep=0;const stop=()=>{clearTimeout(hold);clearInterval(rep)};
for(const[id,dir]of[['szm',-1],['szp',1]]){const b=$('#'+id);
 b.onpointerdown=e=>{e.preventDefault();const go=()=>set(step(num(),dir));go();hold=setTimeout(()=>rep=setInterval(go,90),450)};
 b.onpointerup=b.onpointerleave=b.onpointercancel=stop}
const sheet=document.createElement('div');sheet.id='szs';sheet.hidden=true;
sheet.innerHTML=`<div class="sheet"><b>Text size</b><div class="chips">${[8,9,10,11,12,14,16,18,20,22,24,26,28,32,36,40,48,56,64,72,96,120,150,200,300].map(n=>`<button data-n="${n}">${n}</button>`).join('')}</div>
<div class="row"><input id="szi" type="number" min="1" max="500" inputmode="numeric" placeholder="Custom size"><button id="szok">OK</button><button id="szx">Close</button></div></div>`;
document.body.append(sheet);
sheet.querySelectorAll('button').forEach(b=>b.onpointerdown=e=>e.preventDefault());
sheet.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{sheet.hidden=true;set(+b.dataset.n)});
$('#szx').onclick=()=>sheet.hidden=true;
$('#szok').onclick=()=>{const v=+$('#szi').value;if(v>=1&&v<=500){sheet.hidden=true;set(v)}else alert('১ থেকে ৫০০ এর মধ্যে সাইজ দিন')};
$('#szn').onpointerdown=e=>e.preventDefault();
$('#szn').onclick=()=>{$('#szi').value=Math.round(num());sheet.hidden=false};
document.addEventListener('selectionchange',show);
const c=Format.cmd.bind(Format);Format.cmd=(a,b)=>{c(a,b);show()};
show();
})();
