(() => {
  'use strict';
  const actions=document.getElementById('ars-share-actions');
  if(!actions) return;
  const share=document.getElementById('ars-share');
  const copy=document.getElementById('ars-copy');
  const status=document.getElementById('ars-share-status');
  const fallback=document.getElementById('ars-copy-fallback');
  const field=document.getElementById('ars-copy-text');
  const title='ارسانه | شعر، پند و داستانِ اسماعیل فرحمند';
  const text='ارسانه، خانهٔ شعر، پندارنامه و داستان‌های اسماعیل فرحمند. مطالعهٔ آنلاین برای همه رایگان است.';
  const url=new URL('/',location.origin).href;
  const ready=text+'\n'+url;
  field.value=ready;
  actions.hidden=false;
  share.hidden=typeof navigator.share!=='function';
  share.addEventListener('click',async ()=>{
    try { await navigator.share({title,text,url}); }
    catch(error) { if(error.name!=='AbortError') status.textContent='اشتراک باز نشد. می‌توانید متن و پیوند را کپی کنید.'; }
  });
  copy.addEventListener('click',async ()=>{
    try { await navigator.clipboard.writeText(ready); status.textContent='متن معرفی و پیوند کپی شد.'; fallback.hidden=true; }
    catch { fallback.hidden=false; field.focus(); field.select(); status.textContent='متن و پیوند آمادهٔ کپی دستی است.'; }
  });
})();
