export const tr = s => window.Idioma ? window.Idioma.t(s) : s, region = window.Idioma?.eu ? 'eu-ES' : 'es-ES';
export const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
