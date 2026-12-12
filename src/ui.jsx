import { createContext, useCallback, useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { ago } from './lib';
import { cld } from './avatar';

export const grad = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return `linear-gradient(135deg,hsl(${h} 80% 58%),hsl(${(h + 50) % 360} 80% 48%))`; };
export function AppIcon({ app, size = 64 }) {
  const [badUrl, setBadUrl] = useState('');
  const st = { width: size, height: size, borderRadius: size * 0.23, fontSize: size * 0.44 };
  return app.logo_url && badUrl !== app.logo_url && /^(https:\/\/|\/logos\/)/i.test(app.logo_url)
    ? <img className="appicon" src={app.logo_url} alt="" style={st} decoding="async" onError={() => setBadUrl(app.logo_url)} />
    : <span className="appicon ph" style={{ ...st, background: grad(app.name) }}>{app.name[0]}</span>;
}
export function Stars({ value = 0, size = 16, onChange }) {
  const v = Math.round(value);
  return (
    <span className="stars" aria-label={value + ' out of 5'}>
      {[1, 2, 3, 4, 5].map((n) => {
        const el = <Star size={size} className={n <= v ? 'on' : ''} fill={n <= v ? 'currentColor' : 'none'} />;
        return onChange
          ? <button type="button" key={n} aria-label={n + ' star' + (n > 1 ? 's' : '')} onClick={() => onChange(n)}>{el}</button>
          : <span key={n}>{el}</span>;
      })}
    </span>
  );
}
export const Skeleton = ({ h = 60, w = '100%', r = 14 }) => <div className="sk" style={{ height: h, width: w, borderRadius: r }} />;
export const Empty = ({ icon: Icon, title, text, children }) => (
  <div className="empty card">{Icon && <Icon size={34} />}<b>{title}</b>{text && <p>{text}</p>}{children}</div>
);
export function AppRow({ app, i = 0 }) {
  const n = Number(app.rating_avg);
  return (
    <Link to={'/app/' + app.slug} className="row lift" style={{ '--i': i }}>
      <AppIcon app={app} size={58} />
      <div className="row-m"><b>{app.name}</b><span>{app.tagline || app.category}</span>
        <small>{app.rating_count ? <><i className="rt">{n.toFixed(1)}<Star size={11} fill="currentColor" /></i> · </> : null}{app.category} · {app.version}</small></div>
      <span className="get">View</span>
    </Link>
  );
}
export function ReviewItem({ r, showApp }) {
  return (
    <div className="rev">
      <Avatar name={r.username} url={r.avatar_url} size={38} />
      <div><div className="rev-h"><b>@{r.username || 'user'}</b><Stars value={r.rating} size={13} /><small>{ago(r.created_at)}</small></div>
        {showApp && <Link className="rev-app" to={'/app/' + r.app_slug}>{r.app_name}</Link>}
        <p>{r.body}</p></div>
    </div>
  );
}
const T = createContext(() => {});
export const useToast = () => useContext(T);
export function ToastProvider({ children }) {
  const [l, setL] = useState([]);
  const show = useCallback((m, type = 'info') => {
    const id = Math.random();
    setL((p) => [...p.slice(-2), { id, m, type }]);
    setTimeout(() => setL((p) => p.filter((x) => x.id !== id)), 3500);
  }, []);
  return <T.Provider value={show}>{children}<div className="toasts" role="status">{l.map((t) => <div key={t.id} className={'toast ' + t.type}>{t.m}</div>)}</div></T.Provider>;
}

export function Avatar({ name, url, size = 38 }) {
  return url
    ? <img className="av av-img" src={cld(url, size)} alt="" width={size} height={size} loading="lazy" />
    : <span className="av">{(name || '?')[0].toUpperCase()}</span>;
}
