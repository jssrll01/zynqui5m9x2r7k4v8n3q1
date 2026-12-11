import { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronDown, Pin } from 'lucide-react';
import { fetchNews } from '../news';
import { Chip, EmptyState, ErrorState, Skel, fmtDate } from '../kit';

const Item = memo(function Item({ x, i, focus }) {
  const [open, setOpen] = useState(x.pinned || focus);
  const ref = useRef(null);
  useEffect(() => { if (focus) { const t = setTimeout(() => ref.current && ref.current.scrollIntoView({ block: 'start', behavior: 'smooth' }), 300); return () => clearTimeout(t); } return undefined; }, [focus]);
  const id = 'n-' + x.id;
  return (
    <article ref={ref} id={id} className={'zq-news-item zq-stagger' + (open ? ' open' : '')} style={{ '--i': Math.min(i, 8) }}>
      <button type="button" className="zq-news-btn" aria-expanded={open} aria-controls={id + '-b'} onClick={() => setOpen(!open)}>
        <span className="t"><b>{x.title}</b><small>{x.pinned && <span className="zq-badge"><Pin size={11} aria-hidden="true" />Pinned</span>}{x.cat && <span className="zq-badge">{x.cat.name}</span>}{x.date && <span>{fmtDate(x.date)}</span>}</small></span>
        <ChevronDown className="chev" size={20} aria-hidden="true" />
      </button>
      <div className="zq-collapse" id={id + '-b'}><div><p>{x.body || 'No details.'}</p></div></div>
    </article>
  );
});

export default function Announcements() {
  const { hash } = useLocation();
  const focusId = hash.startsWith('#n-') ? decodeURIComponent(hash.slice(3)) : '';
  const [items, setItems] = useState(null);
  const [err, setErr] = useState(null);
  const [cat, setCat] = useState('');
  const load = useCallback(() => {
    setErr(null); setItems(null);
    fetchNews(true).then(setItems).catch((e) => setErr((e && e.message) || 'Unknown error'));
  }, []);
  useEffect(() => { load(); }, [load]);
  const cats = useMemo(() => { const m = new Map(); (items || []).forEach((x) => { if (x.cat) m.set(x.cat.slug, x.cat); }); return [...m.values()]; }, [items]);
  const list = useMemo(() => (items || []).filter((x) => !cat || (x.cat && x.cat.slug === cat)), [items, cat]);
  return (
    <div className="zq-scope zq-detail">
      <div className="zq-page-head"><h1><span className="zq-ul on">News</span></h1><p>Updates, releases and announcements from ZYNQUI.</p></div>
      {cats.length > 0 && <div className="zq-chips" aria-label="Categories"><Chip on={!cat} onClick={() => setCat('')}>All</Chip>{cats.map((c) => <Chip key={c.slug} on={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</Chip>)}</div>}
      {err ? <ErrorState title="Could not load news" text={err} onRetry={load} />
        : !items ? <div className="zq-list" aria-busy="true">{[0, 1, 2].map((i) => <Skel key={i} h={72} r={20} />)}</div>
          : list.length === 0 ? <EmptyState title="Nothing here yet" text="New announcements will show up here." />
            : <div className="zq-list">{list.map((x, i) => <Item key={x.id} x={x} i={i} focus={x.id === focusId} />)}</div>}
    </div>
  );
}
