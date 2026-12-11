import { useCallback, useEffect, useMemo, useState, memo } from 'react';
import { ChevronDown, Pin } from 'lucide-react';
import { supabase } from '../supabase';
import { Chip, EmptyState, ErrorState, Skel, fmtDate } from '../kit';

const catOf = (x) => (Array.isArray(x.announcement_categories) ? x.announcement_categories[0] : x.announcement_categories) || null;

const Item = memo(function Item({ x, i }) {
  const [open, setOpen] = useState(!!x.pinned);
  const c = catOf(x); const id = 'ann-' + x.id;
  return (
    <article className={'zq-news-item zq-stagger' + (open ? ' open' : '')} style={{ '--i': Math.min(i, 8) }}>
      <button type="button" className="zq-news-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className="t"><b>{x.title}</b><small>{x.pinned && <span className="zq-badge"><Pin size={11} aria-hidden="true" />Pinned</span>}{c && <span className="zq-badge">{c.name}</span>}<span>{fmtDate(x.published_at)}</span></small></span>
        <ChevronDown className="chev" size={20} aria-hidden="true" />
      </button>
      <div className="zq-collapse" id={id}><div><p>{x.body}</p></div></div>
    </article>
  );
});

export default function Announcements() {
  const [cats, setCats] = useState([]);
  const [items, setItems] = useState(null);
  const [err, setErr] = useState(false);
  const [cat, setCat] = useState('');
  useEffect(() => { supabase.from('announcement_categories').select('*').order('sort').then(({ data }) => setCats(data || [])); }, []);
  const load = useCallback(() => {
    setErr(false);
    supabase.from('announcements').select('id,title,body,pinned,published_at,announcement_categories(name,slug)').eq('is_published', true).lte('published_at', new Date().toISOString()).order('pinned', { ascending: false }).order('published_at', { ascending: false })
      .then(({ data, error }) => { if (error) { setErr(true); return; } setItems(data || []); });
  }, []);
  useEffect(() => { load(); }, [load]);
  const list = useMemo(() => (items || []).filter((x) => !cat || (catOf(x) && catOf(x).slug === cat)), [items, cat]);
  return (
    <div className="zq-scope zq-detail">
      <div className="zq-page-head"><h1><span className="zq-ul on">News</span></h1><p>Updates, releases and announcements from ZYNQUI.</p></div>
      {cats.length > 0 && <div className="zq-chips" aria-label="Categories"><Chip on={!cat} onClick={() => setCat('')}>All</Chip>{cats.map((c) => <Chip key={c.slug} on={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</Chip>)}</div>}
      {err ? <ErrorState title="Could not load news" onRetry={load} />
        : !items ? <div className="zq-list" aria-busy="true">{[0, 1, 2].map((i) => <Skel key={i} h={72} r={20} />)}</div>
          : list.length === 0 ? <EmptyState title="Nothing here yet" text="New announcements will show up here." />
            : <div className="zq-list">{list.map((x, i) => <Item key={x.id} x={x} i={i} />)}</div>}
    </div>
  );
}
