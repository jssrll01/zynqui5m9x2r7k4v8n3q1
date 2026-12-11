import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LifeBuoy } from 'lucide-react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { useApps } from './Store';
import { Empty, useToast } from '../ui';
import Dropdown from '../Dropdown';
import { whenFull } from '../lib';

export default function Support() {
  const { user } = useAuth();
  const show = useToast();
  const loc = useLocation();
  const { apps } = useApps();
  const [f, setF] = useState({ app_id: (loc.state && loc.state.app) || '', subject: '', message: '' });
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const uid = user ? user.id : null;
  const load = useCallback(async () => {
    if (!uid) return;
    const { data } = await supabase.from('tickets').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50);
    setRows(data || []);
  }, [uid]);
  useEffect(() => { load(); }, [load]);
  if (!user) return <Empty icon={LifeBuoy} title="Sign in to report a problem" text="We use your account so we can reply to you."><Link className="btn primary" to="/login" state={{ from: '/support' }}>Sign in</Link></Empty>;
  const submit = async (e) => {
    e.preventDefault();
    const subject = f.subject.trim(); const message = f.message.trim();
    if (subject.length < 3) return show('Add a short subject.', 'error');
    if (message.length < 10) return show('Describe the problem in at least 10 characters.', 'error');
    setBusy(true);
    const { error } = await supabase.from('tickets').insert({ user_id: uid, app_id: f.app_id || null, subject, message });
    setBusy(false);
    if (error) return show(error.message, 'error');
    show('Ticket sent. We will get back to you.', 'ok');
    setF({ app_id: '', subject: '', message: '' }); load();
  };
  return (
    <>
      <h1 className="h1">Report a problem</h1>
      <form className="card form" onSubmit={submit}>
        <label>Which app?<Dropdown label="Which app" value={f.app_id} onChange={(v) => setF({ ...f, app_id: v })} options={[{ value: '', label: 'General or not sure' }].concat((apps || []).map((a) => ({ value: a.id, label: a.name })))} /></label>
        <label>Subject<input value={f.subject} maxLength={120} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder="What went wrong?" /></label>
        <label>Details<textarea rows={5} value={f.message} maxLength={2000} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Tell us what happened and what you expected." /></label>
        <div className="actions"><button className="btn primary" disabled={busy}>{busy ? 'Sending...' : 'Submit ticket'}</button></div>
      </form>
      <h2 className="sec">Your tickets</h2>
      {rows === null ? null : rows.length === 0 ? <p className="muted pad">No tickets yet.</p> : (
        <div className="stack">{rows.map((t) => (
          <div key={t.id} className="card note"><div className="meta"><span className={'badge st-' + t.status}>{t.status.replace('_', ' ')}</span><small>{whenFull(t.created_at)}</small></div>
            <b>{t.subject}</b><p>{t.message}</p>{t.admin_reply && <div className="reply"><small>Reply from ZYNQUI</small><p>{t.admin_reply}</p></div>}</div>))}</div>
      )}
    </>
  );
}
