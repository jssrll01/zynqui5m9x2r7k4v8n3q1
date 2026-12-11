import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, SearchX } from 'lucide-react';
import { supabase } from '../supabase';
import { AppRow, Empty, Skeleton } from '../ui';
import { clean, when } from '../lib';

const CK = 'zq_apps_v1';
const readCache = () => { try { const j = JSON.parse(localStorage.getItem(CK) || 'null'); return Array.isArray(j) ? j : null; } catch (e) { return null; } };
const prefetch = (list) => list.forEach((a) => { if (a.logo_url && /^(https:\/\/|\/logos\/|\/icons\/)/i.test(a.logo_url)) { const im = new Image(); im.decoding = 'async'; im.src = a.logo_url; } });

export function useApps() {
  const [apps, setApps] = useState(readCache);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (apps) prefetch(apps);
    supabase.from('apps_view').select('*').order('sort').order('name').then(({ data, error }) => {
      if (error) { setErr(error.message); if (!apps) setApps([]); return; }
      const list = data || [];
      setApps(list); prefetch(list);
      try { localStorage.setItem(CK, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
    });
  }, []); // eslint-disable-line
  return { apps, err };
}
const Loading = () => <div className="stack">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={88} r={18} />)}</div>;

export default function Store() {
  const { apps, err } = useApps();
  const [cat, setCat] = useState('All');
  const cats = useMemo(() => ['All', ...new Set((apps || []).map((a) => a.category))], [apps]);
  const list = (apps || []).filter((a) => cat === 'All' || a.category === cat);
  return (
    <>
      <section className="hero"><span className="blob b1" /><span className="blob b2" />
        <h1>Every ZYNQUI app.<br />One store.</h1>
        <p>Open, install and review the web apps built by ZYNQUI.</p>
        {apps && <span className="pill"><Sparkles size={14} />{apps.length} apps available</span>}
      </section>
      {err && <div className="notice bad">{err}</div>}
      {apps === null ? <Loading /> : (
        <>
          <h2 className="sec">All apps</h2>
          <div className="chips">{cats.map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
          {list.length === 0 ? <Empty icon={SearchX} title="No apps here yet" /> : <div className="stack">{list.map((a, i) => <AppRow key={a.id} app={a} i={i} />)}</div>}
        </>
      )}
    </>
  );
}

export function SearchPage() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const { apps } = useApps();
  const [news, setNews] = useState(null);
  useEffect(() => {
    const t = clean(q);
    if (t.length < 2) { setNews([]); return undefined; }
    let live = true;
    const h = setTimeout(async () => {
      const { data } = await supabase.from('announcements').select('id,title,published_at').eq('is_published', true).lte('published_at', new Date().toISOString())
        .or('title.ilike.%' + t + '%,body.ilike.%' + t + '%').order('published_at', { ascending: false }).limit(10);
      if (live) setNews(data || []);
    }, 250);
    return () => { live = false; clearTimeout(h); };
  }, [q]);
  const t = q.trim().toLowerCase();
  const hits = (apps || []).filter((a) => t && (a.name + ' ' + (a.tagline || '') + ' ' + a.description + ' ' + a.category).toLowerCase().includes(t));
  return (
    <>
      <h1 className="h1">Search</h1>
      <div className="search wide"><input autoFocus value={q} onChange={(e) => setSp({ q: e.target.value }, { replace: true })} placeholder="Search apps and news" aria-label="Search" /></div>
      {t.length < 2 ? <Empty icon={SearchX} title="Type at least 2 letters" /> : apps === null ? <Loading /> : (
        <>
          <h2 className="sec">Apps ({hits.length})</h2>
          {hits.length ? <div className="stack">{hits.map((a, i) => <AppRow key={a.id} app={a} i={i} />)}</div> : <Empty title="No apps match" />}
          <h2 className="sec">Announcements ({news ? news.length : 0})</h2>
          {news && news.length ? <div className="stack">{news.map((n) => <Link key={n.id} className="card note lift" to="/announcements"><b>{n.title}</b><small>{when(n.published_at)}</small></Link>)}</div> : <Empty title="No announcements match" />}
        </>
      )}
    </>
  );
}
