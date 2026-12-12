import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { LayoutGrid, Megaphone, LifeBuoy, User, Search, ShoppingBag } from 'lucide-react';
import { AuthProvider, useAuth } from './auth';
import { ToastProvider, Empty, Avatar } from './ui';
import { configured } from './supabase';
import Store, { SearchPage } from './pages/Store';
import AppPage from './pages/AppPage';
import Announcements from './pages/Announcements';
import Support from './pages/Support';
import { Auth, Account } from './pages/Auth';
import { MyReviews, MyTickets } from './pages/AccountPages';
import { About, Privacy, Terms } from './pages/Info';
import PrivacyPolicy from './pages/PrivacyPolicy.jsx';

function Shell() {
  const nav = useNavigate();
  const loc = useLocation();
  const { user, profile } = useAuth();
  const [q, setQ] = useState('');
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { if (loc.pathname === '/search') setQ(new URLSearchParams(loc.search).get('q') || ''); }, [loc.pathname, loc.search]);
  const go = (e) => { e.preventDefault(); if (q.trim()) nav('/search?q=' + encodeURIComponent(q.trim())); };
  const items = [['/', 'Apps', LayoutGrid], ['/announcements', 'News', Megaphone], ['/support', 'Support', LifeBuoy], user ? ['/account', 'Account', User] : ['/login', 'Sign in', User]];
  return (
    <>
      <header className="top"><span className="pbar" key={loc.pathname} /><div className="wrap">
        <Link to="/" className="logo"><span className="logo-mark"><ShoppingBag size={18} /></span><b>ZYNQUI</b></Link>
        <nav className="dnav">{items.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'}>{l}</NavLink>)}</nav>
        <form className="search" onSubmit={go}><Search size={16} /><input value={q} onChange={(e) => { const v = e.target.value; setQ(v); if (loc.pathname === '/search') nav('/search?q=' + encodeURIComponent(v), { replace: true }); }} placeholder="Search apps and news" aria-label="Search" /></form>
        <Link to={user ? '/account' : '/login'} className="hav" aria-label="Account">{user ? <Avatar name={(profile && profile.username) || String(user.email || '?')} url={profile && profile.avatar_url} size={36} /> : <User size={18} />}</Link>
      </div></header>
      <main className="wrap page" key={loc.pathname}>
        <Routes>
          <Route path="/" element={<Store />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/app/:slug" element={<AppPage />} />
          <Route path="/announcements" element={<Announcements />} />
          <Route path="/support" element={<Support />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/account" element={user ? <Account /> : <Navigate to="/login" />} />
          <Route path="/account/reviews" element={user ? <MyReviews /> : <Navigate to="/login" />} />
          <Route path="/account/tickets" element={user ? <MyTickets /> : <Navigate to="/login" />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<Empty title="Page not found"><Link className="btn primary" to="/">Back to the store</Link></Empty>} />
        </Routes>
      </main>
      <footer className="foot wrap"><span>© 2026 ZYNQUI</span></footer>
      <nav className="tabs">{items.map(([to, l, I]) => <NavLink key={to} to={to} end={to === '/'}><i className="ti"><I size={21} /></i><span>{l}</span></NavLink>)}</nav>
    </>
  );
}
export default function App() {
  if (!configured) return <div className="wrap"><Empty title="Missing configuration" text="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env or in your host settings." /></div>;
  return <BrowserRouter><ToastProvider><AuthProvider><Shell /></AuthProvider></ToastProvider></BrowserRouter>;
}
