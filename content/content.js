let host = null;
let panel = null;
let panelBody = null;
let statsList = null;
let noteTextarea = null;
let noteStatus = null;
let collapseBtn = null;
let titleEl = null;
let btnHeadings = null;
let btnImages = null;
let collapsed = false;
let widgetVisible = true;
const highlightState = { headings: false, images: false };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function collectPageStats() {
  const hostEl = document.getElementById('page-lens-host');
  let prevDisplay = null;
  if (hostEl) {
    prevDisplay = hostEl.style.display;
    hostEl.style.display = 'none';
  }
  const bodyText = document.body ? document.body.innerText : '';
  const wordCount = bodyText.trim().split(/\s+/).filter(Boolean).length;
  if (hostEl) hostEl.style.display = prevDisplay || '';
  const hostname = location.hostname;
  const links = Array.from(document.querySelectorAll('a[href]'));
  let externalLinksCount = 0;
  for (const a of links) {
    try {
      if (new URL(a.href, location.href).hostname !== hostname) externalLinksCount++;
    } catch (e) {}
  }
  const imagesWithoutAlt = Array.from(document.images).filter(
    (img) => !img.hasAttribute('alt') || img.getAttribute('alt').trim() === ''
  ).length;
  return {
    title: document.title || '',
    hostname,
    wordCount,
    readingTimeMin: Math.max(1, Math.ceil(wordCount / 200)),
    headingsCount: document.querySelectorAll('h1, h2, h3').length,
    linksCount: links.length,
    externalLinksCount,
    imagesWithoutAlt
  };
}

function renderStats(stats) {
  statsList.textContent = '';
  const rows = [
    `Слов: ${stats.wordCount} (~${stats.readingTimeMin} мин чтения)`,
    `Заголовков H1-H3: ${stats.headingsCount}`,
    `Ссылок: ${stats.linksCount}, внешних: ${stats.externalLinksCount}`,
    `Картинок без alt: ${stats.imagesWithoutAlt}`
  ];
  for (const row of rows) statsList.appendChild(el('li', null, row));
}

function updateWidgetButtons() {
  btnHeadings.classList.toggle('active', highlightState.headings);
  btnImages.classList.toggle('active', highlightState.images);
}

function applyHighlight(kind, on) {
  if (kind === 'headings') {
    document.querySelectorAll('h1, h2, h3').forEach((node) => {
      node.style.outline = on ? '2px solid #2563eb' : '';
    });
  } else if (kind === 'images') {
    document.querySelectorAll('img').forEach((img) => {
      if (!img.hasAttribute('alt') || img.getAttribute('alt').trim() === '') {
        img.style.outline = on ? '3px solid #dc2626' : '';
      }
    });
  }
  highlightState[kind] = on;
  updateWidgetButtons();
}

