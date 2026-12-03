'use client';
import { useState } from 'react';

export default function Dialog({ dlg, close }) {
  const [val, setVal] = useState('');
  if (!dlg) return null;

  const no = () => { setVal(''); close(); };
  const go = () => {
    const v = val.trim();
    if (dlg.input && v.length < (dlg.min ?? 1)) return;
    setVal('');
    close();
    dlg.onYes(v);
  };

  return (
    <div className="modal" onClick={no}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <p style={{ margin: '0 0 12px', fontWeight: 700 }}>{dlg.text}</p>
        {dlg.input && (
          <textarea rows={3} placeholder={dlg.ph || ''} value={val} onChange={(e) => setVal(e.target.value)} />
        )}
        <div className="row2">
          <button className="btn2" onClick={no}>Yo'q</button>
          <button className={'btn2 ' + (dlg.danger ? 'red' : 'gold')} onClick={go}>{dlg.yes || 'Ha'}</button>
        </div>
      </div>
    </div>
  );
}
