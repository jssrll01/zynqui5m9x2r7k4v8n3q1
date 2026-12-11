import { useCallback, useEffect, useMemo, useState, memo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, Share2, Check, Trash2, ArrowLeft } from 'lucide-react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { AppIcon, Stars, StarInput, Ring, Btn, Confirm, Reveal, Skel, EmptyState, ErrorState, toast, ratingOf, appUrl, tagline, longText, fmtDate, copyText } from '../kit';

const Review = memo(function Review({ r }) {
  const name = r.username || r.user_name || r.author || r.display_name || 'User';
  return (
    <div className="zq-review">
      {r.avatar_url ? <img className="zq-avatar" src={r.avatar_url} alt="" width="44" height="44" loading="lazy" decoding="async" /> : <span className="zq-avatar" aria-hidden="true">{String(name).slice(0, 1).toUpperCase()}</span>}
      <div><div className="zq-review-head"><b>{name}</b><Stars value={+r.rating || 0} size={14} /><small>{fmtDate(r.created_at)}</small></div>{r.body && <p>{r.body}</p>}</div>
    </div>
  );
});

export default function AppPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const uid = user && user.id;
  const [app, setApp] = useState(undefined);
  const [failed, setFailed] = useState(false);
  const [reviews, setReviews] = useState(null);
  const [mine, setMine] = useState(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [askDel, setAskDel] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    return supabase.from('apps_view').select('*').eq('slug', slug).maybeSingle().then(({ data, error }) => { if (error) { setFailed(true); return; } setApp(data); });
  }, [slug]);
  useEffect(() => { setApp(undefined); setReviews(null); load(); }, [load]);

  const loadReviews = useCallback(async () => {
    if (!app) return;
    const { data } = await supabase.from('reviews_view').select('*').eq('app_id', app.id).order('created_at', { ascending: false }).limit(200);
    setReviews(data || []);
    if (uid) {
      const m = await supabase.from('reviews').select('id,rating,body').eq('app_id', app.id).eq('user_id', uid).maybeSingle();
      setMine(m.data || null); setRating(m.data ? m.data.rating : 0); setBody(m.data ? m.data.body || '' : '');
    } else setMine(null);
  }, [app, uid]);
  useEffect(() => { loadReviews(); }, [loadReviews]);

  const stats = useMemo(() => {
    const base = ratingOf(app);
    if (reviews && reviews.length) {
      const dist = [0, 0, 0, 0, 0]; let sum = 0;
      reviews.forEach((r) => { const n = Math.min(5, Math.max(1, Math.round(+r.rating || 0))); dist[n - 1]++; sum += +r.rating || 0; });
      return { avg: sum / reviews.length, count: reviews.length, dist };
    }
    return { avg: base.avg, count: base.count, dist: [0, 0, 0, 0, 0] };
  }, [app, reviews]);

  if (failed) return <div className="zq-scope"><ErrorState title="Could not load this app" text="Check your connection and try again." onRetry={() => { setApp(undefined); load(); }} /></div>;
  if (app === undefined) return <div className="zq-scope zq-detail" aria-busy="true"><Skel h={190} r={28} /><Skel h={260} r={20} /></div>;
  if (!app) return <div className="zq-scope"><EmptyState title="App not found" text="It may have been removed or renamed."><Link className="zq-btn primary" to="/">Back to the store</Link></EmptyState></div>;

  const url = appUrl(app); const tl = tagline(app); const about = longText(app);
  const shots = Array.isArray(app.screenshots) ? app.screenshots.filter((s) => typeof s === 'string') : [];
  const share = async () => {
    const data = { title: app.name, text: tl, url: location.href };
    if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (await copyText(location.href)) { setCopied(true); setTimeout(() => setCopied(false), 1800); toast('Link copied'); } else toast('Could not copy the link', 'err');
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!rating) { toast('Choose a star rating first', 'err'); return; }
    setBusy(true);
    const { error } = await supabase.from('reviews').upsert({ user_id: uid, app_id: app.id, rating, body: body.trim() }, { onConflict: 'user_id,app_id' });
    setBusy(false);
    if (error) { toast(error.message || 'Could not save your review', 'err'); return; }
    setDone(true); setTimeout(() => setDone(false), 1800); toast(mine ? 'Review updated' : 'Review posted');
    loadReviews(); load();
  };
  const remove = async () => {
    const { error } = await supabase.from('reviews').delete().eq('id', mine.id);
    if (error) { toast(error.message || 'Could not delete', 'err'); return; }
    toast('Review deleted'); setRating(0); setBody(''); loadReviews(); load();
  };
  const updated = app.updated_at || app.created_at;

  return (
    <div className="zq-scope zq-detail">
      <Link to="/" className="zq-backlink"><ArrowLeft size={16} aria-hidden="true" />All apps</Link>
      <section className="zq-dhero">
        <div className="zq-dtop">
          <AppIcon app={app} size={96} />
          <div><h1>{app.name}</h1>{tl && <p>{tl}</p>}
            <div className="zq-meta-row">{typeof app.category === 'string' && app.category && <span className="zq-badge">{app.category}</span>}{app.version && <span className="zq-badge">v{String(app.version).replace(/^v/i, '')}</span>}</div></div>
        </div>
        <div className="zq-actions">
          {url && <a className="zq-btn primary" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} aria-hidden="true" />Open app</a>}
          <Btn icon={copied ? Check : Share2} onClick={share}>{copied ? 'Link copied' : 'Share'}</Btn>
        </div>
      </section>
      <div className="zq-dgrid">
        <div className="zq-detail" style={{ minWidth: 0 }}>
          {about && <section className="zq-panel"><h2>About</h2><p className="zq-about">{about}</p></section>}
          {shots.length > 0 && <section className="zq-panel"><h2>Screenshots</h2><div className="zq-shots">{shots.map((s) => <img key={s} src={s} alt={'Screenshot of ' + app.name} loading="lazy" decoding="async" />)}</div></section>}
          <Reveal as="section" className="zq-panel" id="reviews">
            <h2>Ratings and reviews</h2>
            <div className="zq-lr" />
            {stats.count > 0 && <div className="zq-dist" aria-label="Rating breakdown">{[5, 4, 3, 2, 1].map((n) => <div key={n}><em>{n}</em><span className="track"><i style={{ transform: 'scaleX(' + (stats.count ? stats.dist[n - 1] / stats.count : 0) + ')' }} /></span><em>{stats.dist[n - 1]}</em></div>)}</div>}
            {uid ? (
              <form className="zq-form" onSubmit={submit}>
                <b>{mine ? 'Your review' : 'Write a review'}</b>
                <StarInput value={rating} onChange={setRating} />
                <div className="zq-field"><label htmlFor="rv-body">Your thoughts (optional)</label><textarea id="rv-body" className="zq-textarea" value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} placeholder="What do you like? What could be better?" /></div>
                <div className="zq-actions"><Btn type="submit" variant="primary" loading={busy} done={done}>{mine ? 'Update review' : 'Post review'}</Btn>
                  {mine && <Btn icon={Trash2} variant="danger" onClick={() => setAskDel(true)}>Delete</Btn>}</div>
              </form>
            ) : <div className="zq-empty" style={{ padding: 'var(--sp-5)' }}><p>Sign in to rate and review this app.</p><Link className="zq-btn primary" to="/login">Sign in</Link></div>}
            {reviews === null ? <><Skel h={56} r={14} /><Skel h={56} r={14} /></> : reviews.length === 0 ? <p style={{ color: 'var(--muted)' }}>No reviews yet. Be the first.</p> : <div>{reviews.map((r) => <Review key={r.id} r={r} />)}</div>}
          </Reveal>
        </div>
        <aside className="zq-dside">
          <div className="zq-panel">
            <div className="zq-summary"><Ring value={stats.avg} size={76} label={stats.count ? stats.avg.toFixed(1) : '-'} />
              <div><Stars value={stats.avg} size={16} /><b>{stats.count ? stats.count + (stats.count === 1 ? ' rating' : ' ratings') : 'No ratings yet'}</b></div></div>
            <dl className="zq-info" style={{ margin: 0 }}>
              {app.version && <div><dt>Version</dt><dd>v{String(app.version).replace(/^v/i, '')}</dd></div>}
              {typeof app.category === 'string' && app.category && <div><dt>Category</dt><dd>{app.category}</dd></div>}
              {updated && <div><dt>Updated</dt><dd>{fmtDate(updated)}</dd></div>}
              <div><dt>Platform</dt><dd>Web app</dd></div>
            </dl>
            {url && <a className="zq-btn primary" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} aria-hidden="true" />Open app</a>}
          </div>
        </aside>
      </div>
      <Confirm open={askDel} onClose={() => setAskDel(false)} title="Delete your review" text="This removes your rating and comment for this app." onConfirm={remove} />
    </div>
  );
}
