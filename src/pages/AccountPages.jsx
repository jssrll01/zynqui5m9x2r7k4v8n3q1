import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { AppIcon, Stars, Confirm, EmptyState, ErrorState, Skel, toast, fmtDate } from '../kit';
import { TicketList } from './Support';

export function MyReviews() {
  const { user } = useAuth();
  const uid = user && user.id;
  const [rows, setRows] = useState(null);
  const [apps, setApps] = useState({});
  const [err, setErr] = useState(false);
  const [del, setDel] = useState(null);
  const load = useCallback(async () => {
    setErr(false);
    const [r, a] = await Promise.all([
      supabase.from('reviews').select('id,app_id,rating,body,created_at').eq('user_id', uid).order('created_at', { ascending: false }).limit(100),
      supabase.from('apps_view').select('id,slug,name,logo_url')
    ]);
    if (r.error) { setErr(true); return; }
    setApps(Object.fromEntries((a.data || []).map((x) => [x.id, x]))); setRows(r.data || []);
  }, [uid]);
  useEffect(() => { if (uid) load(); }, [load, uid]);
  const remove = async (row) => {
    const { error } = await supabase.from('reviews').delete().eq('id', row.id);
    if (error) { toast(error.message || 'Could not delete', 'err'); return; }
    toast('Review deleted'); load();
  };
  return (
    <div className="zq-scope zq-detail">
      <Link to="/account" className="zq-backlink"><ArrowLeft size={16} aria-hidden="true" />Account</Link>
      <div className="zq-page-head"><h1><span className="zq-ul on">My reviews</span></h1><p>Everything you have rated and written.</p></div>
      {err ? <ErrorState title="Could not load your reviews" onRetry={load} />
        : !rows ? <div className="zq-list" aria-busy="true"><Skel h={88} r={20} /><Skel h={88} r={20} /></div>
          : rows.length === 0 ? <EmptyState title="No reviews yet" text="Open an app and share what you think."><Link className="zq-btn primary" to="/">Browse apps</Link></EmptyState>
            : <div className="zq-list">{rows.map((r, i) => {
              const a = apps[r.app_id];
              return (
                <div key={r.id} className="zq-rev-row zq-stagger" style={{ '--i': Math.min(i, 8) }}>
                  {a ? <Link to={'/app/' + a.slug}><AppIcon app={a} size={48} /></Link> : <span />}
                  <div>{a ? <Link to={'/app/' + a.slug} className="zq-ul"><b>{a.name}</b></Link> : <b>App</b>} <Stars value={+r.rating || 0} size={14} /><small style={{ color: 'var(--muted)', marginLeft: 8 }}>{fmtDate(r.created_at)}</small>{r.body && <p>{r.body}</p>}</div>
                  <button type="button" className="zq-icon-btn" aria-label="Delete review" onClick={() => setDel(r)}><Trash2 size={18} /></button>
                </div>);
            })}</div>}
      <Confirm open={!!del} onClose={() => setDel(null)} title="Delete review" text="This removes your rating and comment." onConfirm={() => del && remove(del)} />
    </div>
  );
}

export function MyTickets() {
  const { user } = useAuth();
  const uid = user && user.id;
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(false);
  const load = useCallback(() => {
    setErr(false);
    supabase.from('tickets').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100).then(({ data, error }) => { if (error) { setErr(true); return; } setRows(data || []); });
  }, [uid]);
  useEffect(() => { if (uid) load(); }, [load, uid]);
  return (
    <div className="zq-scope zq-detail">
      <Link to="/account" className="zq-backlink"><ArrowLeft size={16} aria-hidden="true" />Account</Link>
      <div className="zq-page-head"><h1><span className="zq-ul on">My tickets</span></h1><p>Your support requests and replies.</p></div>
      {err ? <ErrorState title="Could not load your tickets" onRetry={load} /> : <TicketList tickets={rows} />}
      <Link className="zq-btn primary" to="/support" style={{ width: 'fit-content' }}>New ticket</Link>
    </div>
  );
}
