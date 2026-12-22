/**
 * Окно «Шаблон для всех» (CWDocEditor.openWindow) глазами живого прогона —
 * общие шаги для Конгрессов, Школы и Журнала.
 */
export function templateWindow(page) {
  const settle = (ms) => page.waitForTimeout(ms);
  return {
    isOpen: () => page.evaluate(() => !!document.querySelector('dialog.ed-window[open]')),
    open: async (btn) => { await page.click(btn); await page.waitForSelector('dialog.ed-window[open]'); await settle(250); },
    close: async () => { await page.click('#edWindowClose'); await page.waitForSelector('dialog.ed-window', { state: 'hidden' }); await settle(500); },
    lang: () => page.evaluate(() => document.querySelector('#edLangMenuCurrent').textContent.toLowerCase()),
    /** Предпросмотр: на узком экране — вкладкой, на широком он рядом. */
    preview: async () => {
      const tab = page.locator('.ed-window .ed__tab[data-view=preview]');
      if (await tab.isVisible()) { await tab.click(); await settle(100); }
      return { text: await page.innerText('#edPreview'), html: await page.innerHTML('#edPreview') };
    },
    /** Дописать в конец текста. */
    type: async (text) => {
      const tab = page.locator('.ed-window .ed__tab[data-view=edit]');
      if (await tab.isVisible()) await tab.click();
      await page.evaluate(() => {
        const el = [...document.querySelectorAll('.ed-window [contenteditable="true"]')].find((e) => e.offsetParent && !e.closest('.ed-var'));
        el.focus();
        const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      });
      await page.keyboard.type(text);
    },
    save: async () => {
      await page.click('#edSaveBtn');
      await page.waitForFunction(() => /сохранено/.test(document.querySelector('#edSaveStatus').textContent));
    },
    stored: (id, lang) => page.evaluate(([i, l]) => CWDB.templates.get(i).then((r) => (r && r.translations[l] ? r.translations[l].body : null)), [id, lang]),
    fits: () => page.evaluate(() => { const d = document.querySelector('dialog.ed-window'); const b = d.querySelector('.ed-window__body'); return d.getBoundingClientRect().width <= innerWidth && b.scrollWidth <= b.clientWidth + 1; }),
  };
}
