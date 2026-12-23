/* List styles (numbers, Bengali digits, Bengali letters, bullets) and Bengali digits for page numbers */
const LIST_CSS=`@counter-style bn-letters{system:alphabetic;symbols:"ক" "খ" "গ" "ঘ" "ঙ" "চ" "ছ" "জ" "ঝ" "ঞ" "ট" "ঠ" "ড" "ঢ" "ণ" "ত" "থ" "দ" "ধ" "ন" "প" "ফ" "ব" "ভ" "ম" "য" "র" "ল" "শ" "ষ" "স" "হ";suffix:". "}
@counter-style bn-letters-paren{system:extends bn-letters;suffix:") "}@counter-style bn-num-paren{system:extends bengali;suffix:") "}@counter-style dec-paren{system:extends decimal;suffix:") "}@counter-style alpha-paren{system:extends lower-alpha;suffix:") "}
@counter-style b-tick{system:cyclic;symbols:"✔";suffix:" "}@counter-style b-arrow{system:cyclic;symbols:"➤";suffix:" "}@counter-style b-star{system:cyclic;symbols:"★";suffix:" "}@counter-style b-dash{system:cyclic;symbols:"–";suffix:" "}@counter-style b-diamond{system:cyclic;symbols:"◆";suffix:" "}`;
(()=>{
const st=document.createElement('style');st.id='listStyles';st.textContent=LIST_CSS;document.head.append(st);
const groups={'Numbers':[['decimal','1. 2. 3.'],['dec-paren','1) 2) 3)'],['bengali','১. ২. ৩.'],['bn-num-paren','১) ২) ৩)'],['bn-letters','ক. খ. গ.'],['bn-letters-paren','ক) খ) গ)'],['lower-alpha','a. b. c.'],['alpha-paren','a) b) c)'],['upper-alpha','A. B. C.'],['lower-roman','i. ii. iii.'],['upper-roman','I. II. III.']],
 'Bullets':[['disc','● Dot'],['circle','○ Circle'],['square','■ Square'],['b-tick','✔ Tick'],['b-arrow','➤ Arrow'],['b-star','★ Star'],['b-dash','– Dash'],['b-diamond','◆ Diamond']]};
const sel=document.createElement('select');sel.id='listStyle';sel.setAttribute('aria-label','List style');
sel.innerHTML='<option value="">List style</option>'+Object.entries(groups).map(([g,l])=>`<optgroup label="${g}">${l.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</optgroup>`).join('');
const after=$('#home [data-cmd=insertOrderedList]');after.after(sel);
const listAt=()=>{const r=Format.range;let n=r&&r.startContainer;n=n&&(n.nodeType==1?n:n.parentElement);return n&&ed.contains(n)?n.closest('ul,ol'):null};
sel.onchange=()=>{const v=sel.value;if(!v)return;Format.back();
 if(!listAt())Format.cmd(/^(disc|circle|square|b-)/.test(v)?'insertUnorderedList':'insertOrderedList');
 const l=listAt();if(l){l.style.listStyleType=v;Pager.later()}};
document.addEventListener('selectionchange',()=>{if(Format.lock&&getSelection().isCollapsed)return;const l=listAt();sel.value=l?(l.style.listStyleType||(l.tagName=='UL'?'disc':'decimal')):''});

// page numbers in Bengali digits
const dg=document.createElement('select');dg.innerHTML='<option value="">Digits: 0 1 2 3</option><option value="bn">Digits: ০ ১ ২ ৩</option>';
dg.onchange=()=>{const h=Page.cfg.hf||(Page.cfg.hf={});h.digits=dg.value;Pager.run();Files.autosave()};
$('#more').append(dg);
document.addEventListener('selectionchange',()=>{if($('#more').classList.contains('on'))dg.value=(Page.cfg.hf&&Page.cfg.hf.digits)||''});
})();
