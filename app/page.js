'use client';
import { useEffect, useState, useCallback } from 'react';
import Ic from '../components/Icons';
import AmountInput from '../components/AmountInput';
import StatsView from '../components/StatsView';
import { api } from '../lib/client';
import {
  CATEGORIES,
  CAT_MAP,
  INCOME_KINDS,
  RESERVE_MODES,
  fmtSum,
  fmtShort,
  fmtInputAmount,
  fmtDateUz,
  fmtDateUzFull,
  addMonths,
  computeGoalProgress,
} from '../lib/budget';

const QUICK_AMOUNTS = [15000, 30000, 50000, 100000];
const GOAL_PRESET_AMOUNTS = [1000000, 3000000, 5000000, 10000000];
const GOAL_PRESET_MONTHS = [3, 6, 9, 12, 24];

function goalBadge(status) {
  if (status === 'completed') return { text: 'Bajarildi', cls: 'green' };
  if (status === 'ahead') return { text: 'Oldinda', cls: 'green' };
  if (status === 'behind') return { text: 'Orqada', cls: 'amber' };
  if (status === 'overdue') return { text: "Muddat o'tdi", cls: 'red' };
  return { text: 'Jadvalda', cls: 'green' };
}

function cleanNum(v) {
  const digits = String(v ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

function txMeta(t) {
  if (t.tx_type === 'income') {
    const k = INCOME_KINDS[t.category] || INCOME_KINDS.oylik;
    return { emoji: k.emoji, title: t.note || k.label, sub: k.label, amt: `+${fmtShort(t.amount)}`, cls: 'plus', pill: 'green' };
  }
  if (t.tx_type === 'expense') {
    const c = CAT_MAP[t.category] || CAT_MAP.other;
    return { emoji: c.emoji, title: t.note || c.label, sub: c.label, amt: `-${fmtShort(t.amount)}`, cls: 'minus', pill: '' };
  }
  if (t.tx_type === 'credit_payment') {
    return { emoji: '💳', title: t.note || "Kredit to'lovi", sub: "To'lov", amt: `-${fmtShort(t.amount)}`, cls: 'credit', pill: 'amber' };
  }
  if (t.tx_type === 'saving_add') {
    const gTitle = t.meta?.goal_title;
    return {
      emoji: gTitle ? '🎯' : '🏦',
      title: t.note || (gTitle ? `${gTitle} uchun` : "Jamg'armaga"),
      sub: gTitle ? `Maqsad: ${gTitle}` : 'Tejash',
      amt: `-${fmtShort(t.amount)}`,
      cls: 'plus',
      pill: 'green',
    };
  }
  if (t.tx_type === 'saving_withdraw') {
    const gTitle = t.meta?.goal_title;
    return {
      emoji: '↩️',
      title: t.note || (gTitle ? `${gTitle} dan` : "Jamg'armadan"),
      sub: gTitle ? `Maqsad: ${gTitle}` : 'Tejash',
      amt: `+${fmtShort(t.amount)}`,
      cls: 'plus',
      pill: 'green',
    };
  }
  const n = Number(t.amount) || 0;
  return { emoji: '⚖️', title: t.note || "Balans to'g'irlandi", sub: 'Tuzatish', amt: `${n >= 0 ? '+' : ''}${fmtShort(n)}`, cls: n >= 0 ? 'plus' : 'minus', pill: '' };
}

export default function Home() {
  const [boot, setBoot] = useState('loading');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('today');
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  // Form states
  const [incForm, setIncForm] = useState({ kind: 'oylik', amount: '', note: '', autoSave: true, goal_id: '', useGoalShare: false });
  const [expForm, setExpForm] = useState({ amount: '', category: 'food', note: '' });
  const [savForm, setSavForm] = useState({ direction: 'add', amount: '', note: '', goal_id: '' });
  const [goalForm, setGoalForm] = useState({ id: null, title: '', target_amount: '', mode: 'months', months: '6', deadline_date: '', saved: 0 });
  const [billForm, setBillForm] = useState({ id: null, title: 'Kredit', amount: '', due_day: '11', kind: 'credit', reserve_mode: 'cycle' });
  const [balInput, setBalInput] = useState('');
  const [onbForm, setOnbForm] = useState({ oylik_day: '10', avans_day: '25', credit_amount: '', credit_day: '11', reserve_mode: 'cycle', save_percent: '10', initial_balance: '' });
  const [setForm, setSetForm] = useState({ oylik_day: '10', avans_day: '25', save_percent: '10', savings_goal: '', savings_goal_name: '', reminders_enabled: true });

  const showToast = useCallback((text, isErr = false) => {
    setToast({ text, isErr });
    setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 2800);
  }, []);

  const applySnap = useCallback((snap) => {
    setData(snap);
    if (snap?.profile) {
      setSetForm({
        oylik_day: String(snap.profile.oylik_day),
        avans_day: String(snap.profile.avans_day),
        save_percent: String(snap.profile.save_percent),
        savings_goal: snap.profile.savings_goal ? fmtInputAmount(snap.profile.savings_goal) : '',
        savings_goal_name: snap.profile.savings_goal_name || '',
        reminders_enabled: Boolean(snap.profile.reminders_enabled),
      });
    }
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg || !tg.initData) { setBoot('nottg'); return; }
    tg.ready();
    tg.expand();
    api('/api/auth', 'POST', { initData: tg.initData })
      .then((snap) => {
        applySnap(snap);
        setBoot('ok');
      })
      .catch(() => setBoot('error'));
  }, [applySnap]);

  const mutate = async (path, method, body, successMsg) => {
    setBusy(true);
    try {
      const snap = await api(path, method, body);
      applySnap(snap);
      if (successMsg) showToast(successMsg);
      return true;
    } catch (e) {
      showToast(e.message || 'Xatolik', true);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (boot === 'loading') {
    return (
      <div className="app center-screen">
        <div className="brand-dot" style={{ width: 44, height: 44, fontSize: 20, borderRadius: 14 }}>R</div>
        <div className="sub">Yuklanmoqda...</div>
      </div>
    );
  }
  if (boot === 'nottg') {
    return (
      <div className="app center-screen">
        <div className="brand-dot" style={{ width: 48, height: 48, fontSize: 22, borderRadius: 16 }}>R</div>
        <h1 style={{ margin: '6px 0 0', fontSize: 22 }}>REJA</h1>
        <div className="sub">Iltimos, ilovani Telegram bot orqali oching.</div>
      </div>
    );
  }
  if (boot === 'error' || !data) {
    return (
      <div className="app center-screen">
        <h1 style={{ margin: 0, fontSize: 20 }}>Ulanish xatosi</h1>
        <div className="sub">Mini App'ni yopib, botdan qayta oching.</div>
      </div>
    );
  }

  const { profile, budget: b, allBills, recentTx, todayTx, goalsReady } = data;
  const goals = b.goals || [];
  const activeGoals = goals.filter((g) => !g.isCompleted);
  const pctSpent = b.dailyLimit > 0 ? Math.min(100, Math.round((b.todayExpense / b.dailyLimit) * 100)) : (b.todayExpense > 0 ? 100 : 0);
  const isOver = b.todayLeft < 0;
  const nextLabel = b.cycle.nextKind === 'oylik' ? 'Oylik' : 'Avans';
  const goalPct = profile.savings_goal > 0 ? Math.min(100, Math.round((b.savingsBalance / profile.savings_goal) * 100)) : 0;

  const openIncome = (kind) => {
    setIncForm({
      kind: kind || (b.cycle.nextKind === 'oylik' ? 'avans' : 'oylik'),
      amount: '',
      note: '',
      autoSave: profile.save_percent > 0 || activeGoals.length > 0,
      goal_id: activeGoals[0]?.id || '',
      useGoalShare: false,
    });
    setModal('income');
  };
  const openExpense = () => {
    setExpForm({ amount: '', category: 'food', note: '' });
    setModal('expense');
  };
  const openAddBill = (kind = 'credit') => {
    setBillForm({ id: null, title: kind === 'credit' ? 'Kredit' : '', amount: '', due_day: kind === 'credit' ? '11' : '5', kind, reserve_mode: 'cycle' });
    setModal('bill');
  };
  const openEditBill = (bill) => {
    setBillForm({ id: bill.id, title: bill.title, amount: fmtInputAmount(bill.amount), due_day: String(bill.due_day), kind: bill.kind, reserve_mode: bill.reserve_mode });
    setModal('bill');
  };
  const openSaving = (direction, goalId = '') => {
    setSavForm({ direction, amount: '', note: '', goal_id: goalId || '' });
    setModal('saving');
  };
  const openNewGoal = () => {
    setGoalForm({
      id: null,
      title: '',
      target_amount: '',
      mode: 'months',
      months: '6',
      deadline_date: addMonths(b.today, 6),
      saved: 0,
    });
    setModal('goal');
  };
  const openEditGoal = (g) => {
    setGoalForm({
      id: g.id,
      title: g.title,
      target_amount: fmtInputAmount(g.target_amount),
      mode: 'date',
      months: String(Math.max(1, Math.round(g.monthsLeft || 6))),
      deadline_date: g.deadline_date,
      saved: g.saved || 0,
    });
    setModal('goal');
  };

  // Kirim modali uchun jonli hisob
  const incAmt = cleanNum(incForm.amount);
  const selectedIncGoal = incForm.goal_id ? activeGoals.find((g) => g.id === incForm.goal_id) || null : null;
  const isPaydayKind = incForm.kind === 'oylik' || incForm.kind === 'avans';
  const goalShareAmt = selectedIncGoal && incForm.useGoalShare ? Math.min(incAmt, selectedIncGoal.requiredPerCycle) : 0;
  const previewSave = incForm.autoSave && isPaydayKind
    ? (selectedIncGoal && incForm.useGoalShare
        ? goalShareAmt
        : (profile.save_percent > 0 ? Math.round((incAmt * profile.save_percent) / 100) : 0))
    : 0;
  const previewSpendable = Math.max(0, b.currentSpendable + incAmt - previewSave);
  const previewDaily = Math.max(0, Math.floor((previewSpendable + b.todayExpense) / b.cycle.daysLeft));

  // Maqsad modali uchun jonli hisob
  const gfTarget = cleanNum(goalForm.target_amount);
  const gfMonths = Math.max(1, Math.min(120, Math.round(Number(goalForm.months) || 6)));
  const gfDeadline = goalForm.mode === 'date' && goalForm.deadline_date
    ? goalForm.deadline_date
    : addMonths(b.today, gfMonths);
  const goalPreview = gfTarget > 0
    ? computeGoalProgress(
        { target_amount: gfTarget, start_date: b.today, deadline_date: gfDeadline },
        goalForm.id ? goalForm.saved : 0,
        b.today,
        profile
      )
    : null;

  const submitOnboarding = async (skip = false) => {
    const payload = skip
      ? { onboarded: true }
      : {
          oylik_day: Number(onbForm.oylik_day) || 10,
          avans_day: Number(onbForm.avans_day) || 25,
          save_percent: Math.min(70, Math.max(0, Number(onbForm.save_percent) || 0)),
          onboarded: true,
          credit: {
            title: 'Kredit',
            amount: cleanNum(onbForm.credit_amount),
            due_day: Number(onbForm.credit_day) || 11,
            reserve_mode: onbForm.reserve_mode,
          },
          initial_balance: onbForm.initial_balance !== '' ? cleanNum(onbForm.initial_balance) : undefined,
        };
    await mutate('/api/settings', 'PATCH', payload, 'Reja tayyor!');
  };

  const filteredTx = recentTx.filter((t) => {
    if (filter === 'all') return true;
    if (filter === 'saving') return t.tx_type === 'saving_add' || t.tx_type === 'saving_withdraw';
    return t.tx_type === filter;
  });

  // Sanalar bo'yicha guruhlash
  const groupedTx = [];
  for (const t of filteredTx) {
    const last = groupedTx[groupedTx.length - 1];
    if (last && last.date === t.tx_date) last.items.push(t);
    else groupedTx.push({ date: t.tx_date, items: [t] });
  }

  return (
    <div className="app">
      {toast && <div className={`toast ${toast.isErr ? 'err' : ''}`}>{toast.text}</div>}

      <header className="header">
        <h1 className="brand">
          <span className="brand-dot">R</span>
          REJA
        </h1>
        <span className="sub">{fmtDateUz(b.today)}</span>
      </header>

      {!profile.onboarded ? (
        <div className="card">
          <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800 }}>Xush kelibsiz, {profile.first_name || "do'st"}!</h2>
          <p className="sub" style={{ margin: '0 0 16px' }}>
            30 soniyada oylik va kreditingizni sozlang — kunlik limitni darhol hisoblab beramiz.
          </p>

          <div className="grid2">
            <div className="field">
              <label>Oylik kuni</label>
              <input className="input num" inputMode="numeric" value={onbForm.oylik_day} onChange={(e) => setOnbForm({ ...onbForm, oylik_day: e.target.value })} />
            </div>
            <div className="field">
              <label>Avans kuni</label>
              <input className="input num" inputMode="numeric" value={onbForm.avans_day} onChange={(e) => setOnbForm({ ...onbForm, avans_day: e.target.value })} />
            </div>
          </div>

          <div className="grid2">
            <div className="field">
              <label>Kredit summasi (so'm)</label>
              <AmountInput placeholder="3 500 000" value={onbForm.credit_amount} onChange={(v) => setOnbForm({ ...onbForm, credit_amount: v })} />
            </div>
            <div className="field">
              <label>Kredit kuni</label>
              <input className="input num" inputMode="numeric" value={onbForm.credit_day} onChange={(e) => setOnbForm({ ...onbForm, credit_day: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label>Kredit pulini ajratish tartibi</label>
            <div className="seg two">
              <button type="button" className={onbForm.reserve_mode === 'cycle' ? 'on' : ''} onClick={() => setOnbForm({ ...onbForm, reserve_mode: 'cycle' })}>Oylikdan to'liq</button>
              <button type="button" className={onbForm.reserve_mode === 'split' ? 'on' : ''} onClick={() => setOnbForm({ ...onbForm, reserve_mode: 'split' })}>50/50 bo'lib</button>
            </div>
          </div>

          <div className="grid2">
            <div className="field">
              <label>Hozir qo'ldagi pul</label>
              <AmountInput placeholder="Ixtiyoriy" value={onbForm.initial_balance} onChange={(v) => setOnbForm({ ...onbForm, initial_balance: v })} />
            </div>
            <div className="field">
              <label>Avto-jamg'arma (%)</label>
              <input className="input num" inputMode="numeric" value={onbForm.save_percent} onChange={(e) => setOnbForm({ ...onbForm, save_percent: e.target.value })} />
            </div>
          </div>

          <button className="btn" disabled={busy} onClick={() => submitOnboarding(false)}>Rejani boshlash</button>
          <button className="btn soft" style={{ marginTop: 8 }} disabled={busy} onClick={() => submitOnboarding(true)}>Keyinroq sozlayman</button>
        </div>
      ) : (
        <>
          {tab === 'today' && (
            <>
              <div className={`card hero ${isOver ? 'over' : ''}`}>
                <div className="hero-label">
                  <span>{isOver ? 'Limitdan oshdi' : 'Bugun yana sarflashingiz mumkin'}</span>
                  <span>{b.cycle.daysLeft} kun qoldi</span>
                </div>
                <div className="hero-amount num">
                  {fmtSum(Math.abs(b.todayLeft))}
                </div>
                <div className="hero-sub num">
                  Kunlik limit: <b>{fmtSum(b.dailyLimit)}</b> · Sarflandi: <b>{fmtSum(b.todayExpense)}</b>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pctSpent}%` }} />
                </div>
                <div className="hero-foot num">
                  <span>Ertaga taxminan: {fmtSum(b.tomorrowLimit)}</span>
                  <span>{nextLabel}: {fmtDateUz(b.cycle.nextPayday)}</span>
                </div>
              </div>

              {b.shortfall > 0 && (
                <div className="alert danger">
                  <div className="alert-body">
                    <b>To'lov uchun mablag' yetmayapti</b>
                    <span className="num">{fmtSum(b.shortfall)} qo'shimcha kerak</span>
                  </div>
                </div>
              )}

              {b.urgentBills.slice(0, 2).map((bill) => (
                <div key={bill.id} className={`alert ${bill.overdue || bill.isDueToday ? 'danger' : ''}`}>
                  <div className="alert-body">
                    <b>{bill.title}: {fmtSum(bill.amount)}</b>
                    <span>
                      {bill.overdue
                        ? `${Math.abs(bill.daysUntil)} kun o'tgan (${fmtDateUz(bill.nextDue)})`
                        : bill.isDueToday
                          ? `Bugun to'lov kuni!`
                          : `${bill.daysUntil} kundan keyin (${fmtDateUz(bill.nextDue)})`}
                    </span>
                  </div>
                  <button
                    className={`btn sm ${bill.overdue || bill.isDueToday ? 'danger' : 'amber'}`}
                    disabled={busy}
                    onClick={() => mutate('/api/bills', 'PATCH', { id: bill.id, action: 'pay' }, `${bill.title} to'landi!`)}
                  >
                    To'ladim
                  </button>
                </div>
              ))}

              <div className="actions">
                <button className="btn btn-income" onClick={() => openIncome()}>
                  <Ic n="arrowDown" size={18} /> Pul tushdi
                </button>
                <button className="btn btn-expense" onClick={openExpense}>
                  <Ic n="minus" size={18} /> Xarajat
                </button>
              </div>

              <div className="metrics">
                <div className="metric">
                  <span>Qo'ldagi balans</span>
                  <b className="num">{fmtSum(b.walletBalance)}</b>
                </div>
                <div className="metric">
                  <span>Kredit/to'lov band</span>
                  <b className={`num ${b.reservedTotal > 0 ? 'warn' : ''}`}>{fmtSum(b.reservedTotal)}</b>
                </div>
                <div className="metric">
                  <span>Erkin sarflashga</span>
                  <b className="num good">{fmtSum(Math.max(0, b.currentSpendable))}</b>
                </div>
                <div className="metric">
                  <span>Jamg'arma{profile.savings_goal > 0 && goals.length === 0 ? ` (${goalPct}%)` : ''}</span>
                  <b className="num good">{fmtSum(b.savingsBalance)}</b>
                </div>
              </div>

              {activeGoals.length > 0 && (() => {
                const top = activeGoals[0];
                const badge = goalBadge(top.paceStatus);
                return (
                  <div className="card" style={{ padding: '14px 16px' }}>
                    <div className="row" style={{ marginBottom: 8 }}>
                      <div className="row-l">
                        <div className="ico-pill green"><Ic n="target" size={18} /></div>
                        <div style={{ minWidth: 0 }}>
                          <div className="tx-title">{top.title}</div>
                          <div className="tx-meta num">
                            {fmtShort(top.saved)} / {fmtSum(top.target_amount)} · {top.isOverdue ? "muddat o'tgan" : `${top.daysLeft} kun qoldi`}
                          </div>
                        </div>
                      </div>
                      <button className="btn sm" onClick={() => openSaving('add', top.id)}>+ Qo'shish</button>
                    </div>
                    <div className="bar-track light" style={{ marginBottom: 6 }}>
                      <div className={`bar-fill ${badge.cls === 'amber' ? 'amber' : badge.cls === 'red' ? 'red' : 'green'}`} style={{ width: `${Math.max(3, top.pct)}%` }} />
                    </div>
                    <div className="row" style={{ fontSize: 12 }}>
                      <span className="faint num">Oyiga: <b>{fmtSum(top.requiredMonthly)}</b> · Kuniga: <b>{fmtSum(top.requiredDaily)}</b></span>
                      <span className={`badge ${badge.cls}`}>{top.pct}%</span>
                    </div>
                  </div>
                );
              })()}

              {b.upcomingCredit && !b.urgentBills.some((u) => u.id === b.upcomingCredit.id) && (
                <div className="card" style={{ padding: '12px 16px' }}>
                  <div className="row">
                    <div className="row-l">
                      <div className="ico-pill amber"><Ic n="calendar" size={18} /></div>
                      <div>
                        <div className="tx-title">{b.upcomingCredit.title} ({fmtDateUz(b.upcomingCredit.nextDue)})</div>
                        <div className="tx-meta num">
                          {b.upcomingCredit.reserved > 0
                            ? `Band qilingan: ${fmtSum(b.upcomingCredit.reserved)}`
                            : `${RESERVE_MODES[b.upcomingCredit.reserve_mode]?.label || 'Oylikdan'} ajratiladi`}
                        </div>
                      </div>
                    </div>
                    <b className="num" style={{ fontSize: 14 }}>{fmtShort(b.upcomingCredit.amount)}</b>
                  </div>
                </div>
              )}

              <div className="sec-title">
                <h2>Bugungi amallar</h2>
                <span className="faint num">{todayTx.length} ta</span>
              </div>
              <div className="card">
                {todayTx.length === 0 ? (
                  <div className="sub" style={{ textAlign: 'center', padding: '10px 0' }}>
                    Bugun hali amal kiritilmagan.<br />
                    <span className="faint">Botga shunchaki <b>45 000 tushlik</b> deb yozishingiz ham mumkin.</span>
                  </div>
                ) : (
                  <div className="tx-list">
                    {todayTx.map((t) => {
                      const m = txMeta(t);
                      return (
                        <div className="tx-item" key={t.id}>
                          <div className="row-l">
                            <div className={`ico-pill ${m.pill}`}>{m.emoji}</div>
                            <div style={{ minWidth: 0 }}>
                              <div className="tx-title">{m.title}</div>
                              <div className="tx-meta">{m.sub}</div>
                            </div>
                          </div>
                          <div className="tx-right">
                            <span className={`tx-amt num ${m.cls}`}>{m.amt}</span>
                            <button className="icon-btn" aria-label="O'chirish" onClick={() => mutate('/api/transactions', 'DELETE', { id: t.id }, "O'chirildi")}>
                              <Ic n="trash" size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'bills' && (
            <>
              <div className="card">
                <div className="row" style={{ marginBottom: 10 }}>
                  <div className="row-l">
                    <div className="ico-pill green"><Ic n="piggy" size={20} /></div>
                    <div>
                      <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase' }}>Jami jamg'arma</div>
                      <div className="num" style={{ fontSize: 22, fontWeight: 800 }}>{fmtSum(b.savingsBalance)}</div>
                      {goals.length > 0 && b.unallocatedSavings > 0 && (
                        <div className="faint num">Umumiy (bo'sh): {fmtSum(b.unallocatedSavings)}</div>
                      )}
                    </div>
                  </div>
                  <span className="badge green">{profile.save_percent}% avto</span>
                </div>
                {profile.savings_goal > 0 && goals.length === 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div className="row" style={{ fontSize: 12, marginBottom: 5 }}>
                      <span className="sub">{profile.savings_goal_name || 'Maqsad'}</span>
                      <span className="num"><b>{goalPct}%</b> · {fmtSum(profile.savings_goal)}</span>
                    </div>
                    <div className="bar-track light">
                      <div className="bar-fill green" style={{ width: `${goalPct}%` }} />
                    </div>
                  </div>
                )}
                <div className="grid2">
                  <button className="btn sm" style={{ width: '100%', minHeight: 42 }} onClick={() => openSaving('add')}>+ Qo'shish</button>
                  <button className="btn soft sm" style={{ width: '100%', minHeight: 42 }} onClick={() => openSaving('withdraw')}>Olish</button>
                </div>
              </div>

              <div className="sec-title">
                <h2>Maqsadli jamg'arma</h2>
                <button className="btn sm" disabled={goalsReady === false} onClick={openNewGoal}>+ Maqsad</button>
              </div>

              {goalsReady === false && (
                <div className="goal-notice">
                  Maqsadlar ishlashi uchun Supabase SQL Editor'da <b>budget_goals</b> jadvalini yarating (<b>supabase/schema.sql</b>).
                </div>
              )}

              {goals.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: 20 }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>🎯</div>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Maqsadli pul yig'ish</div>
                  <div className="sub" style={{ marginBottom: 14 }}>
                    Masalan: <b>6 oyda 3 000 000 so'm</b> — ilova oyiga <b>500 000</b>, kuniga <b>~16 500 so'm</b>dan ajratishni hisoblab beradi.
                  </div>
                  <button className="btn" disabled={goalsReady === false} onClick={openNewGoal}>+ Maqsad qo'shish</button>
                </div>
              ) : (
                goals.map((g) => {
                  const badge = goalBadge(g.paceStatus);
                  return (
                    <div className="card" key={g.id}>
                      <div className="row" style={{ marginBottom: 8 }}>
                        <div className="row-l">
                          <div className={`ico-pill ${g.isCompleted ? 'green' : g.paceStatus === 'overdue' ? 'red' : g.paceStatus === 'behind' ? 'amber' : 'green'}`}>
                            <Ic n="target" size={18} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="tx-title" style={{ fontSize: 15 }}>{g.title}</div>
                            <div className="tx-meta num">
                              {g.isCompleted
                                ? 'Maqsad bajarildi!'
                                : g.isOverdue
                                  ? `Muddat o'tgan · ${fmtDateUzFull(g.deadline_date, b.today)}`
                                  : `${fmtDateUzFull(g.deadline_date, b.today)} gacha · ${g.daysLeft} kun`}
                            </div>
                          </div>
                        </div>
                        <span className={`badge ${badge.cls}`}>{badge.text}</span>
                      </div>

                      <div className="row" style={{ fontSize: 13, marginBottom: 6 }}>
                        <span className="num"><b>{fmtSum(g.saved)}</b> <span className="faint">/ {fmtShort(g.target_amount)}</span></span>
                        <span className="num" style={{ fontWeight: 800, color: 'var(--accent)' }}>{g.pct}%</span>
                      </div>
                      <div className="bar-track light">
                        <div className={`bar-fill ${badge.cls === 'amber' ? 'amber' : badge.cls === 'red' ? 'red' : 'green'}`} style={{ width: `${Math.max(g.saved > 0 ? 3 : 0, g.pct)}%` }} />
                      </div>

                      {!g.isCompleted && (
                        <div className="goal-stats num">
                          <div className="goal-stat">
                            <span>Oyiga</span>
                            <b>{fmtShort(g.requiredMonthly)}</b>
                          </div>
                          <div className="goal-stat">
                            <span>Davrga</span>
                            <b>{fmtShort(g.requiredPerCycle)}</b>
                          </div>
                          <div className="goal-stat">
                            <span>Kuniga</span>
                            <b>{fmtShort(g.requiredDaily)}</b>
                          </div>
                        </div>
                      )}

                      <div className="goal-actions" style={{ marginTop: g.isCompleted ? 12 : 0 }}>
                        {!g.isCompleted && (
                          <button className="btn sm" style={{ flex: 1 }} onClick={() => openSaving('add', g.id)}>
                            + Qo'shish
                          </button>
                        )}
                        {g.saved > 0 && (
                          <button className="btn soft sm" style={g.isCompleted ? { flex: 1 } : undefined} onClick={() => openSaving('withdraw', g.id)}>
                            Olish
                          </button>
                        )}
                        <button className="btn soft sm" aria-label="Tahrirlash" onClick={() => openEditGoal(g)}>
                          <Ic n="edit" size={15} />
                        </button>
                        <button className="btn danger sm" aria-label="O'chirish" onClick={() => mutate('/api/goals', 'DELETE', { id: g.id }, "Maqsad o'chirildi")}>
                          <Ic n="trash" size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}

              <div className="sec-title">
                <h2>Kredit va majburiy to'lovlar</h2>
                <button className="btn sm" onClick={() => openAddBill('bill')}>+ Qo'shish</button>
              </div>

              {allBills.filter((x) => x.is_active).length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: 24 }}>
                  <div className="sub" style={{ marginBottom: 12 }}>Hozircha kredit yoki majburiy to'lov kiritilmagan.</div>
                  <button className="btn" onClick={() => openAddBill('credit')}>+ Kredit qo'shish (11-kun)</button>
                </div>
              ) : (
                b.bills.map((bill) => (
                  <div className="card" key={bill.id}>
                    <div className="row" style={{ marginBottom: 8 }}>
                      <div className="row-l">
                        <div className={`ico-pill ${bill.kind === 'credit' ? 'amber' : ''}`}>
                          {bill.kind === 'credit' ? '💳' : '🧾'}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="tx-title" style={{ fontSize: 15 }}>{bill.title}</div>
                          <div className="tx-meta">Har oy {bill.due_day}-kun · {RESERVE_MODES[bill.reserve_mode]?.label || 'Oylikdan'}</div>
                        </div>
                      </div>
                      <span className={`badge ${bill.overdue || bill.isDueToday ? 'red' : bill.daysUntil <= 5 ? 'amber' : 'green'}`}>
                        {bill.overdue ? `${Math.abs(bill.daysUntil)} kun o'tgan` : bill.isDueToday ? 'BUGUN' : `${bill.daysUntil} kun`}
                      </span>
                    </div>
                    <div className="row" style={{ marginBottom: 10 }}>
                      <b className="num" style={{ fontSize: 18 }}>{fmtSum(bill.amount)}</b>
                      <span className="faint num">
                        {bill.reserved > 0 ? `Band: ${fmtSum(bill.reserved)}` : `Keyingi: ${fmtDateUz(bill.nextDue)}`}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn sm"
                        style={{ flex: 1 }}
                        disabled={busy}
                        onClick={() => mutate('/api/bills', 'PATCH', { id: bill.id, action: 'pay' }, `${bill.title} to'landi!`)}
                      >
                        <Ic n="check" size={15} /> To'landi
                      </button>
                      <button className="btn soft sm" onClick={() => openEditBill(bill)}>
                        <Ic n="edit" size={15} />
                      </button>
                      <button
                        className="btn danger sm"
                        onClick={() => mutate('/api/bills', 'DELETE', { id: bill.id }, "O'chirildi")}
                      >
                        <Ic n="trash" size={15} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {tab === 'stats' && (
            <StatsView
              monthlyStats={b.monthlyStats || []}
              overallStats={b.overallStats || null}
            />
          )}

          {tab === 'history' && (
            <>
              <div className="card">
                <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
                  Joriy davr ({fmtDateUz(b.cycle.start)} — {fmtDateUz(b.cycle.nextPayday)})
                </div>
                <div className="grid2" style={{ marginBottom: b.estDaysLeftAtRate !== null ? 10 : 0 }}>
                  <div>
                    <span className="faint">Kirim</span>
                    <div className="num" style={{ fontWeight: 800, color: 'var(--accent)', fontSize: 16 }}>+{fmtSum(b.cycleIncome)}</div>
                  </div>
                  <div>
                    <span className="faint">Xarajat</span>
                    <div className="num" style={{ fontWeight: 800, fontSize: 16 }}>-{fmtSum(b.cycleExpense)}</div>
                  </div>
                </div>
                <div className="grid2" style={{ paddingTop: 10, borderTop: '1px solid var(--line)' }}>
                  <div>
                    <span className="faint">O'rtacha kunlik</span>
                    <div className="num" style={{ fontWeight: 700, fontSize: 14 }}>{fmtSum(b.avgDailySpend)}</div>
                  </div>
                  <div>
                    <span className="faint">Shu tezlikda yetadi</span>
                    <div className="num" style={{ fontWeight: 700, fontSize: 14 }}>
                      {b.estDaysLeftAtRate !== null ? `${b.estDaysLeftAtRate} kunga` : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {b.categories.length > 0 && (
                <div className="card">
                  <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>
                    Kategoriyalar bo'yicha (joriy davr = 100%)
                  </div>
                  {b.categories.map((c) => (
                    <div className="cat-row" key={c.key}>
                      <div className="cat-row-top">
                        <span>{c.emoji} <b>{c.label}</b></span>
                        <span className="num">{fmtSum(c.total)} <span className="faint">({c.pct}%)</span></span>
                      </div>
                      <div className="bar-track light">
                        <div className="bar-fill" style={{ width: `${Math.max(4, c.pct)}%`, background: c.color || 'var(--accent)' }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="chips">
                {[
                  ['all', 'Hammasi'],
                  ['expense', 'Xarajat'],
                  ['income', 'Kirim'],
                  ['credit_payment', 'Kredit'],
                  ['saving', "Jamg'arma"],
                ].map(([k, lbl]) => (
                  <button key={k} className={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{lbl}</button>
                ))}
              </div>

              {groupedTx.length === 0 ? (
                <div className="card sub" style={{ textAlign: 'center', padding: 24 }}>Amallar topilmadi.</div>
              ) : (
                groupedTx.map((g) => (
                  <div key={g.date}>
                    <div className="sec-title">
                      <h2>{fmtDateUz(g.date)}</h2>
                    </div>
                    <div className="card">
                      <div className="tx-list">
                        {g.items.map((t) => {
                          const m = txMeta(t);
                          return (
                            <div className="tx-item" key={t.id}>
                              <div className="row-l">
                                <div className={`ico-pill ${m.pill}`}>{m.emoji}</div>
                                <div style={{ minWidth: 0 }}>
                                  <div className="tx-title">{m.title}</div>
                                  <div className="tx-meta">{m.sub}</div>
                                </div>
                              </div>
                              <div className="tx-right">
                                <span className={`tx-amt num ${m.cls}`}>{m.amt}</span>
                                <button className="icon-btn" aria-label="O'chirish" onClick={() => mutate('/api/transactions', 'DELETE', { id: t.id }, "O'chirildi")}>
                                  <Ic n="trash" size={16} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {tab === 'settings' && (
            <>
              <div className="card">
                <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>
                  Maosh va tejash rejasi
                </div>
                <div className="grid2">
                  <div className="field">
                    <label>Oylik kuni (1–28)</label>
                    <input className="input num" inputMode="numeric" value={setForm.oylik_day} onChange={(e) => setSetForm({ ...setForm, oylik_day: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Avans kuni (1–28)</label>
                    <input className="input num" inputMode="numeric" value={setForm.avans_day} onChange={(e) => setSetForm({ ...setForm, avans_day: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>Avto-jamg'arma foizi (0–70%)</label>
                  <input className="input num" inputMode="numeric" value={setForm.save_percent} onChange={(e) => setSetForm({ ...setForm, save_percent: e.target.value })} />
                </div>
                <div className="field">
                  <label>Jamg'arma maqsadi nomi</label>
                  <input className="input" placeholder="Masalan: Xavfsizlik yostig'i" value={setForm.savings_goal_name} onChange={(e) => setSetForm({ ...setForm, savings_goal_name: e.target.value })} />
                </div>
                <div className="field">
                  <label>Maqsad summasi (so'm)</label>
                  <AmountInput placeholder="0" value={setForm.savings_goal} onChange={(v) => setSetForm({ ...setForm, savings_goal: v })} />
                </div>
                <div className="row" style={{ padding: '6px 0 14px' }}>
                  <div>
                    <b style={{ fontSize: 14 }}>Kunlik eslatma (09:00)</b>
                    <div className="faint">Limit va 11-kun kredit eslatmasi</div>
                  </div>
                  <button
                    type="button"
                    className={`toggle ${setForm.reminders_enabled ? 'on' : ''}`}
                    onClick={() => setSetForm({ ...setForm, reminders_enabled: !setForm.reminders_enabled })}
                    aria-label="Eslatma"
                  >
                    <i />
                  </button>
                </div>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    mutate('/api/settings', 'PATCH', {
                      oylik_day: Number(setForm.oylik_day),
                      avans_day: Number(setForm.avans_day),
                      save_percent: Number(setForm.save_percent),
                      savings_goal_name: setForm.savings_goal_name,
                      savings_goal: cleanNum(setForm.savings_goal),
                      reminders_enabled: setForm.reminders_enabled,
                    }, 'Sozlamalar saqlandi!')
                  }
                >
                  Saqlash
                </button>
              </div>

              <div className="card">
                <div className="row">
                  <div>
                    <b style={{ fontSize: 14 }}>Balansni to'g'irlash</b>
                    <div className="faint num">Hozir tizimda: {fmtSum(b.walletBalance)}</div>
                  </div>
                  <button className="btn soft sm" onClick={() => { setBalInput(fmtInputAmount(Math.max(0, b.walletBalance))); setModal('balance'); }}>
                    O'zgartirish
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
                  Telegram chat buyruqlari
                </div>
                <div className="sub" style={{ fontSize: 13 }}>
                  • <b>45 000 tushlik</b> — tez xarajat qo'shish<br />
                  • <b>35k taksi</b> / <b>1.5m telefon</b> — qisqartma bilan<br />
                  • <b>/kirim</b> — oylik yoki avans kiritish<br />
                  • <b>/statistika</b> — oylik jadval va tahlil<br />
                  • <b>/kredit</b> — 11-kun kreditini boshqarish<br />
                  • <b>/maqsad Telefon 3 mln 6 oy</b> — maqsad qo'shish<br />
                  • <b>/holat</b> — bugungi limit va qoldiq<br />
                  • <b>/bekor</b> — oxirgi amalni bekor qilish
                </div>
              </div>
            </>
          )}
        </>
      )}

      {profile.onboarded && (
        <nav className="nav">
          <button className={tab === 'today' ? 'on' : ''} onClick={() => setTab('today')}>
            <Ic n="home" /><span>Bugun</span>
          </button>
          <button className={tab === 'bills' ? 'on' : ''} onClick={() => setTab('bills')}>
            <Ic n="card" /><span>To'lovlar</span>
          </button>
          <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>
            <Ic n="pie" /><span>Statistika</span>
          </button>
          <button className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>
            <Ic n="list" /><span>Tarix</span>
          </button>
          <button className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>
            <Ic n="settings" /><span>Sozlama</span>
          </button>
        </nav>
      )}

      {/* Modal: Pul tushdi */}
      {modal === 'income' && (() => {
        const avansLooksBig = incForm.kind === 'avans' && b.typicalOylik > 0 && incAmt >= b.typicalOylik;
        const oylikLooksSmall =
          incForm.kind === 'oylik' &&
          b.typicalAvans > 0 &&
          b.typicalOylik > b.typicalAvans &&
          incAmt > 0 &&
          incAmt <= b.typicalAvans * 1.15;

        return (
          <div className="modal" onClick={() => setModal(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div className="sheet-head">
                <h3>Pul tushdi</h3>
                <button className="icon-btn" onClick={() => setModal(null)}>✕</button>
              </div>
              <div className="seg">
                {Object.entries(INCOME_KINDS).map(([k, v]) => (
                  <button key={k} type="button" className={incForm.kind === k ? 'on' : ''} onClick={() => setIncForm({ ...incForm, kind: k })}>
                    {v.label}
                  </button>
                ))}
              </div>
              <div className="field">
                <label>Tushgan summa (so'm)</label>
                <AmountInput
                  className="input big num"
                  autoFocus
                  placeholder={incForm.kind === 'avans' ? '2 000 000' : '9 000 000'}
                  value={incForm.amount}
                  onChange={(v) => setIncForm({ ...incForm, amount: v })}
                />
              </div>
              {avansLooksBig && (
                <div className="smart-warn">
                  <span>Avans odatda oylikdan kamroq bo'ladi (oxirgi oylik: <b className="num">{fmtSum(b.typicalOylik)}</b>).</span>
                  <button type="button" onClick={() => setIncForm({ ...incForm, kind: 'oylik' })}>Oylik qilish</button>
                </div>
              )}
              {oylikLooksSmall && (
                <div className="smart-warn">
                  <span>Bu summa avansga o'xshaydi (oxirgi avans: <b className="num">{fmtSum(b.typicalAvans)}</b>).</span>
                  <button type="button" onClick={() => setIncForm({ ...incForm, kind: 'avans' })}>Avans qilish</button>
                </div>
              )}
              <div className="field">
                <label>Izoh (ixtiyoriy)</label>
                <input className="input" placeholder="Masalan: Dekabr avansi" value={incForm.note} onChange={(e) => setIncForm({ ...incForm, note: e.target.value })} />
              </div>
              {(profile.save_percent > 0 || activeGoals.length > 0) && isPaydayKind && (
                <div className="row" style={{ marginBottom: 10 }}>
                  <span className="sub">
                    {incForm.useGoalShare && selectedIncGoal
                      ? `"${selectedIncGoal.title}" ulushi ajratilsin`
                      : `Avto-jamg'arma (${profile.save_percent}%) ajratilsin`}
                  </span>
                  <button type="button" className={`toggle ${incForm.autoSave ? 'on' : ''}`} onClick={() => setIncForm({ ...incForm, autoSave: !incForm.autoSave })}>
                    <i />
                  </button>
                </div>
              )}
              {incForm.autoSave && isPaydayKind && activeGoals.length > 0 && (
                <div className="field">
                  <label>Qayerga yo'naltirilsin</label>
                  <select
                    value={incForm.goal_id}
                    onChange={(e) => {
                      const gid = e.target.value;
                      setIncForm({ ...incForm, goal_id: gid, useGoalShare: gid ? incForm.useGoalShare : false });
                    }}
                  >
                    <option value="">Umumiy jamg'arma</option>
                    {activeGoals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title} (davr ulushi: {fmtSum(g.requiredPerCycle)})
                      </option>
                    ))}
                  </select>
                  {selectedIncGoal && (
                    <div className="chips" style={{ marginTop: 8, marginBottom: 0 }}>
                      <button
                        type="button"
                        className={`chip ${!incForm.useGoalShare ? 'on' : ''}`}
                        onClick={() => setIncForm({ ...incForm, useGoalShare: false })}
                      >
                        {profile.save_percent}% ({fmtShort(Math.round((incAmt * profile.save_percent) / 100))})
                      </button>
                      <button
                        type="button"
                        className={`chip ${incForm.useGoalShare ? 'on' : ''}`}
                        onClick={() => setIncForm({ ...incForm, useGoalShare: true })}
                      >
                        Davr ulushi ({fmtShort(selectedIncGoal.requiredPerCycle)})
                      </button>
                    </div>
                  )}
                </div>
              )}
              {incAmt > 0 && (
                <div className="preview-box num">
                  {previewSave > 0 && (
                    <div>
                      <span>{selectedIncGoal ? `Maqsad (${selectedIncGoal.title})` : "Jamg'armaga"}</span>
                      <b>-{fmtSum(previewSave)}</b>
                    </div>
                  )}
                  <div><span>Kredit/to'lov band</span><b>{fmtSum(b.reservedTotal)}</b></div>
                  <div><span>Yangi kunlik limit ({b.cycle.daysLeft} kun)</span><b>{fmtSum(previewDaily)}</b></div>
                </div>
              )}
              <button
                className="btn"
                disabled={busy || incAmt <= 0}
                onClick={async () => {
                  const ok = await mutate('/api/transactions', 'POST', {
                    tx_type: 'income',
                    category: incForm.kind,
                    amount: incAmt,
                    note: incForm.note,
                    auto_save: incForm.autoSave,
                    goal_id: incForm.autoSave && isPaydayKind && incForm.goal_id ? incForm.goal_id : null,
                    auto_save_amount: incForm.autoSave && isPaydayKind && selectedIncGoal && incForm.useGoalShare
                      ? selectedIncGoal.requiredPerCycle
                      : null,
                  }, 'Kirim saqlandi!');
                  if (ok) setModal(null);
                }}
              >
                Saqlash va limitni hisoblash
              </button>
            </div>
          </div>
        );
      })()}

      {/* Modal: Xarajat */}
      {modal === 'expense' && (
        <div className="modal" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h3>Xarajat qo'shish</h3>
              <button className="icon-btn" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="field">
              <AmountInput
                className="input big num"
                autoFocus
                placeholder="50 000"
                value={expForm.amount}
                onChange={(v) => setExpForm({ ...expForm, amount: v })}
              />
            </div>
            <div className="chips">
              {QUICK_AMOUNTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`chip num ${cleanNum(expForm.amount) === a ? 'on' : ''}`}
                  onClick={() => setExpForm({ ...expForm, amount: fmtInputAmount(a) })}
                >
                  {fmtShort(a)}
                </button>
              ))}
            </div>
            <div className="cat-grid">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`cat-btn ${expForm.category === c.key ? 'on' : ''}`}
                  onClick={() => setExpForm({ ...expForm, category: c.key })}
                >
                  <span className="em">{c.emoji}</span>
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
            <div className="field">
              <input className="input" placeholder="Izoh (masalan: tushlik)" value={expForm.note} onChange={(e) => setExpForm({ ...expForm, note: e.target.value })} />
            </div>
            <button
              className="btn dark"
              disabled={busy || cleanNum(expForm.amount) <= 0}
              onClick={async () => {
                const ok = await mutate('/api/transactions', 'POST', {
                  tx_type: 'expense',
                  category: expForm.category,
                  amount: cleanNum(expForm.amount),
                  note: expForm.note,
                }, 'Xarajat saqlandi!');
                if (ok) setModal(null);
              }}
            >
              Saqlash
            </button>
          </div>
        </div>
      )}

      {/* Modal: Kredit / majburiy to'lov */}
      {modal === 'bill' && (
        <div className="modal" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h3>{billForm.id ? "To'lovni tahrirlash" : "Yangi to'lov"}</h3>
              <button className="icon-btn" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="seg two">
              <button type="button" className={billForm.kind === 'credit' ? 'on' : ''} onClick={() => setBillForm({ ...billForm, kind: 'credit', title: billForm.title || 'Kredit', due_day: billForm.id ? billForm.due_day : '11' })}>Kredit</button>
              <button type="button" className={billForm.kind === 'bill' ? 'on' : ''} onClick={() => setBillForm({ ...billForm, kind: 'bill', title: billForm.title === 'Kredit' ? '' : billForm.title })}>Majburiy to'lov</button>
            </div>
            <div className="field">
              <label>Nomi</label>
              <input className="input" placeholder="Masalan: Kredit, Internet, Ijara" value={billForm.title} onChange={(e) => setBillForm({ ...billForm, title: e.target.value })} />
            </div>
            <div className="grid2">
              <div className="field">
                <label>Summa (so'm)</label>
                <AmountInput placeholder="3 500 000" value={billForm.amount} onChange={(v) => setBillForm({ ...billForm, amount: v })} />
              </div>
              <div className="field">
                <label>To'lov kuni (1–31)</label>
                <input className="input num" inputMode="numeric" value={billForm.due_day} onChange={(e) => setBillForm({ ...billForm, due_day: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Pulni ajratish tartibi</label>
              <div className="seg">
                {Object.entries(RESERVE_MODES).map(([k, v]) => (
                  <button key={k} type="button" className={billForm.reserve_mode === k ? 'on' : ''} onClick={() => setBillForm({ ...billForm, reserve_mode: k })}>
                    {v.label}
                  </button>
                ))}
              </div>
              <div className="faint">{RESERVE_MODES[billForm.reserve_mode]?.desc}</div>
            </div>
            <button
              className="btn"
              disabled={busy || !billForm.title.trim() || cleanNum(billForm.amount) <= 0}
              onClick={async () => {
                const payload = {
                  title: billForm.title.trim(),
                  amount: cleanNum(billForm.amount),
                  due_day: Number(billForm.due_day),
                  kind: billForm.kind,
                  reserve_mode: billForm.reserve_mode,
                };
                const ok = billForm.id
                  ? await mutate('/api/bills', 'PATCH', { id: billForm.id, ...payload }, 'Yangilandi!')
                  : await mutate('/api/bills', 'POST', payload, "To'lov qo'shildi!");
                if (ok) setModal(null);
              }}
            >
              Saqlash
            </button>
          </div>
        </div>
      )}

      {/* Modal: Jamg'arma */}
      {modal === 'saving' && (() => {
        const selGoal = savForm.goal_id ? goals.find((g) => g.id === savForm.goal_id) || null : null;
        const quickShares = selGoal && savForm.direction === 'add' && !selGoal.isCompleted
          ? [
              { label: 'Kunlik', amt: selGoal.requiredDaily },
              { label: 'Davr', amt: selGoal.requiredPerCycle },
              { label: 'Oylik', amt: selGoal.requiredMonthly },
            ].filter((x, i, arr) => x.amt > 0 && arr.findIndex((y) => y.amt === x.amt) === i)
          : [];
        return (
          <div className="modal" onClick={() => setModal(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div className="sheet-head">
                <h3>{savForm.direction === 'add' ? "Jamg'armaga qo'shish" : "Jamg'armadan olish"}</h3>
                <button className="icon-btn" onClick={() => setModal(null)}>✕</button>
              </div>
              {goals.length > 0 && (
                <div className="field">
                  <label>Maqsad</label>
                  <select
                    value={savForm.goal_id}
                    onChange={(e) => setSavForm({ ...savForm, goal_id: e.target.value })}
                  >
                    <option value="">Umumiy jamg'arma ({fmtSum(b.unallocatedSavings)})</option>
                    {goals
                      .filter((g) => savForm.direction === 'add' ? true : g.saved > 0)
                      .map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title} ({fmtShort(g.saved)} / {fmtShort(g.target_amount)})
                        </option>
                      ))}
                  </select>
                </div>
              )}
              <div className="field">
                <label>Summa (so'm)</label>
                <AmountInput
                  className="input big num"
                  autoFocus
                  placeholder="200 000"
                  value={savForm.amount}
                  onChange={(v) => setSavForm({ ...savForm, amount: v })}
                />
              </div>
              {quickShares.length > 0 && (
                <div className="chips">
                  {quickShares.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      className="chip num"
                      onClick={() => setSavForm({ ...savForm, amount: fmtInputAmount(q.amt) })}
                    >
                      {q.label}: {fmtShort(q.amt)}
                    </button>
                  ))}
                </div>
              )}
              <div className="field">
                <input className="input" placeholder="Izoh (ixtiyoriy)" value={savForm.note} onChange={(e) => setSavForm({ ...savForm, note: e.target.value })} />
              </div>
              <button
                className="btn"
                disabled={busy || cleanNum(savForm.amount) <= 0}
                onClick={async () => {
                  const ok = await mutate('/api/transactions', 'POST', {
                    tx_type: savForm.direction === 'withdraw' ? 'saving_withdraw' : 'saving_add',
                    amount: cleanNum(savForm.amount),
                    note: savForm.note,
                    goal_id: savForm.goal_id || null,
                  }, 'Bajarildi!');
                  if (ok) setModal(null);
                }}
              >
                Tasdiqlash
              </button>
            </div>
          </div>
        );
      })()}

      {/* Modal: Maqsad qo'shish / tahrirlash */}
      {modal === 'goal' && (
        <div className="modal" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h3>{goalForm.id ? 'Maqsadni tahrirlash' : 'Yangi maqsad'}</h3>
              <button className="icon-btn" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="field">
              <label>Maqsad nomi</label>
              <input
                className="input"
                autoFocus={!goalForm.id}
                placeholder="Masalan: Telefon, Noutbuk, Sayohat"
                value={goalForm.title}
                onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Kerakli summa (so'm)</label>
              <AmountInput
                className="input big num"
                placeholder="3 000 000"
                value={goalForm.target_amount}
                onChange={(v) => setGoalForm({ ...goalForm, target_amount: v })}
              />
            </div>
            <div className="chips">
              {GOAL_PRESET_AMOUNTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`chip num ${cleanNum(goalForm.target_amount) === a ? 'on' : ''}`}
                  onClick={() => setGoalForm({ ...goalForm, target_amount: fmtInputAmount(a) })}
                >
                  {fmtShort(a)}
                </button>
              ))}
            </div>
            <div className="seg two">
              <button
                type="button"
                className={goalForm.mode === 'months' ? 'on' : ''}
                onClick={() => setGoalForm({ ...goalForm, mode: 'months' })}
              >
                Muddat (oy)
              </button>
              <button
                type="button"
                className={goalForm.mode === 'date' ? 'on' : ''}
                onClick={() => setGoalForm({ ...goalForm, mode: 'date', deadline_date: goalForm.deadline_date || addMonths(b.today, gfMonths) })}
              >
                Aniq sana
              </button>
            </div>
            {goalForm.mode === 'months' ? (
              <>
                <div className="chips">
                  {GOAL_PRESET_MONTHS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`chip num ${Number(goalForm.months) === m ? 'on' : ''}`}
                      onClick={() => setGoalForm({ ...goalForm, months: String(m) })}
                    >
                      {m} oy
                    </button>
                  ))}
                </div>
                <div className="field">
                  <label>Necha oy ichida yig'asiz? (1–120)</label>
                  <input
                    className="input num"
                    inputMode="numeric"
                    value={goalForm.months}
                    onChange={(e) => setGoalForm({ ...goalForm, months: e.target.value })}
                  />
                </div>
              </>
            ) : (
              <div className="field">
                <label>Tugash sanasi</label>
                <input
                  type="date"
                  className="input num"
                  min={b.today}
                  value={goalForm.deadline_date}
                  onChange={(e) => setGoalForm({ ...goalForm, deadline_date: e.target.value })}
                />
              </div>
            )}

            {goalPreview && !goalPreview.isCompleted && (
              <div className="preview-box num">
                <div><span>Tugash sanasi</span><b>{fmtDateUzFull(goalPreview.deadline_date, b.today)}</b></div>
                <div><span>Oyiga yig'ish</span><b>{fmtSum(goalPreview.requiredMonthly)}</b></div>
                <div><span>Har oylik/avansdan</span><b>{fmtSum(goalPreview.requiredPerCycle)}</b></div>
                <div><span>Kuniga</span><b>{fmtSum(goalPreview.requiredDaily)}</b></div>
              </div>
            )}

            <button
              className="btn"
              disabled={busy || !goalForm.title.trim() || gfTarget <= 0 || (goalForm.mode === 'date' && !goalForm.deadline_date)}
              onClick={async () => {
                const payload = {
                  title: goalForm.title.trim(),
                  target_amount: gfTarget,
                  ...(goalForm.mode === 'date'
                    ? { deadline_date: goalForm.deadline_date }
                    : { months: gfMonths }),
                };
                const ok = goalForm.id
                  ? await mutate('/api/goals', 'PATCH', { id: goalForm.id, ...payload }, 'Maqsad yangilandi!')
                  : await mutate('/api/goals', 'POST', payload, "Maqsad qo'shildi!");
                if (ok) setModal(null);
              }}
            >
              {goalForm.id ? 'Yangilash' : 'Maqsadni boshlash'}
            </button>
          </div>
        </div>
      )}

      {/* Modal: Balansni to'g'irlash */}
      {modal === 'balance' && (
        <div className="modal" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h3>Balansni to'g'irlash</h3>
              <button className="icon-btn" onClick={() => setModal(null)}>✕</button>
            </div>
            <p className="sub" style={{ marginTop: 0 }}>
              Karta va naqd pulingizdagi hozirgi aniq summani kiriting. Kunlik limit shu bo'yicha qayta hisoblanadi.
            </p>
            <div className="field">
              <AmountInput
                className="input big num"
                autoFocus
                placeholder="1 850 000"
                value={balInput}
                onChange={(v) => setBalInput(v)}
              />
            </div>
            <button
              className="btn"
              disabled={busy}
              onClick={async () => {
                const ok = await mutate('/api/transactions', 'POST', {
                  tx_type: 'adjust',
                  target_balance: cleanNum(balInput),
                }, 'Balans yangilandi!');
                if (ok) setModal(null);
              }}
            >
              Saqlash
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
