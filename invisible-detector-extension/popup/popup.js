(function () {
  'use strict';

  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
  }

  async function getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  async function sendToContent(action) {
    const tab = await getActiveTab();
    if (!tab || !tab.id) { showToast('Нет активной вкладки'); return null; }
    try {
      return await chrome.tabs.sendMessage(tab.id, { action });
    } catch (e) {
      showToast('Ошибка. Перезагрузите страницу.');
      return null;
    }
  }

  function renderStats(result) {
    const stats = document.getElementById('stats');
    stats.hidden = false;
    document.getElementById('statTotal').textContent = result.totalChars ?? 0;
    document.getElementById('statInvisible').textContent = (result.totalInv ?? 0) + (result.totalHid ?? 0);
    document.getElementById('statUnique').textContent = result.found ? result.found.length : 0;

    const list = document.getElementById('charList');
    list.innerHTML = '';
    const found = result.found || [];
    if (found.length === 0) {
      list.innerHTML = '<li><span class="char-name">Невидимых символов не найдено</span></li>';
    } else {
      found.forEach(item => {
        const li = document.createElement('li');
        const code = document.createElement('span');
        code.className = 'char-code';
        code.textContent = item.code || 'VS';
        const name = document.createElement('span');
        name.className = 'char-name';
        name.textContent = (item.name || 'Unknown') + ' (' + item.count + ')';
        li.appendChild(code);
        li.appendChild(name);
        list.appendChild(li);
      });
    }
    document.getElementById('result').hidden = false;
  }

  document.getElementById('btnScanPage').addEventListener('click', async () => {
    const res = await sendToContent('scanSelection');
    if (res && res.ok) {
      renderStats(res.result);
      showToast(`Источник: ${res.source === 'selection' ? 'выделение' : 'вся страница'}`);
    }
  });

  document.getElementById('btnCleanPage').addEventListener('click', async () => {
    const res = await sendToContent('cleanPage');
    if (res) showToast(res.message || (res.changed ? `Удалено ${res.removed} симв.` : res.error));
  });

  document.getElementById('btnCleanSelection').addEventListener('click', async () => {
    const res = await sendToContent('cleanSelection');
    if (res) showToast(res.message || (res.changed ? `Удалено ${res.removed} симв.` : res.error));
  });

  document.getElementById('btnAnalyze').addEventListener('click', () => {
    const text = document.getElementById('manualInput').value;
    if (!text) { showToast('Введите текст'); return; }
    const result = window.Detector.analyzeText(text);
    renderStats(result);
  });

  document.getElementById('btnClean').addEventListener('click', () => {
    const input = document.getElementById('manualInput');
    const clean = window.Detector.removeInvisible(input.value);
    const removed = input.value.length - clean.length;
    input.value = clean;
    showToast(removed > 0 ? `Удалено ${removed} символов` : 'Чисто!');
  });

  document.getElementById('btnCopy').addEventListener('click', async () => {
    const input = document.getElementById('manualInput');
    try {
      await navigator.clipboard.writeText(input.value);
      showToast('Скопировано');
    } catch (e) { showToast('Не удалось скопировать'); }
  });
})();