const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const readList = key => {
  try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value : []; }
  catch { return []; }
};
const saveList = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
$$('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$$('dialog').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }));
const money = value => new Intl.NumberFormat('ru-RU', {style:'currency', currency:'USD', maximumFractionDigits:0}).format(value);
