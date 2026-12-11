import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { AppIcon, Stars, Skeleton } from '../ui';
import { when } from '../lib';

function Top({ title }) {
  const nav = useNavigate();
  return <div className="acct-top"><button type="button" className="btn" onClick={() => nav('/account')} aria-label="Back"><ArrowLeft size={20} /></button><h1 className="h1">{title}</h1></div>;
}
function Err({ text, retry }) {
  return <div className="card acct-err"><span>{text}</span><button className="btn" onClick={retry}>Retry</button></div>;
}

export function MyReviews() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [apps, setApps] = useState({});
  const [err, setErr] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setErr(''); setRows(null);
    Promise.all([
      supabase.from('reviews').select('id,app_id,rating,body,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('apps_view').select('id,slug,name,logo_url'),
    ]).then(([r, a]) => {
      if (!alive) return;
      const e = r.error || a.error;
      if (e) { setErr(e.message); return; }
      const m = {};
      (a.data || []).forEach((x) => { m[x.id] = x; });
      setApps(m); setRows(r.data || []);
    });
    return () => { alive = false; };
  }, [user.id, tick]);
  return (
    <div className="zq-account">
      <Top title="My reviews" />
      {err ? <Err text={err} retry={() => setTick(tick + 1)} /> : rows === null ? <Skeleton h={90} /> : rows.length === 0 ? <p className="muted pad">You have not reviewed any app yet.</p> : (
        <div className="stack">{rows.map((r) => { const ap = apps[r.app_id]; return ap ? (
          <Link key={r.id} to={'/app/' + ap.slug} className="card acct-rev"><AppIcon app={ap} size={44} />
            <div><b>{ap.name}</b><Stars value={r.rating} size={13} /><small className="muted"> {when(r.created_at)}</small><p>{r.body}</p></div></Link>
        ) : null; })}</div>
      )}
    </div>
  );
}

export function MyTickets() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setErr(''); setRows(null);
    supabase.from('tickets').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100).then(({ data, error }) => {
      if (!alive) return;
      if (error) { setErr(error.message); return; }
      setRows(data || []);
    });
    return () => { alive = false; };
  }, [user.id, tick]);
  return (
    <div className="zq-account">
      <Top title="My tickets" />
      {err ? <Err text={err} retry={() => setTick(tick + 1)} /> : rows === null ? <Skeleton h={90} /> : rows.length === 0 ? <p className="muted pad">No tickets yet.</p> : (
        <div className="stack">{rows.map((t) => (
          <div key={t.id} className="card acct-tix"><div><b>{t.subject}</b><small>{when(t.created_at)}</small>{t.admin_reply && <p className="muted">Reply: {t.admin_reply}</p>}</div><span className="badge">{t.status}</span></div>
        ))}</div>
      )}
    </div>
  );
}
