import { useEffect, useRef, useState, memo } from 'react';
import { createPortal } from 'react-dom';
import { Star, X, Check, AlertTriangle, WifiOff, Sun, Moon, Monitor } from 'lucide-react';

/* ---------- data helpers (defensive: view columns are read, never assumed) ---------- */
const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !isNaN(+v) ? +v : null);
export function ratingOf(a) {
  let avg = null, count = null;
  for (const [k, v] of Object.entries(a || {})) {
    const n = num(v); if (n === null) continue; const key = k.toLowerCase();
    if (avg === null && /(avg|average|mean)/.test(key) && n <= 5) avg = n;
    else if (count === null && /(count|total|num)/.test(key) && /(rating|review)/.test(key)) count = n;
  }
  if (avg === null) for (const k of ['rating', 'stars', 'score']) { const n = num(a && a[k]); if (n !== null && n <= 5) { avg = n; break; } }
  if (count === null) for (const k of ['ratings', 'reviews', 'reviews_count']) { const n = num(a && a[k]); if (n !== null) { count = n; break; } }
  return { avg: avg || 0, count: count || 0 };
}
export function appUrl(a) {
  if (!a) return '';
  for (const k of ['url', 'app_url', 'link', 'web_url', 'website', 'href', 'launch_url', 'open_url', 'site_url']) { const v = a[k]; if (typeof v === 'string' && /^https?:\/\//.test(v)) return v; }
  for (const [k, v] of Object.entries(a)) if (typeof v === 'string' && /^https?:\/\//.test(v) && /(url|link|href|site)/i.test(k) && !/(logo|icon|image|img|avatar|screenshot|cover|banner)/i.test(k)) return v;
  return '';
}
const firstText = (a, keys) => keys.map((k) => a && a[k]).find((v) => typeof v === 'string' && v.trim()) || '';
export const tagline = (a) => firstText(a, ['tagline', 'short_description', 'summary', 'subtitle', 'description']);
export const longText = (a) => firstText(a, ['long_description', 'about', 'details', 'description', 'body']);
export const fmtDate = (d) => { try { return new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return ''; } };
export const copyText = async (t) => {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    try { const e = document.createElement('textarea'); e.value = t; document.body.appendChild(e); e.select(); const ok = document.execCommand('copy'); e.remove(); return ok; } catch { return false; }
  }
};
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };

/* ---------- toast bus ---------- */
const bus = new Set();
export const toast = (msg, kind = 'ok') => bus.forEach((f) => f({ id: Math.random().toString(36).slice(2), msg, kind }));
export function Toasts() {
  const [list, setList] = useState([]);
  useEffect(() => {
    const f = (t) => { setList((l) => [...l.slice(-2), t]); setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), 3800); };
    bus.add(f); return () => bus.delete(f);
  }, []);
  return (
    <div className="zq-toasts" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={'zq-toast ' + t.kind} role="status">
          <span className="zq-toast-ic">{t.kind === 'err' ? <AlertTriangle size={17} /> : <Check size={17} />}</span>{t.msg}
          <button type="button" className="zq-icon-btn" aria-label="Dismiss" onClick={() => setList((l) => l.filter((x) => x.id !== t.id))}><X size={15} /></button>
        </div>
      ))}
    </div>
  );
}

/* ---------- theme, motion, connectivity ---------- */
export function applyTheme(mode) {
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', dark ? '#0a0c18' : '#4f46e5');
}
const MODES = ['system', 'light', 'dark'];
export function ThemeToggle() {
  const [mode, setMode] = useState(() => read('zq:theme', 'system'));
  useEffect(() => {
    applyTheme(mode); if (mode !== 'system') return undefined;
    const mq = matchMedia('(prefers-color-scheme: dark)'); const f = () => applyTheme('system');
    mq.addEventListener('change', f); return () => mq.removeEventListener('change', f);
  }, [mode]);
  const next = () => { const n = MODES[(MODES.indexOf(mode) + 1) % 3]; write('zq:theme', n); setMode(n); };
  return (
    <button type="button" className="zq-icon-btn" onClick={next} aria-label={'Theme: ' + mode + '. Change theme'} title={'Theme: ' + mode}>
      {[['system', Monitor], ['light', Sun], ['dark', Moon]].map(([k, I]) => <I key={k} size={19} className={'zq-swap' + (mode === k ? ' on' : '')} aria-hidden="true" />)}
    </button>
  );
}
export function MotionToggle() {
  const [off, setOff] = useState(() => read('zq:motion', '') === 'off');
  useEffect(() => { document.documentElement.dataset.motion = off ? 'off' : 'system'; }, [off]);
  return <button type="button" role="switch" aria-checked={off} className="zq-switch" onClick={() => { write('zq:motion', off ? '' : 'off'); setOff(!off); }}><i /><span>Reduce motion</span></button>;
}
export function OfflineBanner() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); addEventListener('online', a); addEventListener('offline', b); return () => { removeEventListener('online', a); removeEventListener('offline', b); }; }, []);
  if (on) return null;
  return <div className="zq-banner" role="status"><WifiOff size={16} aria-hidden="true" />You are offline. Showing saved content.</div>;
}

