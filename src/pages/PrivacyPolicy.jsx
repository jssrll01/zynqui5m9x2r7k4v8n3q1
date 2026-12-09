import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import text from './privacy.txt?raw';

const DIV = /^\s*([-=])\1{9,}\s*$/;
const HEAD = /^[A-Z0-9][A-Z0-9 ,'()&:\/.-]*$/;
const grad = 'linear-gradient(90deg, #4338ca, #06b6d4, #10b981)';

function BackBtn() {
  const nav = useNavigate();
  const loc = useLocation();
  return <button type="button" className="iback" aria-label="Back" onClick={() => (loc.key !== 'default' ? nav(-1) : nav('/account'))}><ArrowLeft size={20} /></button>;
}

export default function PrivacyPolicy() {
  const lines = text.replace(/\r/g, '').split('\n');
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '20px 16px 60px', lineHeight: 1.6, fontSize: 15, wordBreak: 'break-word' }}>
      <div style={{ marginBottom: 8 }}><BackBtn /></div>
      {lines.map((l, i) => {
        const m = DIV.exec(l);
        if (m) {
          return <div key={i} aria-hidden="true" style={{ height: m[1] === '=' ? 4 : 2, borderRadius: 4, background: grad, margin: m[1] === '=' ? '10px 0 14px' : '6px 0 12px' }} />;
        }
        if (l.trim() === '') return <div key={i} style={{ height: 8 }} />;
        const head = !/^\s/.test(l) && l.length > 3 && HEAD.test(l);
        return (
          <div key={i} style={{ whiteSpace: 'pre-wrap', fontWeight: head ? 800 : 400, fontSize: head ? 17 : 15, marginTop: head ? 14 : 0 }}>{l}</div>
        );
      })}
    </div>
  );
}
