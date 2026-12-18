const Format={range:null,
 lock:false,
 keep(){const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode)||(this.lock&&s.isCollapsed))return;this.range=s.getRangeAt(0).cloneRange()},
 back(){ed.focus({preventScroll:true});if(this.range){const s=getSelection();s.removeAllRanges();s.addRange(this.range)}},
 cmd(c,v){this.back();document.execCommand('styleWithCSS',false,c!='fontSize');document.execCommand(c,false,v);const l=this.lock;this.lock=false;this.keep();this.lock=l;Pager.later()},
 size(px){this.cmd('fontSize',7);ed.querySelectorAll('font[size="7"],span[style*="xxx-large"]').forEach(e=>{e.removeAttribute('size');e.style.fontSize=px+'px'})},
 blocks(){this.back();if(!this.range)return[];return[...ed.querySelectorAll('p,h1,h2,h3,li,td')].filter(b=>this.range.intersectsNode(b))},
 spacing(v){this.blocks().forEach(b=>b.style.lineHeight=v);Pager.later()}
};
