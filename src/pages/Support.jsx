import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../auth';
import { Btn, Reveal, EmptyState, Skel, toast, fmtDate } from '../kit';

const badge = (s) => { const v = String(s || 'open').toLowerCase(); return /(resolved|closed|done)/.test(v) ? 'ok' : /(pending|progress)/.test(v) ? 'warn' : ''; };
export function TicketList({ tickets }) {
  if (tickets === null) return <div className="zq-list"><Skel h={84} r={14} /><Skel h={84} r={14} /></div>;
  if (!tickets.length) return <EmptyState title="No tickets yet" text="Your support requests will appear here." />;
  return (
    <div className="zq-list">{tickets.map((t, i) => (
      <div key={t.id} className="zq-ticket zq-stagger" style={{ '--i': Math.min(i, 8) }}>
        <div className="zq-ticket-head"><b>{t.subject}</b><span className={'zq-badge ' + badge(t.status)}>{t.status || 'open'}</span></div>
        <small style={{ color: 'var(--muted)' }}>{fmtDate(t.created_at)}</small>
        <p>{t.message}</p>
        {(t.admin_reply || t.reply || t.response) && <div className="zq-reply">{t.admin_reply || t.reply || t.response}</div>}
      </div>))}</div>
  );
}

export default function Support() {
  const { user } = useAuth();
  const uid = user && user.id;
  const [apps, setApps] = useState([]);
  const [tickets, setTickets] = useState(null);
  const [f, setF] = useState({ app_id: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { supabase.from('apps_view').select('id,name').order('name').then(({ data }) => setApps(data || [])); }, []);
  const loadT = useCallback(async () => {
    if (!uid) { setTickets([]); return; }
    const { data } = await supabase.from('tickets').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50);
    setTickets(data || []);
  }, [uid]);
  useEffect(() => { loadT(); }, [loadT]);
  const submit = async (e) => {
    e.preventDefault();
    const subject = f.subject.trim(), message = f.message.trim();
    if (!subject || !message) { toast('Add a subject and a message', 'err'); return; }
    const picked = f.app_id ? apps.find((a) => String(a.id) === f.app_id) : null;
    setBusy(true);
    const { error } = await supabase.from('tickets').insert({ user_id: uid, app_id: picked ? picked.id : null, subject, message });
    setBusy(false);
    if (error) { toast(error.message || 'Could not send your ticket', 'err'); return; }
    setDone(true); setTimeout(() => setDone(false), 1800); setF({ app_id: '', subject: '', message: '' }); toast('Ticket sent'); loadT();
  };
  return (
    <div className="zq-scope zq-detail">
      <div className="zq-page-head"><h1><span className="zq-ul on">Support</span></h1><p>Questions, problems or ideas? Send us a ticket and we will get back to you.</p></div>
      <div className="zq-split">
        <div className="zq-detail" style={{ minWidth: 0 }}>
          <section className="zq-panel">
            <h2>New ticket</h2>
            {uid ? (
              <form className="zq-form" onSubmit={submit}>
                <div className="zq-field"><label htmlFor="sp-app">Related app (optional)</label>
                  <select id="sp-app" className="zq-select" value={f.app_id} onChange={(e) => setF({ ...f, app_id: e.target.value })}><option value="">General question</option>{apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                <div className="zq-field"><label htmlFor="sp-sub">Subject</label><input id="sp-sub" className="zq-input" value={f.subject} maxLength={120} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder="Short summary" /></div>
                <div className="zq-field"><label htmlFor="sp-msg">Message</label><textarea id="sp-msg" className="zq-textarea" value={f.message} maxLength={4000} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Tell us what happened" /></div>
                <div className="zq-actions"><Btn type="submit" variant="primary" loading={busy} done={done}>Send ticket</Btn></div>
              </form>
            ) : <div className="zq-empty" style={{ padding: 'var(--sp-5)' }}><p>Sign in to send a ticket and follow its replies.</p><div className="zq-actions" style={{ marginTop: 0 }}><Link className="zq-btn primary" to="/login">Sign in</Link><Link className="zq-btn" to="/register">Create account</Link></div></div>}
          </section>
          {uid && <section className="zq-panel"><h2>Your tickets</h2><TicketList tickets={tickets} /></section>}
        </div>
        <Reveal as="aside" className="zq-panel">
          <h2>How it works</h2>
          <div className="zq-steps">
            <div className="zq-step"><i>1</i><b>Send a ticket</b><span>Describe the question or problem.</span></div>
            <div className="zq-step"><i>2</i><b>We review it</b><span>The team reads every ticket.</span></div>
            <div className="zq-step"><i>3</i><b>Get a reply</b><span>Answers show up right here.</span></div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
