/* Shapes gallery like MS Word: lines and outline shapes first, then filled shapes, Cancel at the bottom */
(()=>{
Object.assign(Obj.paths,{arrowline:'M2 50H90M68 26L98 50L68 74',darrowline:'M2 50H98M24 26L2 50L24 74M76 26L98 50L76 74',ring:'M50 2A48 48 0 1 1 49.9 2Z M50 24A26 26 0 1 0 50.1 24Z'});
Obj.src=function(k,line,fill,w){return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${this.paths[k]}" fill="${fill}" fill-rule="evenodd" stroke="${line}" stroke-width="${w}" vector-effect="non-scaling-stroke"/></svg>`)};
const LINES=['line','arrowline','darrowline'];
const SHAPES=['rect','rrect','circle','ring','triangle','rtriangle','diamond','pentagon','hexagon','octagon','star','heart','plus','callout','cloud','moon','bolt','parallel','trapezoid','arrow','larrow','uarrow','darrow'];
const SQUARE=/^(circle|ring|star|heart|plus|diamond|pentagon|hexagon|octagon|moon|bolt|cloud)$/;
const size=k=>LINES.includes(k)?[180,26]:SQUARE.test(k)?[120,120]:/arrow$/.test(k)&&k!='arrow'?[100,100]:k=='arrow'?[170,80]:[160,100];
const el=document.createElement('div');el.id='gal';el.hidden=true;document.body.append(el);
document.head.insertAdjacentHTML('beforeend',`<style>#gal{position:fixed;inset:0;z-index:10;background:#0008;display:flex;align-items:flex-end}#gal[hidden]{display:none}
#gal .sheet{background:#fff;width:100%;max-height:78vh;overflow:auto;border-radius:14px 14px 0 0;padding:12px 12px calc(12px + env(safe-area-inset-bottom))}
#gal h4{margin:10px 0 6px}#gal .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}#gal .grid button{height:56px;padding:4px;background:#fff}#gal img{width:100%;height:100%;object-fit:contain}
#gal .cancel{position:sticky;bottom:0;width:100%;margin-top:10px;background:#fff}</style>`);
const open=mode=>{const box=mode=='box',line=box?'#1d4e89':'#2f528f',fill=box?'#d9e2f3':'#4472c4';
 const cell=(k,f)=>`<button data-k="${k}" data-f="${f?1:0}" aria-label="${k}"><img alt="" src="${Obj.src(k,f?line:'#1d4e89',f?fill:'none',2)}"></button>`;
 el.innerHTML=`<div class="sheet"><b>${box?'Text box':'Shapes'}</b>${box?'':`<h4>Lines</h4><div class="grid">${LINES.map(k=>cell(k,0)).join('')}</div>`}
 <h4>Outline</h4><div class="grid">${SHAPES.map(k=>cell(k,0)).join('')}</div><h4>Filled</h4><div class="grid">${SHAPES.map(k=>cell(k,1)).join('')}</div><button class="cancel">Cancel</button></div>`;
 el.querySelector('.cancel').onclick=()=>el.hidden=true;
 el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,f=b.dataset.f=='1';el.hidden=true;
  if(box){Obj.addBox(k);const o=Obj.el;if(f){o.dataset.fill=fill;o.dataset.line=line}Obj.paint();Obj.done();return}
  const[w,h]=size(k),ln=f?line:'#1d4e89';Obj.add(Obj.src(k,ln,f?fill:'none',2),w,h,k);const o=Obj.el;o.dataset.line=ln;o.dataset.fill=f?fill:'none';o.dataset.w=2;Obj.paint();Obj.done()});
 el.hidden=false};
// replace the old quick buttons and drop-down menus with two buttons
const panel=$('#insert');
[...panel.children].forEach(c=>{if((c.tagName=='BUTTON'&&/^(╱|▭|◯|△|⇨|☆)/.test(c.textContent))||(c.tagName=='SELECT'&&/Text box…|More shapes…/.test(c.options[0].text)))c.remove()});
const mk=(t,m)=>{const b=document.createElement('button');b.textContent=t;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>open(m);return b};
panel.prepend(mk('Shapes','shape'),mk('Text box','box'));
})();
