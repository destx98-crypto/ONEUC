'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '../../components/Shell';
import Ic from '../../components/Icons';
import { api, openLink } from '../../lib/client';

const WHY = { referral: "Do'st taklifi", order: 'UC buyurtma', case: 'Keys ochildi', admin: 'Admin' };
const PST = { none: '', pending: 'Kutilmoqda', delivered: 'Yetkazildi', rejected: 'Rad etildi' };
const PN = { uc60: '60 UC', rp: 'Royale Pass', bomb: 'Bomba' };

export default function Rewards() {
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState('');
  const [phase, setPhase] = useState('idle');
  const [res, setRes] = useState(null);
  const [pid, setPid] = useState({});

  const load = useCallback(async () => {
    try { setD(await api('/api/rewards')); } catch (e) { setMsg(e.message); }
  }, []);

  useEffect(() => { window.Telegram?.WebApp?.ready(); load(); }, [load]);

  const open = async () => {
    if (phase === 'shake') return;
    setMsg(''); setOk(''); setRes(null); setPhase('shake');
    try {
      const [r] = await Promise.all([
        api('/api/rewards', 'POST'),
        new Promise((x) => setTimeout(x, 1400)),
      ]);
      setRes(r);
      setPhase('reveal');
      load();
    } catch (e) {
      setMsg(e.message);
      setPhase('idle');
    }
  };

  const claim = async (id) => {
    try {
      await api('/api/rewards/claim', 'POST', { id, pubg_id: pid[id] || '' });
      setOk("PUBG ID yuborildi. Admin sovrinni yetkazadi.");
      setMsg('');
      load();
    } catch (e) { setMsg(e.message); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(d.invite_link); setOk('Havola nusxalandi'); setMsg(''); }
    catch { setMsg(d.invite_link); }
  };
  const share = () =>
    openLink(
      'https://t.me/share/url?url=' + encodeURIComponent(d.invite_link) +
      '&text=' + encodeURIComponent("ONEUC: PUBG UC, bozor va sovg'alar")
    );

  if (!d) return <Shell title="Bonus" active="rewards">{msg ? <div className="card err">{msg}</div> : <div className="m">Yuklanmoqda...</div>}</Shell>;

  return (
    <Shell title="Bonus" active="rewards">
      {msg && <div className="card err">{msg}</div>}
      {ok && <div className="card okc">{ok}</div>}

      <div className="card hero">
        <div>
          <div className="m">ONEUC token</div>
          <div className="bal">{d.balance}</div>
          <div className="m">Faqat keys ochish uchun</div>
        </div>
        <div className="coin"><Ic n="token" size={40} /></div>
      </div>

      <h2>Do'stlarni taklif qiling</h2>
      <div className="card">
        <div>Har bir do'st uchun <b className="gold">{d.ref_tokens} token</b>. Taklif qilganlar: <b>{d.referrals}</b></div>
        <div className="m" style={{ margin: '6px 0' }}>Token faqat yangi foydalanuvchi havola orqali birinchi marta kirganda beriladi.</div>
        {d.invite_link ? (
          <>
            <div className="info" style={{ wordBreak: 'break-all' }}>{d.invite_link}</div>
            <div className="row2">
              <button className="btn2 gold" onClick={share}><Ic n="share" size={16} /> Ulashish</button>
              <button className="btn2" onClick={copy}><Ic n="copy" size={16} /> Nusxalash</button>
            </div>
          </>
        ) : (
          <div className="m">Havola hali sozlanmagan (BOT_USERNAME kerak).</div>
        )}
      </div>

      <h2>Keys</h2>
      <div className="card case">
        <div className={'casebox ' + (phase === 'shake' ? 'shake' : 'idle')}><Ic n="gift" size={64} /></div>
        {phase === 'reveal' && res && (
          res.prize === 'bomb' ? (
            <div className="pop res-bomb">
              <Ic n="bomb" size={56} />
              <div><b>Bomba!</b></div>
              <div className="m">Bu safar sovg'a yo'q. Yana urinib ko'ring.</div>
            </div>
          ) : (
            <div className="pop res-win">
              <Ic n={res.prize === 'rp' ? 'gift' : 'token'} size={56} />
              <div><b>{PN[res.prize]} yutdingiz!</b></div>
              <div className="m">Pastdagi "Sovrinlarim" bo'limida PUBG ID kiriting.</div>
            </div>
          )
        )}
        <button className="btn" disabled={phase === 'shake' || d.balance < d.case_cost} onClick={open}>
          Keys ochish ({d.case_cost} token)
        </button>
        {d.balance < d.case_cost && <div className="m">Token yetarli emas. Do'stlarni taklif qiling yoki UC sotib oling.</div>}
        <div className="m">Imkoniyat: 60 UC: {d.odds.uc60}% · Royale Pass: {d.odds.rp}% · Bomba (sovg'asiz): {(100 - d.odds.uc60 - d.odds.rp).toFixed(1)}%</div>
      </div>

      <h2>Sovrinlarim</h2>
      {d.openings.filter((o) => o.prize !== 'bomb').length === 0 && <div className="m">Hozircha sovrin yo'q.</div>}
      {d.openings.filter((o) => o.prize !== 'bomb').map((o) => (
        <div className="card" key={o.id}>
          <div className="row">
            <b>{PN[o.prize]}</b>
            <span className={o.status === 'delivered' ? 'st-delivered' : o.status === 'rejected' ? 'st-rejected' : 'st-pending'}>{PST[o.status]}</span>
          </div>
          {o.status === 'pending' && !o.pubg_id && (
            <>
              <input style={{ marginTop: 10 }} inputMode="numeric" placeholder="PUBG ID raqamingiz"
                value={pid[o.id] || ''} onChange={(e) => setPid({ ...pid, [o.id]: e.target.value })} />
              <button className="btn2 gold" style={{ marginTop: 0 }} onClick={() => claim(o.id)}>PUBG ID yuborish</button>
            </>
          )}
          {o.pubg_id && <div className="m">PUBG ID: {o.pubg_id}</div>}
        </div>
      ))}

      <h2>Token tarixi</h2>
      {d.history.length === 0 && <div className="m">Hozircha yo'q.</div>}
      {d.history.map((h) => (
        <div className="row" key={h.id} style={{ padding: '6px 0', borderBottom: '1px solid #1F3A57' }}>
          <span className="m">{WHY[h.reason] || h.reason} · {new Date(h.created_at).toLocaleDateString('ru-RU')}</span>
          <b className={h.amount > 0 ? 'st-active' : 'st-cancelled'}>{h.amount > 0 ? '+' : ''}{h.amount}</b>
        </div>
      ))}
    </Shell>
  );
}
