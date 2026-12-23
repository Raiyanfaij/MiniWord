const Files={KEY:'pagewriter-doc',
 data(){return{app:'pagewriter',version:1,title:$('#title').value,page:Page.cfg,html:History.html(),css:typeof Styles!='undefined'?Styles.css('body'):''}},
 safe(html){const d=new DOMParser().parseFromString(html,'text/html');
  d.querySelectorAll('script,style,iframe,object,embed,link,meta,base,form,svg,math').forEach(e=>e.remove());
  d.querySelectorAll('*').forEach(e=>[...e.attributes].forEach(a=>{if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))e.removeAttribute(a.name)}));return d.body.innerHTML},
 load(d){$('#title').value=d.title||'Untitled';const p=d.page||{},m=p.m||{};for(const k in Page.cfg.m)if(Number.isFinite(+m[k]))Page.cfg.m[k]=+m[k];
  if(Page.sizes[p.size])Page.cfg.size=p.size;Page.cfg.orient=p.orient=='l'?'l':'p';
  ed.innerHTML=this.safe(d.html||'')||'<p><br></p>';Page.apply();History.reset()},
 autosave(){if(window.Android)return Android.autosave(JSON.stringify(this.data()));try{localStorage.setItem(this.KEY,JSON.stringify(this.data()))}catch(e){$('#status').textContent='Autosave failed. Use Save project.'}},
 download(text,ext,type){if(window.Android)return Android.save(($('#title').value||'document')+ext,type,text);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=($('#title').value||'document')+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
 save(){this.download(JSON.stringify(this.data()),'.pwdoc','application/json')},
 doc(){const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),m=Page.cfg.m,{w,h}=Page.dims();
  return`<!doctype html><html><head><meta charset="utf-8"><title>${esc($('#title').value)}</title><style>@page{size:${w}mm ${h}mm;margin:${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm}body{font:12pt/1.5 'Noto Serif',serif}table{width:100%;border-collapse:collapse}td{border:1px solid #333;padding:4px}img{max-width:100%}.pb{page-break-after:always}${typeof Styles!='undefined'?Styles.css('body'):''}</style></head><body>${History.html()}</body></html>`},
 async open(f){const t=await f.text();try{
   if(f.name.endsWith('.pwdoc'))this.load(JSON.parse(t));
   else this.load({title:f.name.replace(/\.\w+$/,''),html:/\.txt$/i.test(f.name)?t.split('\n').map(l=>'<p>'+(l.replace(/&/g,'&amp;').replace(/</g,'&lt;')||'<br>')+'</p>').join(''):t});
   this.autosave()}catch(e){alert('This file could not be opened.')}}
};
