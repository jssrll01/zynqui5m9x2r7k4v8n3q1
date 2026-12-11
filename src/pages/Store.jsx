import { useEffect, useMemo, useState, memo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Sparkles, Megaphone } from 'lucide-react';
import { supabase } from '../supabase';
import { AppIcon, Stars, Chip, EmptyState, ErrorState, AppCardSkel, Skel, Words, Typewriter, Strokes, ratingOf, tagline, fmtDate } from '../kit';

let cache = null;
export function useApps() {
  const [apps, setApps] = useState(cache);
  const [err, setErr] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true; setErr(false);
    supabase.from('apps_view').select('*').order('sort').order('name').then(({ data, error }) => {
      if (!live) return;
      if (error) { if (!cache) setErr(true); return; }
      cache = data || []; setApps(cache);
    });
    return () => { live = false; };
  }, [n]);
  return { apps, err, retry: () => setN((x) => x + 1) };
}

export const AppCard = memo(function AppCard({ app, i }) {
  const { avg, count } = ratingOf(app); const tl = tagline(app);
  return (
    <Link to={'/app/' + app.slug} className="zq-card zq-stagger" style={{ '--i': Math.min(i, 10) }}>
      <svg className="zq-bd" aria-hidden="true"><rect pathLength="1" /></svg>
      <AppIcon app={app} size={64} />
      <span className="zq-app-body">
        <b>{app.name}</b>
        {tl && <span className="zq-app-tag">{tl}</span>}
        <span className="zq-app-meta"><Stars value={avg} size={14} /><span>{count ? avg.toFixed(1) + ' (' + count + ')' : 'No ratings yet'}</span>{app.version && <span className="zq-dot">v{String(app.version).replace(/^v/i, '')}</span>}</span>
      </span>
      <span className="zq-viewchip" aria-hidden="true">View<ArrowRight size={14} /></span>
    </Link>
  );
});

function NewsPanel({ news, cls }) {
  return (
    <section className={'zq-panel ' + cls}>
      <h2><Megaphone size={17} aria-hidden="true" />Latest news</h2>
      {news === null ? <><Skel h={14} /><Skel h={14} w="70%" /></> : news.length === 0 ? <p style={{ color: 'var(--muted)' }}>No news yet.</p> : (
        <div>{news.map((x) => <Link key={x.id} to="/announcements" className="zq-news-link"><b>{x.title}</b><small>{fmtDate(x.published_at)}</small></Link>)}</div>
      )}
      <Link to="/announcements" className="zq-ul" style={{ fontWeight: 700, color: 'var(--accent-text)' }}>All announcements</Link>
    </section>
  );
}

