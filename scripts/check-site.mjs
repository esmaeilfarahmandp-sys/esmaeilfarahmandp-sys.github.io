// ارسانه — اعتبارسنجی ایستای وب‌سایت بدون نیاز به بستهٔ خارجی.
import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const escapeHTML = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const source = read('assets/arsaneh-poems-data.js');
assert(source.startsWith('window.ARSANEH_POEMS='), 'Poem data prefix missing');
const poems = JSON.parse(source.slice('window.ARSANEH_POEMS='.length).replace(/;\s*$/, ''));
assert(poems.length > 0, 'No published poems');
const book = read('poems.html');
const text = read('poems-text.html');
const home = read('index.html');

for (const [idx, poem] of poems.entries()) {
  const n = idx + 1;
  assert.equal(poem.n, n, `Poem number mismatch at ${n}`);
  assert(poem.title && poem.verses, `Empty poem ${n}`);
  assert(text.includes(`<article id="poem-${n}"><h2>${escapeHTML(poem.title)}</h2><p>${escapeHTML(poem.verses)}</p>`),
    `Full-text page does not match approved poem ${n}`);
  assert(text.includes(`href="#poem-${n}"`), `Poem ${n} missing from navigation`);
}
function checkStructuredList(html, path) {
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert(m, `No JSON-LD in ${path}`);
  const j = JSON.parse(m[1]);
  assert.equal(j.mainEntity.numberOfItems, poems.length, `Wrong structured count in ${path}`);
  assert.equal(j.mainEntity.itemListElement.length, poems.length, `Wrong item list in ${path}`);
}
checkStructuredList(book, 'poems.html');
checkStructuredList(text, 'poems-text.html');
assert(/src="assets\/arsaneh-poems-data\.js(?:\?v=\d+)?"/.test(book), 'Illustrated book is not reading the approved poem data');
assert(home.includes('href="privacy.html"'), 'Home privacy link missing');

for (const page of ['index.html', 'poems-text.html', 'poems.html', 'sayings-text.html', 'sayings-book.html', 'book-preview.html']) {
  const body = read(page);
  assert.equal((body.match(/assets\/arsaneh-analytics\.js/g) || []).length, 1,
    `Analytics loader missing or duplicated: ${page}`);
}
const sitemap = read('sitemap.xml');
for (const path of ['/', '/poems.html', '/poems-text.html', '/sayings-book.html', '/sayings-text.html', '/privacy.html', '/book-reader.html', '/book-coming-soon.html']) {
  assert(sitemap.includes(`<loc>https://esmaeilfarahmandp-sys.github.io${path}</loc>`),
    `Sitemap missing ${path}`);
}
// Only real public pages belong in the sitemap; downloadable archives stay outside the site.
assert(!fs.existsSync('downloads'), 'Site must not contain downloadable archive copies');
assert(!sitemap.includes('/downloads/'), 'Sitemap must not advertise archived downloads');
for (const p of ['book-reader.html','book-coming-soon.html']) {
  const html = read(p);
  const canonical = '<link rel="canonical" href="https://esmaeilfarahmandp-sys.github.io/' + p + '">';
  assert(html.includes(canonical), 'Canonical missing in ' + p);
}
assert(/<loc>https:\/\/esmaeilfarahmandp-sys\.github\.io\/<\/loc>\s*<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sitemap), 'Homepage sitemap lastmod is missing');
// Verify discoverability and canonical consistency; do not alter the literary texts.
assert(home.includes('<meta property="og:site_name" content="ارسانه">'), 'Site name metadata missing');
assert(home.includes('خانهٔ پندار و گفتار'), 'Pandarnamah discovery phrase missing');
assert(home.includes('href="poems-text.html"'), 'Searchable poems link missing');
assert(home.includes('href="sayings-text.html"'), 'Searchable sayings link missing');
assert(read('sayings-text.html').includes('خانهٔ پندار و گفتار'), 'Pandarnamah descriptive heading missing');
for (const p of ['index.html', 'sayings-text.html', 'sayings-book.html', 'poems-text.html']) {
  const html = read(p);
  const canonical = '<link rel="canonical" href="https://esmaeilfarahmandp-sys.github.io/' + (p === 'index.html' ? '' : p) + '">';
  assert(html.includes(canonical), 'Canonical missing in ' + p);
}
const feed = read('feed.xml');
assert(feed.includes(`#poem-${poems.length}`), 'RSS latest poem is stale');
assert(read('book-preview.html').includes('اسماعیل فرحمند'), 'Author name typo in preview');
console.log(`PASS: ${poems.length} poems, SEO index, accessible text, analytics hook, and sitemap validated.`);