/* ---------- motion primitives ---------- */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...p }) {
  const ref = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    if (!('IntersectionObserver' in window)) { setOn(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.08 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={'zq-reveal ' + (on ? 'in ' : '') + className} style={{ '--d': delay + 'ms' }} {...p}>{children}</Tag>;
}
export const Words = ({ text, base = 0 }) => <>{text.split(' ').map((w, i) => <span className="zq-w" key={i} style={{ animationDelay: base + i * 70 + 'ms' }}>{w}</span>)}</>;
export const Typewriter = ({ text, delay = 500 }) => <span className="zq-type" style={{ '--ch': text.length, '--dl': delay + 'ms' }}>{text}</span>;
export function Strokes() {
  return (
    <svg className="zq-strokes" viewBox="0 0 400 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} className="zq-draw" pathLength="1" style={{ '--i': i, '--t': '1.4s' }} x1={20 + i * 58} y1="220" x2={140 + i * 58} y2="0" />)}
      <path className="zq-trace" pathLength="1" d="M0 190 C 90 120, 160 200, 250 110 S 360 40, 400 60" />
    </svg>
  );
}
export const Signature = () => (
  <svg className="zq-sig" viewBox="0 0 120 44" width="96" height="36" aria-hidden="true">
    <path className="zq-draw" pathLength="1" style={{ '--t': '2.4s' }} d="M4 30 C12 6 26 4 24 20 S14 40 32 18 S44 6 50 24 S62 38 72 14 S86 4 92 24 S106 34 116 12" />
  </svg>
);

/* ---------- controls ---------- */
export function Btn({ variant = 'soft', loading, done, icon: Icon, className = '', children, type = 'button', disabled, ...p }) {
  return (
    <button type={type} className={'zq-btn ' + variant + (loading ? ' is-load' : '') + (done ? ' is-done' : '') + ' ' + className} disabled={loading || done || disabled} aria-busy={loading || undefined} {...p}>
      <span className="zq-btn-in">{Icon && <Icon size={17} aria-hidden="true" />}{children}</span>
      <svg className="zq-btn-fx" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" pathLength="100" /><path d="M6.5 12.5l3.8 3.8L17.5 8.5" pathLength="1" /></svg>
    </button>
  );
}
export const Chip = ({ on, children, ...p }) => <button type="button" className={'zq-chip' + (on ? ' on' : '')} aria-pressed={!!on} {...p}>{children}</button>;
export const Stars = memo(function Stars({ value = 0, size = 16 }) {
  const full = Math.round(value);
  return <span className="zq-stars" role="img" aria-label={value.toFixed(1) + ' out of 5'}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= full ? 'on' : ''} />)}</span>;
});
export function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0); const shown = hover || value;
  const key = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(Math.min(5, (value || 0) + 1)); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(Math.max(1, (value || 2) - 1)); }
  };
  return (
    <div className="zq-starin" role="radiogroup" aria-label="Your rating" onKeyDown={key} onPointerLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={n + (n > 1 ? ' stars' : ' star')} tabIndex={value === n || (!value && n === 1) ? 0 : -1} className={n <= shown ? 'on' : ''} onPointerEnter={() => setHover(n)} onClick={() => onChange(n)}><Star size={26} /></button>)}
    </div>
  );
}
export function Ring({ value = 0, max = 5, size = 76, label }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={'zq-ring' + (pct === 0 ? ' zero' : '')} style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true"><circle className="bg" cx="24" cy="24" r="20" /><circle className="fg" cx="24" cy="24" r="20" pathLength="100" style={{ strokeDashoffset: 100 - pct }} transform="rotate(-90 24 24)" /></svg>
      <span>{label !== undefined ? label : value.toFixed(1)}</span>
    </div>
  );
}
export const AppIcon = memo(function AppIcon({ app, size = 64 }) {
  const [bad, setBad] = useState(false); const src = app && app.logo_url; const r = Math.round(size * 0.24);
  if (!src || bad) return <span className="zq-ico fallback" style={{ width: size, height: size, borderRadius: r, fontSize: size * 0.38 }} aria-hidden="true">{((app && app.name) || '?').slice(0, 2).toUpperCase()}</span>;
  return <img className="zq-ico" src={src} alt="" width={size} height={size} loading="lazy" decoding="async" style={{ borderRadius: r }} onError={() => setBad(true)} />;
});

