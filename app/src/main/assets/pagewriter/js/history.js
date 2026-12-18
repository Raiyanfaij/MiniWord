const History={list:[],i:-1,
 html(){return Pager.clean(ed.cloneNode(true)).innerHTML},
 push(){const h=this.html();if(h===this.list[this.i])return;this.list.splice(++this.i);this.list.push(h);if(this.list.length>60){this.list.shift();this.i--}},
 go(d){if(d<0){clearTimeout(Pager.timer);this.push()}const h=this.list[this.i+d];if(h===undefined)return;this.i+=d;ed.innerHTML=h;Pager.run();Files.autosave()},
 reset(){this.list=[];this.i=-1;this.push()}
};
