(() => {
  'use strict';
  let current = 1;
  let request = 0;
  let activeFetch;
  const labels = ['', 'من هستم، نیستم', 'از عشق تا آگاهی', 'عهد سرنوشت', 'وسوسه و اختیار', 'در کشاکش وسوسه', 'نقاب‌های وسوسه', 'بذر بدگمانی', 'میان خشم و یقین', 'آنچه شنیده شد، آنچه گذشت', 'آن‌سوی صدا', 'یک روز معمولی', 'شناخت خانواده', 'مرور خاطرات پرهام در تنهایی'];
  const numbers = ['', 'اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم', 'یازدهم', 'دوازدهم', 'سیزدهم'];
  const lastChapter = labels.length - 1;
  const content = document.getElementById('content');
  const heading = document.getElementById('heading');
  const prev = document.getElementById('prev');
  const next = document.getElementById('next');
  const tabs = [...document.querySelectorAll('[data-ch]')];
  const paragraph = text => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  };
  function render(parts) {
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (part.trim() === '***') {
        const divider = document.createElement('div');
        divider.className = 'divider';
        divider.setAttribute('aria-hidden', 'true');
        divider.textContent = '✦ ✦ ✦';
        frag.append(divider);
      } else if (/^بخش (نخست|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم) \|/.test(part.trim())) {
        const sub = document.createElement('h3');
        sub.textContent = part.trim();
        frag.append(sub);
      } else {
        const p = document.createElement('p');
        part.split('\n').forEach((line,i) => {
          if (i) p.append(document.createElement('br'));
          p.append(document.createTextNode(line));
        });
        frag.append(p);
      }
    }
    content.replaceChildren(frag);
  }
  async function load(n) {
    if (!Number.isInteger(n) || n < 1 || n > lastChapter) return;
    current = n;
    activeFetch?.abort();
    activeFetch = new AbortController();
    const id = ++request;
    const path = 'book/chapters/chapter-' + String(n).padStart(2, '0') + '.html';
    for (const button of tabs) {
      const isCurrent = Number(button.dataset.ch) === n;
      button.classList.toggle('active', isCurrent);
      if (isCurrent) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    heading.textContent = 'فصل ' + numbers[n] + ' | ' + labels[n];
    content.replaceChildren(paragraph('در حال بارگذاری…'));
    prev.disabled = n === 1;
    next.disabled = n === lastChapter;
    content.setAttribute('aria-busy','true');
    try {
      const response = await fetch(path, {signal:activeFetch.signal});
      if(!response.ok) throw Error('HTTP '+response.status);
      const html = await response.text();
      if(id !== request) return;
      const chapter = new DOMParser().parseFromString(html, 'text/html').querySelector('.source-text');
      const parts = chapter?.textContent.trim().split(/\n\s*\n/).slice(1);
      if(!parts?.length) throw Error('No chapter text');
      render(parts);
      history.replaceState(null, '', '#chapter-' + n);
    } catch (error) {
      if(id !== request || error.name === 'AbortError') return;
      const p = paragraph('متن این فصل در کتاب‌خوان بارگذاری نشد. ');
      const fallback = document.createElement('a');
      fallback.href = path;
      fallback.textContent = 'خواندن همین فصل در صفحهٔ مستقل';
      p.append(fallback);
      content.replaceChildren(p);
    } finally {
      if(id === request) content.removeAttribute('aria-busy');
    }
  }
  function navigate(n) {
    load(n);
    window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  tabs.forEach(b => b.addEventListener('click', () => load(Number(b.dataset.ch))));
  prev.addEventListener('click', () => navigate(current-1));
  next.addEventListener('click', () => navigate(current+1));
  const fromHash = () => {
    const n = Number(/^#chapter-([1-9]\d*)$/.exec(location.hash)?.[1]);
    load(n >= 1 && n <= lastChapter ? n : 1);
  };
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