/* ---------- dialogs ---------- */
export function Dialog({ open, onClose, title, sheet, children }) {
  const ref = useRef(null); const cb = useRef(onClose); cb.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement; const el = ref.current;
    document.documentElement.classList.add('zq-lock');
    const first = el.querySelector('[data-autofocus]') || el.querySelector('input,textarea,select,button'); if (first) first.focus();
    const k = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); cb.current(); }
      if (e.key === 'Tab') {
        const n = [...el.querySelectorAll('button,input,textarea,select,a[href]')].filter((x) => !x.disabled); if (!n.length) return;
        const a = n[0], z = n[n.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); document.documentElement.classList.remove('zq-lock'); if (prev && prev.focus) prev.focus(); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className={'zq-back' + (sheet ? ' end' : '')} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={sheet ? 'zq-sheet' : 'zq-dialog'}>
        <header className="zq-dhead"><b>{title}</b><button type="button" className="zq-icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button></header>
        {children}
      </div>
    </div>, document.body);
}
export function Confirm({ open, title, text, confirmLabel = 'Delete', onConfirm, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p style={{ color: 'var(--muted)', margin: 0 }}>{text}</p>
      <div className="zq-dactions"><button type="button" className="zq-btn" onClick={onClose}>Cancel</button>
        <button type="button" data-autofocus className="zq-btn danger" onClick={() => { onClose(); onConfirm(); }}>{confirmLabel}</button></div>
    </Dialog>
  );
}

/* ---------- states ---------- */
export const Skel = ({ w, h = 14, r, style, className = '' }) => <span className={'zq-skel ' + className} style={{ width: w, height: h, borderRadius: r, ...style }} aria-hidden="true" />;
export function AppCardSkel() {
  return <div className="zq-card" aria-hidden="true"><Skel w={64} h={64} r={16} style={{ flex: 'none' }} /><span className="zq-app-body" style={{ gap: 8 }}><Skel w="55%" h={16} /><Skel w="85%" h={12} /><Skel w="40%" h={12} /></span></div>;
}
export function PageSkeleton() {
  return <div className="zq-scope zq-detail" aria-busy="true" aria-label="Loading"><Skel h={150} r={28} /><div className="zq-grid">{[0, 1, 2, 3, 4, 5].map((i) => <AppCardSkel key={i} />)}</div></div>;
}
export function EmptyState({ title, text, children }) {
  return (
    <div className="zq-empty" role="status">
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect className="zq-draw" pathLength="1" x="8" y="14" width="48" height="36" rx="8" /><path className="zq-draw" pathLength="1" style={{ '--i': 3 }} d="M8 36h14l4 6h12l4-6h14" /></svg>
      <h3>{title}</h3>{text && <p>{text}</p>}{children}
    </div>
  );
}
export function ErrorState({ title = 'Something went wrong', text, onRetry, retryLabel = 'Try again' }) {
  return (
    <div className="zq-empty err" role="alert">
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path className="zq-draw" pathLength="1" d="M32 8 L58 54 H6 Z" /><path className="zq-draw" pathLength="1" style={{ '--i': 4 }} d="M32 26v12M32 45v1" /></svg>
      <h3>{title}</h3>{text && <p>{text}</p>}{onRetry && <button type="button" className="zq-btn primary" onClick={onRetry}>{retryLabel}</button>}
    </div>
  );
}
