/* Used by "Post to Template": shows page 1 whole on screen so the app can take its picture. */
const Snap={
 prepare(){document.body.classList.add('snap');Obj.hide();ed.blur();getSelection().removeAllRanges();
  Page.apply('print');const d=$('#desk'),{w,h}=Page.dims();
  Page.scale=Math.min(d.clientWidth/Page.px(w),d.clientHeight/Page.px(h))*.995;Page.zoom();d.scrollTop=0;d.scrollLeft=0;
  const r=$('#sheets').firstElementChild.getBoundingClientRect(),k=window.devicePixelRatio||1;
  return{l:Math.floor(r.left*k),t:Math.floor(r.top*k),w:Math.ceil(r.width*k),h:Math.ceil(r.height*k)}},
 restore(){document.body.classList.remove('snap');Page.scale=0;Page.apply()}
};
document.head.insertAdjacentHTML('beforeend','<style>body.snap header,body.snap footer,body.snap #findBar{display:none!important}body.snap #desk{padding:0;overflow:hidden}body.snap #paper{margin:0 auto}</style>');
