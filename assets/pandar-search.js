(() => {
  const panel = document.querySelector('.pandar-search');
  const input = document.getElementById('pandar-query');
  const status = document.getElementById('pandar-status');
  const toc = document.getElementById('pandar-toc');
  const notes = [...document.querySelectorAll('#pandar-notes article')];
  if (!panel || !input || !status || !toc || !notes.length) return;
  const normalize = value => value.normalize('NFKC').toLowerCase()
    .replace(/[\u064A\u0649]/g, 'ی').replace(/\u0643/g, 'ک')
    .replace(/[\u0640\u064B-\u065F\u0670]/g, '').replace(/\u200c/g, ' ')
    .replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/\s+/g, ' ').trim();
  const index = notes.map((note, i) => normalize(note.querySelector('.content').innerText + ' پند ' + (i + 1)));
  function filter() {
    const query = normalize(input.value);
    const words = query ? query.split(' ') : [];
    let shown = 0;
    for (let i = 0; i < notes.length; i++) {
      notes[i].hidden = !words.every(word => index[i].includes(word));
      if (!notes[i].hidden) shown++;
    }
    status.textContent = query ? (shown ? `${shown.toLocaleString('fa-IR')} پند پیدا شد.` : 'پندی با این عبارت پیدا نشد.') : '';
  }
  input.addEventListener('input', filter);
  toc.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#pand-"]');
    if (!link) return;
    if (input.value) { input.value = ''; filter(); }
    toc.open = false;
  });
  window.addEventListener('hashchange', () => {
    const match = /^#pand-(\d+)$/.exec(location.hash);
    const target = match ? document.getElementById('pand-' + match[1]) : null;
    if (!target || !target.hidden) return;
    input.value = '';
    filter();
    target.scrollIntoView();
  });
  panel.hidden = false;
})();