export default function Store() {
  const { apps, err, retry } = useApps();
  const [news, setNews] = useState(null);
  const [sort, setSort] = useState('featured');
  const [cat, setCat] = useState('');
  useEffect(() => {
    let live = true;
    supabase.from('announcements').select('id,title,published_at').eq('is_published', true).lte('published_at', new Date().toISOString()).order('published_at', { ascending: false }).limit(3).then(({ data }) => { if (live) setNews(data || []); });
    return () => { live = false; };
  }, []);
  const cats = useMemo(() => [...new Set((apps || []).map((a) => a.category).filter((c) => typeof c === 'string' && c))], [apps]);
  const list = useMemo(() => {
    let l = (apps || []).filter((a) => !cat || a.category === cat);
    if (sort === 'az') l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'rating') l = [...l].sort((a, b) => ratingOf(b).avg - ratingOf(a).avg);
    return l;
  }, [apps, cat, sort]);
  return (
    <div className="zq-scope">
      <section className="zq-hero">
        <Strokes />
        <div className="zq-hero-body">
          <span className="zq-eyebrow"><Sparkles size={14} aria-hidden="true" />ZYNQUI App Store</span>
          <h1><Words text="Every ZYNQUI app, in one place" /></h1>
          <p className="zq-hero-sub"><Typewriter text="Discover, open and review every ZYNQUI web app." /></p>
        </div>
      </section>
      <div className="zq-store">
        <aside className="zq-rail" aria-label="Filters">
          <div className="zq-rail-group"><span className="zq-h">Sort</span>
            <div className="zq-chips">{[['featured', 'Featured'], ['az', 'A to Z'], ['rating', 'Top rated']].map(([k, l]) => <Chip key={k} on={sort === k} onClick={() => setSort(k)}>{l}</Chip>)}</div></div>
          {cats.length > 0 && <div className="zq-rail-group"><span className="zq-h">Category</span>
            <div className="zq-chips"><Chip on={!cat} onClick={() => setCat('')}>All</Chip>{cats.map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div></div>}
          <NewsPanel news={news} cls="zq-news-d" />
        </aside>
        <div className="zq-main-col">
          <div className="zq-sec-head"><h2>All apps</h2>{apps && <span>{list.length} {list.length === 1 ? 'app' : 'apps'}</span>}</div>
          {err && !apps ? <ErrorState title="Could not load apps" text="Check your connection and try again." onRetry={retry} />
            : !apps ? <div className="zq-grid wide" aria-busy="true" aria-label="Loading apps">{[0, 1, 2, 3, 4, 5].map((i) => <AppCardSkel key={i} />)}</div>
              : list.length === 0 ? <EmptyState title="No apps here yet" text="Try another category." />
                : <div className="zq-grid wide">{list.map((a, i) => <AppCard key={a.id} app={a} i={i} />)}</div>}
          <NewsPanel news={news} cls="zq-news-m" />
        </div>
      </div>
    </div>
  );
}

export function SearchPage() {
  const [sp] = useSearchParams();
  const q = (sp.get('q') || '').trim();
  const { apps, err, retry } = useApps();
  const [news, setNews] = useState(null);
  useEffect(() => {
    let live = true; setNews(null);
    if (!q) { setNews([]); return undefined; }
    const safe = q.replace(/[%,()]/g, ' ');
    supabase.from('announcements').select('id,title,published_at').eq('is_published', true).lte('published_at', new Date().toISOString()).ilike('title', '%' + safe + '%').order('published_at', { ascending: false }).limit(20).then(({ data }) => { if (live) setNews(data || []); });
    return () => { live = false; };
  }, [q]);
  const hits = useMemo(() => { const s = q.toLowerCase(); return s ? (apps || []).filter((a) => (a.name + ' ' + tagline(a)).toLowerCase().includes(s)) : []; }, [apps, q]);
  return (
    <div className="zq-scope zq-detail">
      <div className="zq-page-head"><h1>{q ? 'Results for "' + q + '"' : 'Search'}</h1><p>{q ? 'Apps and news matching your search.' : 'Type in the search box to find apps and news.'}</p></div>
      {!q ? <EmptyState title="Nothing to search yet" text="Press / to jump to the search box." />
        : err && !apps ? <ErrorState title="Could not search" onRetry={retry} />
          : !apps ? <div className="zq-grid" aria-busy="true">{[0, 1, 2].map((i) => <AppCardSkel key={i} />)}</div>
            : (
              <>
                <div className="zq-sec-head"><h2>Apps</h2><span>{hits.length}</span></div>
                {hits.length ? <div className="zq-grid wide">{hits.map((a, i) => <AppCard key={a.id} app={a} i={i} />)}</div> : <EmptyState title="No apps match" text="Try a shorter or different word." />}
                <div className="zq-sec-head"><h2>News</h2><span>{news ? news.length : ''}</span></div>
                {news === null ? <Skel h={64} r={20} /> : news.length ? <div className="zq-panel"><div>{news.map((x) => <Link key={x.id} to="/announcements" className="zq-news-link"><b>{x.title}</b><small>{fmtDate(x.published_at)}</small></Link>)}</div></div> : <EmptyState title="No news matches" />}
              </>
            )}
    </div>
  );
}
