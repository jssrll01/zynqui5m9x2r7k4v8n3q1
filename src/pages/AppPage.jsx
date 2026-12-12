import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Flag, SearchX, Star, Trash2 } from 'lucide-react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { AppIcon, Stars, Empty, Skeleton, ReviewItem, useToast } from '../ui';
import { when, whenFull } from '../lib';

export function ReviewBox({ app, onChange }) {
  const { user } = useAuth();
  const show = useToast();
  const loc = useLocation();
  const uid = user ? user.id : null;
  const [rows, setRows] = useState(null);
  const [mine, setMine] = useState(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data } = await supabase.from('reviews_view').select('*').eq('app_id', app.id).order('created_at', { ascending: false }).limit(200);
    setRows(data || []);
    if (uid) {
      const m = await supabase.from('reviews').select('id,rating,body').eq('app_id', app.id).eq('user_id', uid).maybeSingle();
      setMine(m.data);
      setRating(m.data ? m.data.rating : 0);
      setBody(m.data ? m.data.body : '');
    }
  }, [app.id, uid]);
  useEffect(() => { setRows(null); load(); }, [load]);
  const save = async (e) => {
    e.preventDefault();
    const b = body.trim();
    if (rating < 1) return show('Pick 1 to 5 stars.', 'error');
    if (b.length < 3) return show('Write at least 3 characters.', 'error');
    setBusy(true);
    const { error } = await supabase.from('reviews').upsert({ user_id: uid, app_id: app.id, rating, body: b }, { onConflict: 'user_id,app_id' });
    setBusy(false);
    if (error) return show(error.message, 'error');
    show(mine ? 'Review updated' : 'Thanks for your review', 'ok');
    await load(); if (onChange) onChange();
  };
  const del = async () => {
    if (!window.confirm('Delete your review?')) return;
    const { error } = await supabase.from('reviews').delete().eq('id', mine.id);
    if (error) return show(error.message, 'error');
    setMine(null); setRating(0); setBody(''); show('Review deleted', 'ok');
    await load(); if (onChange) onChange();
  };
  const dist = [5, 4, 3, 2, 1].map((n) => (rows || []).filter((r) => r.rating === n).length);
  const total = (rows || []).length;
  const avg = total ? (rows.reduce((s, r) => s + r.rating, 0) / total) : 0;
  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><h2 className="sec">Ratings and reviews</h2><Link to="/support" state={{ app: app.id }} aria-label={'Report a problem with ' + app.name} title="Report a problem" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 12, background: '#fff', border: '1px solid #E6EAF0', color: '#475569' }}><Flag size={17} /></Link></div>
      <div className="card sum">
        <div className="big"><b>{total ? avg.toFixed(1) : '0.0'}</b><Stars value={avg} size={14} /><small>{total} review{total === 1 ? '' : 's'}</small></div>
        <div className="bars">{dist.map((c, i) => <div key={i}><span>{5 - i}</span><i><u style={{ width: (total ? (c / total) * 100 : 0) + '%' }} /></i></div>)}</div>
      </div>
      {user ? (
        <form className="card form" onSubmit={save}>
          <b>{mine ? 'Edit your review' : 'Write a review for ' + app.name}</b>
          <Stars value={rating} size={30} onChange={setRating} />
          <textarea value={body} maxLength={1000} rows={4} onChange={(e) => setBody(e.target.value)} placeholder="Tell others what you think" />
          <small>{body.length}/1000</small>
          <div className="actions"><button className="btn primary" disabled={busy}>{busy ? 'Saving...' : mine ? 'Update review' : 'Submit review'}</button>
            {mine && <button type="button" className="btn" onClick={del}><Trash2 size={16} />Delete</button>}</div>
        </form>
      ) : <div className="card form"><b>Sign in to write a review</b><Link className="btn primary" to="/login" state={{ from: loc.pathname }}>Sign in</Link></div>}
      {rows === null ? <Skeleton h={90} /> : rows.length ? <div className="stack">{rows.map((r) => <ReviewItem key={r.id} r={r} />)}</div> : <p className="muted pad">No reviews yet. Be the first.</p>}
    </section>
  );
}

export default function AppPage() {
  const { slug } = useParams();
  const nav = useNavigate();
  const [app, setApp] = useState(undefined);
  const [more, setMore] = useState(false);
  const load = useCallback(() => supabase.from('apps_view').select('*').eq('slug', slug).maybeSingle().then(({ data }) => setApp(data)), [slug]);
  useEffect(() => { setApp(undefined); load(); }, [load]);
  if (app === undefined) return <div className="stack"><Skeleton h={110} /><Skeleton h={200} /></div>;
  if (!app) return <Empty icon={SearchX} title="App not found"><Link className="btn primary" to="/">Back to the store</Link></Empty>;
  const ok = app.url && /^https:\/\//i.test(app.url);
  const n = Number(app.rating_avg);
  return (
    <>
      <button type="button" className="btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Back" style={{ width: 40, height: 40, padding: 0, marginBottom: 8 }}><ArrowLeft size={20} /></button>
      <div className="head pl"><AppIcon app={app} size={92} />
        <div className="head-m"><h1>{app.name}</h1><b className="dev">{app.developer}</b><span className="muted">{app.category}</span></div></div>
      <div className="stats">
        <div><b>{app.rating_count ? n.toFixed(1) : '-'}{app.rating_count ? <Star size={13} fill="currentColor" /> : null}</b><small>{app.rating_count ? app.rating_count + ' review' + (app.rating_count === 1 ? '' : 's') : 'No reviews'}</small></div>
        <div><b>{app.version}</b><small>Version</small></div>
        <div><b>{app.category}</b><small>Category</small></div>
      </div>
      <div className="actions install">{ok ? <a className="btn primary" href={app.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} />Open {app.name}</a> : <button className="btn" disabled>Coming soon</button>}</div>
      <h2 className="sec">About this app</h2>
      <p className={'desc' + (more ? '' : ' clamp')}>{app.description}</p>
      <button className="link" onClick={() => setMore(!more)}>{more ? 'Show less' : 'Read more'}</button>
      <h2 className="sec">App info</h2>
      <div className="card info">
        <div><small>Developer</small><b>{app.developer}</b></div><div><small>Version</small><b>{app.version}</b></div>
        <div><small>Released</small><b>{when(app.released_at)}</b></div><div><small>Latest update</small><b>{whenFull(app.updated_at)}</b></div>
        <div><small>Category</small><b>{app.category}</b></div>
      </div>
      <ReviewBox app={app} onChange={load} />
    </>
  );
}
