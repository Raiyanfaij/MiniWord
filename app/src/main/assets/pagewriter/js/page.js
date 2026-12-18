const $=s=>document.querySelector(s), ed=$('#editor');
const Page={
 sizes:{A4:[210,297],A5:[148,210],Letter:[215.9,279.4],Legal:[215.9,355.6]},
 cfg:{size:'A4',orient:'p',m:{top:20,right:18,bottom:20,left:18}},
 px:mm=>mm*96/25.4,
 dims(){let [w,h]=this.sizes[this.cfg.size]||this.sizes.A4;if(this.cfg.orient=='l')[w,h]=[h,w];return{w,h}},
 apply(){const {w,h}=this.dims(),m=this.cfg.m,p=this.px;
  $('#paper').style.width=ed.style.width=p(w)+'px';
  ed.style.padding=`${p(m.top)}px ${p(m.right)}px ${p(m.bottom)}px ${p(m.left)}px`;
  $('#pageRule').textContent=`@page{size:${w}mm ${h}mm;margin:${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm}`;
  $('#paperSize').value=this.cfg.size;$('#orient').value=this.cfg.orient;
  for(const k in m)$('#m_'+k).value=m[k];
  this.zoom();Pager.run()},
 scale:0,
 fit(){return Math.min(1,($('#desk').clientWidth-24)/this.px(this.dims().w))},
 zoom(){$('#paper').style.zoom=this.scale||this.fit()}
};
