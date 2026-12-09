const base = document.body.dataset.base;
const root = document.documentElement;
const themeButton = document.querySelector('.theme');
let storedTheme;
try { storedTheme = localStorage.getItem('run-notes-theme'); } catch {}
root.dataset.theme = storedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('run-notes-theme', root.dataset.theme); } catch {}
});

const nav = document.querySelector('.nav-toggle');
nav.addEventListener('click', () => nav.setAttribute('aria-expanded', String(document.body.classList.toggle('nav-open'))));
document.querySelector('.sidebar').addEventListener('click', event => {
  if (event.target.closest('summary a')) event.stopPropagation();
});

const dialog = document.querySelector('#search');
const query = document.querySelector('#query');
const results = document.querySelector('#results');
let indexPromise;
function openSearch() {
  if (!dialog.open) dialog.showModal();
  query.focus();
}
document.querySelector('.search-open').addEventListener('click', openSearch);
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
  }
});
function resultMessage(text) {
  const item = document.createElement('li');
  item.textContent = text;
  results.replaceChildren(item);
}
async function find() {
  const value = query.value.trim().toLocaleLowerCase();
  if (!value) { results.replaceChildren(); return; }
  if (!indexPromise) indexPromise = fetch(base + 'ui/search.json').then(response => {
    if (!response.ok) throw new Error('search index');
    return response.json();
  });
  try {
    const index = await indexPromise;
    if (value !== query.value.trim().toLocaleLowerCase()) return;
    const terms = value.split(/\s+/);
    const matches = index.filter(note => terms.every(term => (note.name + ' ' + note.body).toLocaleLowerCase().includes(term)));
    matches.sort((a, b) => Number(b.title.toLocaleLowerCase().includes(value)) - Number(a.title.toLocaleLowerCase().includes(value)));
    if (!matches.length) { resultMessage('没有找到相关文章'); return; }
    results.replaceChildren(...matches.slice(0, 18).map(note => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = base + 'notes/' + note.slug + '/';
      link.textContent = note.title;
      const route = document.createElement('span');
      route.textContent = note.name;
      item.append(link, route);
      return item;
    }));
  } catch {
    indexPromise = null;
    resultMessage('暂时无法加载搜索索引');
  }
}
query.addEventListener('input', find);
query.addEventListener('keydown', event => {
  if (event.key === 'Enter') results.querySelector('a')?.click();
});

const copyButton = document.querySelector('.copy-link');
copyButton?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    copyButton.textContent = '已复制';
    setTimeout(() => { copyButton.textContent = '复制链接'; }, 1800);
  } catch {
    copyButton.textContent = '请从地址栏复制';
  }
});

const giscus = document.querySelector('#giscus');
giscus?.querySelector('button').addEventListener('click', () => {
  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  Object.assign(script.dataset, {
    repo: giscus.dataset.repo,
    repoId: giscus.dataset.repoId,
    category: giscus.dataset.category,
    categoryId: giscus.dataset.categoryId,
    mapping: 'specific',
    term: giscus.dataset.term,
    strict: '1',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'top',
    theme: root.dataset.theme === 'dark' ? 'dark' : 'light',
    lang: 'zh-CN',
    loading: 'lazy',
  });
  script.crossOrigin = 'anonymous';
  script.async = true;
  giscus.replaceChildren(script);
}, { once: true });
