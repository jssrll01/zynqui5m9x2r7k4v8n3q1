import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SearchX, ChevronRight, Star } from 'lucide-react';
import { supabase } from '../supabase';
import { AppRow, AppIcon, Empty, Skeleton } from '../ui';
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
const Loading = () => <><Skeleton h={176} r={28} /><div className="hscroll">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={120} w={86} r={20} />)}</div><div className="stack">{[0, 1, 2].map((i) => <Skeleton key={i} h={78} r={18} />)}</div></>;

const hue = (i) => 'linear-gradient(135deg,hsl(' + (238 + (i * 17) % 44) + ' 78% 52%),hsl(' + (268 + (i * 13) % 40) + ' 72% 42%))';
function Rail({ title, list }) {
  if (!list.length) return null;
  return (
    <section>
      <h2 className="sec rail">{title}<ChevronRight size={20} /></h2>
      <div className="hscroll">{list.map((a, i) => (
        <Link key={a.id} to={'/app/' + a.slug} className="tile2" style={{ '--i': i }}>
          <AppIcon app={a} size={86} /><b>{a.name}</b>
          <small>{Number(a.rating_count) ? <>{Number(a.rating_avg).toFixed(1)}<Star size={11} fill="currentColor" /></> : a.category}</small>
        </Link>))}</div>
    </section>
  );
}
export default function Store() {
  const { apps, err } = useApps();
  const [cat, setCat] = useState('All');
  const all = apps || [];
  const cats = useMemo(() => ['All', ...new Set(all.map((a) => a.category))], [apps]); // eslint-disable-line
  const list = all.filter((a) => cat === 'All' || a.category === cat);
  const feat = ['xmarket', 'xentra', 'motionx', 'aftercode', 'tunex'].map((k) => all.find((a) => { const n = a.name.toLowerCase().replace(/[^a-z0-9]/g, ''); return n === k || n.startsWith(k) || a.slug === k; })).filter(Boolean);
  const fresh = [...all].sort((a, b) => (new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime()) || String(a.name).localeCompare(String(b.name))).slice(0, 10);
  const top = all.filter((a) => Number(a.rating_count) > 0).sort((a, b) => Number(b.rating_avg) - Number(a.rating_avg)).slice(0, 12);
  return (
    <>
      {err && <div className="notice bad">{err}</div>}
      {apps === null ? <Loading /> : (
        <>
          <div className="chips">{cats.map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
          {cat === 'All' && feat.length > 0 && (
            <div className="hscroll feats">{feat.map((a, i) => (
              <Link key={a.id} to={'/app/' + a.slug} className="feat" style={{ background: hue(i), '--i': i }}>
                <span className="feat-k">Featured</span><b>{a.name}</b><p>{a.tagline || a.category}</p><span className="feat-go">Get started</span>
                <span className="feat-ic"><AppIcon app={a} size={84} /></span>
              </Link>))}</div>
          )}
          {cat === 'All' && <><Rail title="Recently updated" list={fresh} /><Rail title="Top rated" list={top} /></>}
          <h2 className="sec">{cat === 'All' ? 'All apps' : cat}<small className="cnt">{list.length}</small></h2>
          {list.length === 0 ? <Empty icon={SearchX} title="No apps here yet" /> : <div className="stack">{list.map((a, i) => <AppRow key={a.id} app={a} i={i} />)}</div>}
        </>
      )}
    </>
  );
}

export function SearchPage() {
  const [sp] = useSearchParams();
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
