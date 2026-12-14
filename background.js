chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  if (message.type === 'GET_DOMAIN_NOTE') {
    (async () => {
      const { domainNotes = {} } = await chrome.storage.local.get({ domainNotes: {} });
      const note = domainNotes[message.payload.hostname];
      sendResponse({ ok: true, note: note ? note.text : '' });
    })();
    return true;
  }

  if (message.type === 'SAVE_DOMAIN_NOTE') {
    (async () => {
      const hostname = message.payload.hostname;
      const text = (message.payload.text || '').trim();
      const { domainNotes = {} } = await chrome.storage.local.get({ domainNotes: {} });
      if (text) {
        domainNotes[hostname] = { text, updatedAt: new Date().toISOString() };
      } else {
        delete domainNotes[hostname];
      }
      await chrome.storage.local.set({ domainNotes });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === 'GET_ALL_NOTES') {
    (async () => {
      const { domainNotes = {} } = await chrome.storage.local.get({ domainNotes: {} });
      sendResponse({ ok: true, notes: domainNotes });
    })();
    return true;
  }

  return false;
});
