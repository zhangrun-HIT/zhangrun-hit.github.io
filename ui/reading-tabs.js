(() => {
  const bar = document.querySelector('.reading-tabs');
  if (!bar) return;

  const site = new URL(document.body.dataset.base, location.href);
  const key = 'run-notes-reading-tabs:' + site.pathname;
  let storage;
  try {
    storage = sessionStorage;
    storage.setItem(key + ':available', '1');
    storage.removeItem(key + ':available');
  } catch {
    return;
  }

  const home = { slug: '', title: '首页', hash: '', scroll: 0 };
  const currentSlug = document.body.dataset.noteSlug;
  const currentTitle = document.body.dataset.noteTitle || home.title;
  const restoreKey = key + ':restore';
  let tabs = [];

  function load() {
    let saved;
    try { saved = JSON.parse(storage.getItem(key)); } catch { return [home]; }
    if (!Array.isArray(saved)) return [home];
    const unique = new Map([['', home]]);
    for (const tab of saved) {
      if (tab && typeof tab.slug === 'string' && /^(?:[a-f0-9]{20})?$/.test(tab.slug) &&
        typeof tab.title === 'string' && typeof tab.hash === 'string' && Number.isFinite(tab.scroll)) {
        unique.set(tab.slug, tab);
      }
    }
    return [...unique.values()];
  }

  function save() {
    storage.setItem(key, JSON.stringify(tabs));
  }

  function urlFor(tab) {
    const url = new URL(tab.slug ? 'notes/' + tab.slug + '/' : './', site);
    url.hash = tab.hash;
    return url.href;
  }

  function activate(tab) {
    storage.setItem(restoreKey, tab.slug);
    location.assign(urlFor(tab));
  }

  function render() {
    bar.replaceChildren();
    for (const [index, tab] of tabs.entries()) {
      const item = document.createElement('div');
      item.className = 'reading-tab';
      const link = document.createElement('a');
      link.href = urlFor(tab);
      link.textContent = tab.title;
      link.title = tab.title;
      if (tab.slug === currentSlug) link.setAttribute('aria-current', 'page');
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (tab.slug !== currentSlug) activate(tab);
      });
      item.append(link);
      if (tab.slug) {
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = '×';
        close.setAttribute('aria-label', '关闭 ' + tab.title);
        close.addEventListener('click', () => {
          tabs.splice(index, 1);
          save();
          if (tab.slug === currentSlug) {
            activate(tabs[index] ?? tabs[index - 1]);
          } else {
            render();
            bar.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
          }
        });
        item.append(close);
      }
      bar.append(item);
    }
    const active = bar.querySelector('[aria-current="page"]')?.parentElement;
    if (active) {
      const edge = bar.getBoundingClientRect();
      const box = active.getBoundingClientRect();
      if (box.right > edge.right) bar.scrollLeft += box.right - edge.right;
      if (box.left < edge.left) bar.scrollLeft += box.left - edge.left;
    }
  }

  window.addEventListener('pageshow', () => {
    tabs = load();
    let current = tabs.find(tab => tab.slug === currentSlug);
    if (!current) {
      current = { slug: currentSlug, title: currentTitle, hash: '', scroll: 0 };
      tabs.push(current);
    }
    current.title = currentTitle;
    current.hash = location.hash;
    const restore = storage.getItem(restoreKey) === currentSlug;
    storage.removeItem(restoreKey);
    save();
    bar.hidden = false;
    document.body.classList.add('has-reading-tabs');
    render();
    if (restore) requestAnimationFrame(() => window.scrollTo(0, current.scroll));
  });

  window.addEventListener('pagehide', () => {
    const current = tabs.find(tab => tab.slug === currentSlug);
    if (!current) return;
    current.hash = location.hash;
    current.scroll = window.scrollY;
    save();
  });
})();
