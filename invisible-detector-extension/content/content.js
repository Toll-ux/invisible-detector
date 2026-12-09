// content/content.js — работает на каждой странице
(function () {
  'use strict';

  if (!window.Detector) {
    console.warn('[InvisibleDetector] Detector не загружен');
    return;
  }

  function scanSelection() {
    const sel = window.getSelection();
    const selectedText = sel ? sel.toString() : '';
    const text = selectedText || document.body.innerText;
    const result = window.Detector.analyzeText(text);

    return {
      ok: true,
      source: selectedText ? 'selection' : 'page',
      textLength: text.length,
      result: result
    };
  }

  function cleanSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      return { ok: false, error: 'Нет выделенного текста' };
    }

    const range = sel.getRangeAt(0);
    const original = range.toString();
    const clean = window.Detector.removeInvisible(original);

    if (original === clean) {
      return { ok: true, changed: false, message: 'Невидимых символов не найдено' };
    }

    range.deleteContents();
    range.insertNode(document.createTextNode(clean));

    return {
      ok: true,
      changed: true,
      removed: original.length - clean.length,
      message: `Удалено ${original.length - clean.length} символов`
    };
  }

  function cleanPage() {
    let removedCount = 0;
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    let node;
    while (node = walker.nextNode()) {
      const original = node.nodeValue;
      const clean = window.Detector.removeInvisible(original);
      if (original !== clean) {
        node.nodeValue = clean;
        removedCount += (original.length - clean.length);
      }
    }

    return {
      ok: true,
      changed: removedCount > 0,
      removed: removedCount,
      message: removedCount > 0 ? `Очищена страница. Удалено ${removedCount} симв.` : 'Страница уже чиста!'
    };
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    try {
      if (msg.action === 'scanSelection') {
        sendResponse(scanSelection());
      } else if (msg.action === 'cleanSelection') {
        sendResponse(cleanSelection());
      } else if (msg.action === 'cleanPage') {
        sendResponse(cleanPage());
      } else {
        sendResponse({ ok: false, error: 'Неизвестное действие' });
      }
    } catch (e) {
      sendResponse({ ok: false, error: e.message });
    }
    return true;
  });
})();