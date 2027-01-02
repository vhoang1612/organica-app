// Đổi ngôn ngữ Việt / Anh. App vẫn viết bằng tiếng Việt; khi chọn English, chữ hiển thị được dịch ngay trên trang
// theo bảng js/i18n-en.js, nên logic và dữ liệu lưu (tên sản phẩm, đơn hàng...) không bị đổi.
const LANG = localStorage.getItem('organica_lang') === 'en' ? 'en' : 'vi';
const LOCALE = LANG === 'en' ? 'en-GB' : 'vi-VN';
const VI_CHARS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const MONEY = /\d[\d.,]*\s?đ/g; // giá tiền giữ nguyên
const ABBR = /(^|\s|\()(GD|SP|HSD|MST|VD:)(?=\s|$)/; // chữ viết tắt tiếng Việt không có dấu
const SEP = /\s[·→×]|[,:](\s|$)/;
const SEP_SPLIT = /(\s*(?:\s[·→×]|[,:](?=\s|$))\s*)/;

const FLAG = {
  vi: '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#DA251D"/><polygon fill="#FFFF00" points="15,4 16.41,8.06 20.71,8.15 17.28,10.74 18.53,14.85 15,12.4 11.47,14.85 12.72,10.74 9.29,8.15 13.59,8.06"/></svg>',
  en: '<svg viewBox="0 0 60 30" aria-hidden="true"><clipPath id="uk-t"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" clip-path="url(#uk-t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>',
};

const I18N = {
  exact: new Map(),
  lower: new Map(),
  back: new Map(),
  pats: [],
  cache: new Map(),
  init() {
    Object.entries(window.I18N_EN || {}).forEach(([vi, en]) => {
      this.back.set(en, vi);
      if (!vi.includes('{0}')) { this.exact.set(vi, en); this.lower.set(vi.toLowerCase(), en); return; }
      const re = new RegExp('^' + vi.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.*?)') + '$');
      const idx = [...vi.matchAll(/\{(\d)\}/g)].map((m) => +m[1]);
      this.pats.push({ re, en, idx, fixed: vi.replace(/\{\d\}/g, '').length });
    });
    this.pats.sort((a, b) => b.fixed - a.fixed); // mẫu dài (cụ thể hơn) được thử trước
  },
  // Dịch một đoạn chữ; không có trong bảng thì trả lại nguyên văn (giữ khoảng trắng hai đầu).
  t(s) {
    const k = s.replace(/\s+/g, ' ').trim();
    const r = k ? this.look(k, false) : null;
    return r == null ? s : s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
  },
  look(k, part) {
    const ck = (part ? '1' : '0') + k;
    if (this.cache.has(ck)) return this.cache.get(ck);
    const r = this.find(k, part) ?? null;
    this.cache.set(ck, r);
    return r;
  },
  find(k, part, noSplit) {
    let r = this.exact.get(k);
    if (r !== undefined) return r;
    r = this.lower.get(k.toLowerCase());
    if (r !== undefined) return k === k.toLowerCase() ? r.toLowerCase() : r; // tên sản phẩm viết thường trong câu
    if (!VI_CHARS.test(k) && !ABBR.test(k)) return null;
    const list = !noSplit && SEP.test(k);
    // Phần chữ ghép từ danh sách ("a, b · c") thì dịch từng mục trước; câu hoàn chỉnh thì thử mẫu trước.
    if (part && list && (r = this.split(k)) != null) return r;
    for (const p of this.pats) {
      const m = k.match(p.re);
      if (!m) continue;
      // Phần thay đổi phải dịch được (số, tên có trong bảng); không thì mẫu này bắt nhầm, thử mẫu khác.
      const vals = m.slice(1).map((v) => { const t = noSplit ? this.find(v.trim(), true, true) : this.look(v.trim(), true); const vi = (x) => VI_CHARS.test(x.replace(MONEY, ''));
        return t != null && (t === v.trim() || !vi(t)) ? t : vi(v) ? null : v; // dịch dở dang thì coi như không khớp
      });
      if (vals.includes(null)) continue;
      return p.en.replace(/\{(\d)\}/g, (_, i) => vals[p.idx.indexOf(+i)]);
    }
    if (!part && list && (r = this.split(k)) != null) return r;
    // Biểu tượng, số hay dấu ở hai đầu: "🥚 Trứng gà ✕", "Đang giao (2)", "4 trái", "Nấm ×3"
    const m = k.match(/^([^\p{L}]*)(\p{L}(?:.*\p{L})?)([^\p{L}]*)$/u);
    const sub = (x) => (noSplit ? this.find(x, true, true) : this.look(x, true));
    if (m && (m[1] || m[3])) { r = sub(m[2]); if (r != null) return m[1] + r + m[3]; }
    const n = k.match(/^(.*\p{L})(\s+\d[\d.,]*)$/u); // "Số OTP thứ 2"
    if (n && (r = sub(n[1])) != null) return r + n[2];
    return null;
  },
  split(k) {
    const ps = k.split(SEP_SPLIT); // chữ ở vị trí chẵn, dấu ngăn ở vị trí lẻ
    let hit = false, out = '';
    for (let i = 0; i < ps.length; i += 2) {
      // ghép dài nhất có trong bảng trước, vì tên có thể chứa dấu phẩy ("Trứng ốp la, bơ và cà chua")
      let j = ps.length - 1 - ((ps.length - 1) % 2), t = null;
      for (; j > i; j -= 2) if ((t = this.find(ps.slice(i, j + 1).join(''), true, true)) != null) break;
      if (j === i) t = ps[i] ? this.look(ps[i], true) : null;
      if (t != null) hit = true;
      out += (t ?? ps.slice(i, j + 1).join('')) + (ps[j + 1] ?? '');
      i = j;
    }
    return hit ? out : null;
  },
  // Chữ gốc tiếng Việt của một nút đã dịch (trợ lý AI và chatbot chỉ hiểu tiếng Việt).
  vi(s) { return LANG === 'en' ? this.back.get(s.trim()) ?? s : s; },
  apply(root) {
    if (root.nodeType === 3) { this.text(root); return; }
    if (root.nodeType !== 1) return;
    root.querySelectorAll?.('option:not([value])').forEach((o) => o.setAttribute('value', o.textContent)); // giữ giá trị gốc khi đổi chữ
    if (root.matches('option:not([value])')) root.setAttribute('value', root.textContent);
    [root, ...root.querySelectorAll('[placeholder],[title],[aria-label],[alt]')].forEach((el) => {
      ['placeholder', 'title', 'aria-label', 'alt'].forEach((a) => {
        const v = el.getAttribute?.(a);
        if (v) { const t = this.t(v); if (t !== v) el.setAttribute(a, t); }
      });
    });
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) this.text(w.currentNode);
  },
  done: new WeakMap(),
  text(n) {
    if (this.done.get(n) === n.nodeValue || n.parentNode?.closest?.('script,style,textarea,[data-noi18n]')) return; // không dịch lại chữ đã dịch
    const v = n.nodeValue, t = this.t(v);
    if (t !== v) n.nodeValue = t;
    this.done.set(n, n.nodeValue);
  },
  set(lang) { localStorage.setItem('organica_lang', lang); location.reload(); },
  switcher(cls = '') {
    return `<div class="lang-switch ${cls}" role="group" aria-label="Ngôn ngữ / Language" data-noi18n>${['vi', 'en'].map((l) =>
      `<button type="button" class="${l === LANG ? 'on' : ''}" onclick="I18N.set('${l}')" title="${l === 'vi' ? 'Tiếng Việt' : 'English'}" aria-label="${l === 'vi' ? 'Tiếng Việt' : 'English'}" aria-pressed="${l === LANG}">${FLAG[l]}<span>${l === 'vi' ? 'VI' : 'EN'}</span></button>`).join('')}</div>`;
  },
};

document.addEventListener('DOMContentLoaded', () => {
  document.body.insertAdjacentHTML('beforeend', I18N.switcher('fixed'));
  if (LANG !== 'en') return;
  I18N.init();
  document.documentElement.lang = 'en';
  document.title = I18N.t(document.title);
  I18N.apply(document.body);
  // App vẽ lại màn hình bằng innerHTML: dịch phần mới thêm trước khi trình duyệt hiển thị.
  new MutationObserver((ms) => ms.forEach((m) => {
    if (m.type === 'characterData') I18N.text(m.target);
    else m.addedNodes.forEach((n) => I18N.apply(n));
  })).observe(document.body, { childList: true, subtree: true, characterData: true });
});
