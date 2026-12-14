(() => {
'use strict';
const poems = window.ARSANEH_POEMS || [];
if (!poems.length) return;
const pages=[];
for(const p of poems){
  const blocks=p.verses.split(/\n\s*\n/);
  let buf=[],lines=0,part=1;
  function flush(){if(buf.length){pages.push({n:p.n,title:p.title,part:part++,text:buf.join("\n\n")});buf=[];lines=0;}}
  for(const block of blocks){
    const ls=block.split("\n");
    if(lines && lines+ls.length+1>10)flush();
    if(ls.length>10){
      for(let j=0;j<ls.length;j+=10){if(lines)flush();buf=[ls.slice(j,j+10).join("\n")];lines=buf[0].split("\n").length;flush();}
    }else{buf.push(block);lines+=ls.length+1;}
  }
  flush();
}
const spread = document.getElementById('spread');
const right = spread.querySelector('.paper.right');
const left = spread.querySelector('.paper.left');
const prev = document.getElementById('prev');
const next = document.getElementById('next');
const pick = document.getElementById('pick');
const counter = document.getElementById('counter');
const compact = matchMedia('(max-width:760px)');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const fa = new Intl.NumberFormat('fa-IR', {useGrouping:false});
const firstPage = new Map();
pages.forEach((p, index) => { if (!firstPage.has(p.n)) firstPage.set(p.n,index); });
for (const poem of poems) {
  const option = document.createElement('option');
  option.value = String(firstPage.get(poem.n));
  option.textContent = fa.format(poem.n) + ' ـ ' + poem.title;
  pick.append(option);
}
let current = 0;
let flipping = null;
const size = () => compact.matches ? 1 : 2;
const start = (pos, step = size()) => Math.floor(pos / step) * step;
function fill(leaf, page, scrollTop = 0) {
  const title = leaf.querySelector('h2');
  const body = leaf.querySelector('.poem');
  title.textContent = page?.part === 1 ? page.title : '';
  title.hidden = !title.textContent;
  body.textContent = page?.text ?? '';
  body.scrollTop = scrollTop;
}
function render() {
  const step = size(), at = start(current, step);
  fill(right, pages[at]);
  fill(left, step === 2 ? pages[at + 1] : null);
  left.hidden = step === 1;
  const last = Math.min(at + step, pages.length);
  counter.textContent = step === 1 ? `صفحهٔ ${fa.format(at+1)} از ${fa.format(pages.length)}` : `صفحه‌های ${fa.format(at+1)} تا ${fa.format(last)} از ${fa.format(pages.length)}`;
  pick.value = String(firstPage.get(pages[current].n));
  prev.disabled = at === 0;
  next.disabled = at + step >= pages.length;
}
function face(page, back, scrollTop = 0) {
  const el = document.createElement('div');
  el.className = 'leaf-face' + (back ? ' back' : '');
  const title = document.createElement('h2');
  const body = document.createElement('div');
  body.className = 'poem';
  el.append(title,body);
  fill(el,page,scrollTop);
  return el;
}
function turn(delta) {
  if (flipping) return;
  const step = size(), at = start(current,step), target = at + delta*step;
  if (target < 0 || target >= pages.length) return;
  if (reduce.matches || !Element.prototype.animate) {
    current = target; render(); return;
  }
  const moving = step === 1 || delta < 0 ? right : left;
  const incoming = step === 1 ? null : delta > 0 ? pages[target] : pages[target+1];
  const underneath = step === 1 || delta < 0 ? pages[target] : pages[target+1];
  const outgoing = step === 1 || delta < 0 ? pages[at] : pages[at+1];
  const oldScroll = moving.querySelector('.poem').scrollTop;
  const leaf = document.createElement('div');
  leaf.className = 'leaf';
  leaf.setAttribute('aria-hidden','true');
  Object.assign(leaf.style,{
    left:moving.offsetLeft+'px', top:moving.offsetTop+'px',
    width:moving.offsetWidth+'px', height:moving.offsetHeight+'px',
    transformOrigin:delta>0 ? 'right center' : 'left center'
  });
  const front=face(outgoing,false);
  const back=face(incoming,true);
  leaf.append(front,back);
  spread.append(leaf);
  front.querySelector('.poem').scrollTop=oldScroll;
  fill(moving,underneath);
  spread.setAttribute('aria-busy','true');
  const animation = leaf.animate([
    {transform:'rotateY(0deg)',offset:0},
    {transform:`rotateY(${delta*88}deg)`,offset:.52},
    {transform:`rotateY(${delta*180}deg)`,offset:1}
  ],{duration:480,easing:'cubic-bezier(.36,.03,.24,1)',fill:'forwards'});
  const complete = () => {
    if (flipping?.animation !== animation) return;
    flipping = null;
    leaf.remove();
    current = target;
    render();
    spread.removeAttribute('aria-busy');
  };
  flipping = {animation,complete};
  animation.finished.then(complete,complete);
}
prev.addEventListener('click', () => turn(-1));
next.addEventListener('click', () => turn(1));
pick.addEventListener('change', () => {
  const target = Number(pick.value);
  if (!Number.isInteger(target) || !pages[target]) return;
  if (flipping) { flipping.animation.cancel(); flipping.complete(); }
  current = target; render();
});
function onLayout() {
  if (flipping) { flipping.animation.cancel(); flipping.complete(); }
  else render();
}
compact.addEventListener('change',onLayout);
reduce.addEventListener('change',onLayout);
addEventListener('resize',()=>{ if (flipping) onLayout(); },{passive:true});
addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented ||
      event.target.closest?.('select,input,textarea,[contenteditable]')) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    turn(event.key === 'ArrowLeft' ? 1 : -1);
  }
});
let gesture=null;
spread.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' && e.isPrimary && !flipping) gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
});
spread.addEventListener('pointercancel', e => { if (gesture?.id===e.pointerId) gesture=null; });
spread.addEventListener('pointerup', e => {
  if (gesture?.id!==e.pointerId) return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  gesture=null;
  if (Math.abs(dx)>=42 && Math.abs(dx)>Math.abs(dy)*1.5) turn(dx>0?1:-1);
});
document.getElementById('book-controls').hidden=false;
document.getElementById('touch-hint').hidden=!matchMedia('(pointer:coarse)').matches;
document.getElementById('book-message').hidden=true;
render();
})();
