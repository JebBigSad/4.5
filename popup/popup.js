const statusEl = document.getElementById('status');
const statsEl = document.getElementById('stats');
const btnToggleWidget = document.getElementById('btn-toggle-widget');
const btnHeadings = document.getElementById('btn-headings');
const btnImages = document.getElementById('btn-images');
const notesEl = document.getElementById('notes');

let widgetVisible = true;
let highlightState = { headings: false, images: false };

async function sendToActiveTab(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) throw new Error('Активная вкладка не найдена');
  return await chrome.tabs.sendMessage(tab.id, message);
}

function updateControls() {
  btnToggleWidget.textContent = widgetVisible
    ? 'Скрыть виджет на странице'
    : 'Показать виджет на странице';
  btnHeadings.classList.toggle('active', highlightState.headings);
  btnImages.classList.toggle('active', highlightState.images);
}

function renderStats(stats) {
  statsEl.textContent = '';
  const lines = [
    `Домен: ${stats.hostname}`,
    `Слов: ${stats.wordCount} (~${stats.readingTimeMin} мин чтения)`,
    `Заголовков H1-H3: ${stats.headingsCount}`,
    `Ссылок: ${stats.linksCount}, внешних: ${stats.externalLinksCount}`,
    `Картинок без alt: ${stats.imagesWithoutAlt}`
  ];
  for (const line of lines) {
    const div = document.createElement('div');
    div.textContent = line;
    statsEl.appendChild(div);
  }
}

async function renderNotes() {
  notesEl.textContent = '';
  const res = await chrome.runtime.sendMessage({ type: 'GET_ALL_NOTES' });
  const entries = Object.entries(res.notes || {});
  if (!entries.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'Заметок пока нет';
    notesEl.appendChild(li);
    return;
  }
  for (const [hostname, note] of entries) {
    const li = document.createElement('li');
    const head = document.createElement('div');
    head.className = 'note-head';
    head.textContent = hostname;
    const meta = document.createElement('div');
    meta.className = 'note-meta';
    meta.textContent = note.updatedAt ? new Date(note.updatedAt).toLocaleString() : '';
    const text = document.createElement('div');
    text.className = 'note-text';
    text.textContent = note.text || '';
    const actions = document.createElement('div');
    actions.className = 'note-actions';
    const openBtn = document.createElement('button');
    openBtn.textContent = 'Открыть';
    openBtn.addEventListener('click', () => chrome.tabs.create({ url: `https://${hostname}` }));
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'SAVE_DOMAIN_NOTE', payload: { hostname, text: '' } });
      try {
        await sendToActiveTab({ type: 'SYNC_NOTE', payload: { hostname, note: '' } });
      } catch (e) {}
      renderNotes();
    });
    actions.appendChild(openBtn);
    actions.appendChild(deleteBtn);
    li.appendChild(head);
    li.appendChild(meta);
    li.appendChild(text);
    li.appendChild(actions);
    notesEl.appendChild(li);
  }
}

btnToggleWidget.addEventListener('click', async () => {
  try {
    const res = await sendToActiveTab({ type: 'TOGGLE_WIDGET', payload: { visible: !widgetVisible } });
    widgetVisible = res.widgetVisible;
    statusEl.textContent = '';
    updateControls();
  } catch (e) {
    statusEl.textContent = 'На этой странице инспектор недоступен';
  }
});

btnHeadings.addEventListener('click', async () => {
  try {
    const res = await sendToActiveTab({ type: 'SET_HIGHLIGHT', payload: { kind: 'headings', on: !highlightState.headings } });
    highlightState = res.highlightState;
    statusEl.textContent = '';
    updateControls();
  } catch (e) {
    statusEl.textContent = 'На этой странице инспектор недоступен';
  }
});

btnImages.addEventListener('click', async () => {
  try {
    const res = await sendToActiveTab({ type: 'SET_HIGHLIGHT', payload: { kind: 'images', on: !highlightState.images } });
    highlightState = res.highlightState;
    statusEl.textContent = '';
    updateControls();
  } catch (e) {
    statusEl.textContent = 'На этой странице инспектор недоступен';
  }
});

async function init() {
  try {
    const res = await sendToActiveTab({ type: 'GET_STATS' });
    renderStats(res.stats);
    widgetVisible = res.widgetVisible;
    highlightState = res.highlightState;
    updateControls();
    statusEl.textContent = '';
  } catch (e) {
    statsEl.textContent = '';
    statusEl.textContent = 'На этой странице инспектор недоступен';
    btnToggleWidget.disabled = true;
    btnHeadings.disabled = true;
    btnImages.disabled = true;
  }
  await renderNotes();
}

init();
