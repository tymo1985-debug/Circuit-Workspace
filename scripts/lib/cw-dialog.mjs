/**
 * Circuit Workspace — scripts/lib/cw-dialog.mjs
 * Живые прогоны: ответ на общий диалог `shared/dialog.js` (CWDialog) так же,
 * как `page.on('dialog', …)` отвечал на alert/confirm браузера (аудит 09 U5).
 *
 *   import { onCwDialog } from './lib/cw-dialog.mjs';
 *   await onCwDialog(page, ({ type, message }) => true);   // до page.goto
 *
 * handler получает { type: 'alert'|'confirm'|'prompt', message } и возвращает
 * true — «ОК», false — «Отмена». Перехват — со стороны теста, в коде
 * приложения тестовых крючков нет.
 */
export async function onCwDialog(page, handler) {
  await page.exposeFunction('__cwDialogDecide', async (info) => !!(await handler(info)));
  await page.addInitScript(() => {
    const seen = new WeakSet();
    const scan = () => {
      document.querySelectorAll('dialog.cw-dialog[open]').forEach(async (d) => {
        if (seen.has(d)) return;
        seen.add(d);
        const type = d.querySelector('input') ? 'prompt' : d.querySelectorAll('.md-dialog-actions button').length > 1 ? 'confirm' : 'alert';
        const text = d.querySelector('.cw-dialog__text');
        const ok = await window.__cwDialogDecide({ type, message: text ? text.textContent : '' });
        if (!d.open) return;
        if (ok) d.querySelector('button[type=submit]').click(); else d.close('cancel');
      });
    };
    const start = () => new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
  });
}
