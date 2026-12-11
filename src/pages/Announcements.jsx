import { useEffect, useState } from 'react';
import { Pin, Megaphone } from 'lucide-react';
import { supabase } from '../supabase';
import { Skeleton, Empty } from '../ui';
import { when } from '../lib';

export default function Announcements() {
  const [cats, setCats] = useState([]);
  const [rows, setRows] = useState(null);
  const [cat, setCat] = useState('all');
  const [open, setOpen] = useState(null);
  useEffect(() => {
    supabase.from('announcement_categories').select('*').order('sort').then(({ data }) => setCats(data || []));
    supabase.from('announcements').select('id,title,body,pinned,published_at,announcement_categories(name,slug)')
      .eq('is_published', true).lte('published_at', new Date().toISOString())
      .order('pinned', { ascending: false }).order('published_at', { ascending: false }).limit(100)
      .then(({ data }) => setRows(data || []));
  }, []);
  const list = (rows || []).filter((r) => cat === 'all' || (r.announcement_categories && r.announcement_categories.slug === cat));
  return (
    <>
      <h1 className="h1">Announcements</h1>
      <div className="chips"><button className={'chip' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')}>All</button>
        {cats.map((c) => <button key={c.id} className={'chip' + (cat === c.slug ? ' on' : '')} onClick={() => setCat(c.slug)}>{c.name}</button>)}</div>
      {rows === null ? <div className="stack"><Skeleton h={110} /><Skeleton h={110} /></div>
        : list.length === 0 ? <Empty icon={Megaphone} title="Nothing posted here yet" />
        : <div className="stack">{list.map((r, i) => (
          <article key={r.id} className="card note" style={{ '--i': i }}>
            <div className="meta">{r.pinned && <span className="badge warn"><Pin size={12} />Pinned</span>}
              {r.announcement_categories && <span className="badge">{r.announcement_categories.name}</span>}<small>{when(r.published_at)}</small></div>
            <b>{r.title}</b>
            <p className={open === r.id ? '' : 'clamp3'}>{r.body}</p>
            {r.body.length > 140 && <button className="link" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Show less' : 'Read more'}</button>}
          </article>))}</div>}
    </>
  );
}
