import { lazy, Suspense, useEffect, useRef, useState, Component } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { LayoutGrid, Megaphone, LifeBuoy, User, Search, ShoppingBag } from 'lucide-react';
import { AuthProvider, useAuth } from './auth';
import { ToastProvider } from './ui';
import { configured } from './supabase';
import { Toasts, OfflineBanner, EmptyState, ErrorState, PageSkeleton, applyTheme } from './kit';

const Store = lazy(() => import('./pages/Store'));
const SearchPage = lazy(() => import('./pages/Store').then((m) => ({ default: m.SearchPage })));
const AppPage = lazy(() => import('./pages/AppPage'));
const Announcements = lazy(() => import('./pages/Announcements'));
const Support = lazy(() => import('./pages/Support'));
const Auth = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Auth })));
const Account = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Account })));
const MyReviews = lazy(() => import('./pages/AccountPages').then((m) => ({ default: m.MyReviews })));
const MyTickets = lazy(() => import('./pages/AccountPages').then((m) => ({ default: m.MyTickets })));
const About = lazy(() => import('./pages/Info').then((m) => ({ default: m.About })));
const Terms = lazy(() => import('./pages/Info').then((m) => ({ default: m.Terms })));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy.jsx'));

const ORD = (p) => (p === '/' || p.startsWith('/app/') || p.startsWith('/search') ? 0 : p.startsWith('/announcements') ? 1 : p.startsWith('/support') ? 2 : /^\/(account|login|register)/.test(p) ? 3 : 4);
const DEP = (p) => p.split('/').filter(Boolean).length;
const TAB_ROOTS = ['/', '/announcements', '/support', '/account', '/login'];

class Boundary extends Component {
  state = { e: false };
  static getDerivedStateFromError() { return { e: true }; }
  render() { return this.state.e ? <ErrorState title="This screen failed to load" text="Check your connection and try again." onRetry={() => location.reload()} retryLabel="Reload" /> : this.props.children; }
}
const Legacy = ({ children }) => <div className="zq-legacy wrap page">{children}</div>;
const NotFound = () => <div className="zq-scope"><EmptyState title="Page not found" text="That page does not exist or has moved."><Link className="zq-btn primary" to="/">Back to the store</Link></EmptyState></div>;

function Shell() {
  const nav = useNavigate();
  const loc = useLocation();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const sref = useRef(null);
  const prev = useRef({ o: ORD(loc.pathname), d: DEP(loc.pathname) });
  const cur = { o: ORD(loc.pathname), d: DEP(loc.pathname) };
  const dir = cur.o !== prev.current.o ? (cur.o < prev.current.o ? 'back' : 'fwd') : cur.d < prev.current.d ? 'back' : 'fwd';
  const path = loc.pathname.replace(/\/+$/, '') || '/';
  const tabsOn = TAB_ROOTS.includes(path);
  useEffect(() => {
    applyTheme('system');
    const mq = matchMedia('(prefers-color-scheme: dark)'); const f = () => applyTheme('system');
    mq.addEventListener('change', f); return () => mq.removeEventListener('change', f);
  }, []);
  useEffect(() => { prev.current = { o: ORD(loc.pathname), d: DEP(loc.pathname) }; if (!loc.hash) window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { if (loc.pathname === '/search') setQ(new URLSearchParams(loc.search).get('q') || ''); }, [loc.pathname, loc.search]);
  useEffect(() => {
    const k = (e) => {
      const t = (document.activeElement && document.activeElement.tagName) || '';
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(t) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); if (sref.current) sref.current.focus(); }
    };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, []);
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav('/search?q=' + encodeURIComponent(q.trim())); if (sref.current) sref.current.blur(); } };
  const items = [['/', 'Apps', LayoutGrid], ['/announcements', 'News', Megaphone], ['/support', 'Support', LifeBuoy], user ? ['/account', 'Account', User] : ['/login', 'Sign in', User]];
  const idx = cur.o <= 3 ? cur.o : -1;
  return (
    <div className={'zq-shell' + (tabsOn ? '' : ' no-tabs')}>
      <a className="zq-skip" href="#main">Skip to content</a>
      <div className="zq-route" key={loc.key} aria-hidden="true" />
      <header className="zq-header"><div className="zq-header-in">
        <Link to="/" className="zq-logo" aria-label="ZYNQUI home"><span className="zq-mark"><ShoppingBag size={19} /></span><b>ZYNQUI</b></Link>
        <nav className="zq-dnav" aria-label="Primary">{items.map(([to, l], i) => <Link key={to} to={to} className={'zq-nl' + (i === idx ? ' on' : '')} aria-current={i === idx ? 'page' : undefined}>{l}</Link>)}</nav>
        <form className="zq-search" onSubmit={go} role="search"><Search size={17} aria-hidden="true" /><input ref={sref} type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps" aria-label="Search apps and news" /><kbd aria-hidden="true">/</kbd></form>
      </div></header>
      <OfflineBanner />
      <main id="main" className="zq-main" key={loc.pathname} data-dir={dir}>
        <Boundary key={loc.pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route path="/" element={<Store />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/app/:slug" element={<AppPage />} />
              <Route path="/announcements" element={<Announcements />} />
              <Route path="/support" element={<Support />} />
              <Route path="/login" element={<Legacy><Auth mode="login" /></Legacy>} />
              <Route path="/register" element={<Legacy><Auth mode="register" /></Legacy>} />
              <Route path="/account" element={user ? <Legacy><Account /></Legacy> : <Navigate to="/login" />} />
              <Route path="/account/reviews" element={user ? <MyReviews /> : <Navigate to="/login" />} />
              <Route path="/account/tickets" element={user ? <MyTickets /> : <Navigate to="/login" />} />
              <Route path="/about" element={<Legacy><About /></Legacy>} />
              <Route path="/privacy" element={<Legacy><PrivacyPolicy /></Legacy>} />
              <Route path="/terms" element={<Legacy><Terms /></Legacy>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </Boundary>
      </main>
      <footer className="zq-foot"><div className="zq-foot-in">
        <span>&copy; 2026 ZYNQUI</span>
        <nav className="zq-foot-links" aria-label="Footer"><Link to="/about">About</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav>
      </div></footer>
      <nav className={'zq-tabs' + (tabsOn ? '' : ' off')} aria-label="Primary mobile" aria-hidden={tabsOn ? undefined : true}>
        <span className="zq-tab-ind" style={{ transform: 'translate3d(' + Math.max(idx, 0) * 100 + '%,0,0)', opacity: idx < 0 ? 0 : 1 }} aria-hidden="true"><i /></span>
        {items.map(([to, l, I], i) => <Link key={to} to={to} tabIndex={tabsOn ? undefined : -1} className={'zq-tab' + (i === idx ? ' on' : '')} aria-current={i === idx ? 'page' : undefined}><I size={21} aria-hidden="true" /><span>{l}</span></Link>)}
      </nav>
      <Toasts />
    </div>
  );
}
export default function App() {
  if (!configured) return <div className="zq-shell"><main className="zq-main zq-scope"><EmptyState title="Missing configuration" text="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env or in your host settings." /></main></div>;
  return <BrowserRouter><ToastProvider><AuthProvider><Shell /></AuthProvider></ToastProvider></BrowserRouter>;
}