function mountWidget() {
  if (document.getElementById('page-lens-host')) return;

  host = document.createElement('div');
  host.id = 'page-lens-host';
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    :host {
      all: initial;
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 13px;
      color: #1f1f1f;
    }
    * { box-sizing: border-box; }
    .panel {
      width: 280px;
      background: #ffffff;
      border: 1px solid #1f1f1f;
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
      padding: 12px;
    }
    .panel.collapsed { width: auto; padding: 6px 12px; }
    .hidden { display: none; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
    .title { font-weight: bold; }
    button {
      font: inherit;
      cursor: pointer;
      padding: 4px 8px;
      background: #f3f4f6;
      border: 1px solid #1f1f1f;
      border-radius: 4px;
      color: #1f1f1f;
      margin: 2px 0;
    }
    button.active { background: #2563eb; border-color: #2563eb; color: #ffffff; }
    ul.stats { list-style: disc; margin: 0 0 8px; padding-left: 18px; }
    .row { display: flex; gap: 6px; }
    .row button { flex: 1; }
    .note-title { margin: 8px 0 4px; font-weight: bold; word-break: break-all; }
    textarea { width: 100%; height: 60px; font: inherit; resize: vertical; margin-bottom: 4px; }
    .note-status { color: #16a34a; min-height: 16px; }
    .compact { font-weight: bold; }
  `;
  shadow.appendChild(style);

  panel = el('div', 'panel');
  const header = el('div', 'header');
  titleEl = el('span', 'title', 'Page Lens');
  collapseBtn = el('button', null, '—');
  collapseBtn.addEventListener('click', () => {
    collapsed = !collapsed;
    panel.classList.toggle('collapsed', collapsed);
    panelBody.classList.toggle('hidden', collapsed);
    titleEl.classList.toggle('hidden', collapsed);
    if (collapsed) {
      collapseBtn.classList.add('compact');
      collapseBtn.textContent = 'Page Lens +';
    } else {
      collapseBtn.classList.remove('compact');
      collapseBtn.textContent = '—';
    }
  });
  header.appendChild(titleEl);
  header.appendChild(collapseBtn);
  panel.appendChild(header);

  panelBody = el('div');
  statsList = el('ul', 'stats');
  panelBody.appendChild(statsList);

  const refreshBtn = el('button', null, 'Обновить');
  refreshBtn.addEventListener('click', () => renderStats(collectPageStats()));
  panelBody.appendChild(refreshBtn);

  const row = el('div', 'row');
  btnHeadings = el('button', null, 'Подсветить заголовки');
  btnImages = el('button', null, 'Картинки без alt');
  btnHeadings.addEventListener('click', () => applyHighlight('headings', !highlightState.headings));
  btnImages.addEventListener('click', () => applyHighlight('images', !highlightState.images));
  row.appendChild(btnHeadings);
  row.appendChild(btnImages);
  panelBody.appendChild(row);

  panelBody.appendChild(el('div', 'note-title', `Заметка для ${location.hostname}`));

  noteTextarea = document.createElement('textarea');
  panelBody.appendChild(noteTextarea);

  const saveBtn = el('button', null, 'Сохранить');
  noteStatus = el('div', 'note-status');
  saveBtn.addEventListener('click', async () => {
    const text = noteTextarea.value.trim();
    await chrome.runtime.sendMessage({
      type: 'SAVE_DOMAIN_NOTE',
      payload: { hostname: location.hostname, text }
    });
    noteStatus.textContent = text ? 'Сохранено' : 'Заметка удалена';
  });
  panelBody.appendChild(saveBtn);
  panelBody.appendChild(noteStatus);

  panel.appendChild(panelBody);
  shadow.appendChild(panel);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  if (message.type === 'GET_STATS') {
    sendResponse({
      ok: true,
      stats: collectPageStats(),
      widgetVisible,
      highlightState: { ...highlightState }
    });
    return true;
  }

  if (message.type === 'TOGGLE_WIDGET') {
    widgetVisible = !!message.payload.visible;
    if (host) host.style.display = widgetVisible ? '' : 'none';
    sendResponse({ ok: true, widgetVisible });
    return true;
  }

  if (message.type === 'SET_HIGHLIGHT') {
    applyHighlight(message.payload.kind, !!message.payload.on);
    sendResponse({ ok: true, highlightState: { ...highlightState } });
    return true;
  }

  if (message.type === 'SYNC_NOTE') {
    if (message.payload.hostname && message.payload.hostname !== location.hostname) {
      sendResponse({ ok: false });
      return true;
    }
    if (noteTextarea) noteTextarea.value = message.payload.note || '';
    sendResponse({ ok: true });
    return true;
  }

  return false;
});

async function init() {
  mountWidget();
  renderStats(collectPageStats());
  try {
    const res = await chrome.runtime.sendMessage({
      type: 'GET_DOMAIN_NOTE',
      payload: { hostname: location.hostname }
    });
    if (res && res.ok && noteTextarea) noteTextarea.value = res.note;
  } catch (e) {}
}

init();