// Both reading modes must display the same full, numbered collection.
const pandarSource = read('assets/arsaneh-sayings-data.js');
const pandarItems = JSON.parse(pandarSource.replace(/^window\.ARSANEH_SAYINGS=/, '').replace(/;\s*$/, ''));
const pandarPage = read('sayings-text.html');
const pandarArticles = [...pandarPage.matchAll(/<article id="pand-(\d+)"><h2>[^<]+<\/h2><div class="content">([\s\S]*?)<\/div><a class="pandar-permalink" href="#pand-(\d+)"/g)];
assert.equal(pandarArticles.length, pandarItems.length, 'Number of visible pandar entries differs from source');
for (const [i, match] of pandarArticles.entries()) {
  const num = String(i + 1);
  assert.equal(match[1], num, 'Pandar order or identifier changed');
  assert.equal(match[3], num, 'Pandar permalink points to the wrong text');
  assert.equal(match[2], pandarItems[i].replace(/^<strong>[^<]*<\/strong><br>/, ''), 'Pandar text or line breaks differ: ' + num);
}
assert(pandarItems.length >= 80, 'Published pandar entries are missing');
const pandarHomeItems = [...home.matchAll(/<blockquote(?: id="pand-\d+")?>((?:<strong>[۰-۹]+\.<\/strong>)[\s\S]*?)<\/blockquote>/g)].map(m=>m[1]);
assert.deepEqual(pandarHomeItems,pandarItems,'Homepage pandar texts differ from approved data');
const referenceSource=read('assets/arsaneh-sayings-references.js');
const pandarReferences=JSON.parse(referenceSource.split('window.ARSANEH_SAYINGS_REFERENCES=')[1].replace(/;\s*$/, ''));
const pandarArticleMap=new Map([...pandarPage.matchAll(/<article id="pand-(\d+)">([\s\S]*?)<\/article>/g)].map(m=>[m[1],m[2]]));
for(const [n,block] of Object.entries(pandarReferences)){
  assert(pandarArticleMap.get(n)?.includes(block),'Reading references differ on pandar '+n);
  assert(block.includes('<summary>برای مطالعهٔ بیشتر</summary>'),'Reference disclosure missing on pandar '+n);
  assert(![...block.matchAll(/<a href="([^"]+)"/g)].some(m=>!m[1].startsWith('https://')),'Non-HTTPS study source');
}
assert(pandarReferences['74'].includes('www.who.int/news-room/questions-and-answers/item/suicide'),'WHO reference missing from pandar 74');
assert(pandarReferences['74'].includes('my.clevelandclinic.org/health/articles/24332-masturbation'),'Cleveland Clinic reference missing from pandar 74');
assert(read('sayings-book.html').includes('assets/arsaneh-sayings-references.js'),'Illustrated study references missing');
assert(home.includes('id="latest-pandar" href="sayings-text.html#pand-60"'),'Latest pandar link missing');
assert(feed.includes('sayings-text.html#pand-60</guid>'),'RSS new pandar group missing');
assert(home.includes('<details class="pandar-home-list">'), 'Homepage pandar disclosure missing');
assert(read('sayings-book.html').includes('assets/pandar-reading.css'), 'Pandar cover stylesheet missing');

// The ornamental frame must not stand in for the working page controls.
for (const path of ['assets/arsaneh-poetry-book.css', 'assets/arsaneh-poetry-book.js', 'assets/arsaneh-book-frame.webp']) {
  assert(fs.existsSync(path), 'Illustrated reader asset missing: ' + path);
}
assert(book.includes('src="assets/arsaneh-poetry-book.js"'), 'Illustrated reader script is not linked');
for (const id of ['prev', 'next', 'pick', 'counter', 'spread']) {
  assert.equal((book.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, 'Missing or duplicate reader control: ' + id);
}

const checkHook = path => {
  const html = read(path);
  assert.equal((html.match(/<script[^>]+src="\/?assets\/arsaneh-analytics\.js"[^>]*><\/script>/g) || []).length, 1, 'Analytics hook missing or duplicated: ' + path);
};
for(const p of ['book-reader.html', 'book-coming-soon.html', ...fs.readdirSync('poems').filter(p=>p.endsWith('.html')).map(p=>'poems/'+p)]) checkHook(p);
const novelReader = read('book-reader.html');
assert(/src="assets\/arsaneh-novel-reader\.js(?:\?v=\d+)?"/.test(novelReader), 'Online chapter reader script missing');
assert(!fs.existsSync('book-text/chapter-01.txt'), 'Standalone text editions must not be published');
const chapters = [...novelReader.matchAll(/data-ch="(\d+)"/g)].map(m => Number(m[1]));
assert(chapters.length >= 13, 'Published novel chapters are missing');
for (const [i, n] of chapters.entries()) {
  assert.equal(n, i + 1, 'Novel chapters are not consecutive');
  const section = 'chapter-' + String(n).padStart(2, '0');
  assert(novelReader.includes('/book/chapters/' + section + '.html'), 'Standalone chapter missing from reader index');
  assert(!fs.existsSync('book-text/' + section + '.txt'), 'Standalone TXT still present: ' + section);
  assert(read('book/chapters/' + section + '.html').includes('class="source-text"'), 'Online chapter body missing: ' + section);
  const path = '/book/chapters/' + section + '.html';
  const page = read(path.slice(1));
  assert(page.includes('class="source-text">نویسنده: اسماعیل فرحمند'), 'Author credit mismatch: ' + section);
  checkHook(path.slice(1));
  assert(sitemap.includes('<loc>https://esmaeilfarahmandp-sys.github.io' + path + '</loc>'), 'Chapter missing from sitemap: ' + section);
  const related = page.match(/<nav aria-label="ادامهٔ مطالعه">([\s\S]*?)<\/nav>/)?.[1] || '';
  const chapterPath = num => '/book/chapters/chapter-' + String(num).padStart(2, '0') + '.html';
  const expected = [...(n>1?[chapterPath(n-1)]:[]),...(n<chapters.length?[chapterPath(n+1)]:[])];
  const actual = [...related.matchAll(/href="(\/book\/chapters\/chapter-\d+\.html)"/g)].map(m=>m[1]);
  assert.deepEqual(actual, expected, 'Chapter navigation mismatch: '+section);
}
assert(novelReader.includes('disabled aria-describedby="book-download-status"'), 'Literary checkout must remain disabled until configured');

const latestChapter = 'book/chapters/chapter-' + String(chapters.length).padStart(2,'0') + '.html';
assert(home.includes('id="latest-poem" href="poems-text.html#poem-' + poems.length + '"'), 'Homepage latest poem is stale');
assert(home.includes('id="latest-chapter" href="' + latestChapter + '"'), 'Homepage latest chapter is stale');
assert(feed.includes('/'+latestChapter+'</guid>'), 'RSS latest chapter is stale');
console.log('PASS: chapter discovery, adjacent navigation, confirmed author credit, reading-route analytics, and latest links.');
