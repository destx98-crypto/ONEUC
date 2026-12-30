'use client';
import { useState, useEffect } from 'react';
import Ic from './Icons';
import DonutChart from './DonutChart';
import { STAT_COLORS, fmtSum, fmtShort, fmtDateUz } from '../lib/budget';

function insightIcon(tone) {
  if (tone === 'good') return '✅';
  if (tone === 'warn') return '⚠️';
  if (tone === 'danger') return '🚨';
  return '💡';
}

export default function StatsView({ monthlyStats = [], overallStats = null }) {
  const [selectedYm, setSelectedYm] = useState(monthlyStats[0]?.ym || '');
  const [drillExpenses, setDrillExpenses] = useState(false);
  const [activeMainKey, setActiveMainKey] = useState(null);
  const [activeCatKey, setActiveCatKey] = useState(null);

  useEffect(() => {
    if (!monthlyStats.length) return;
    if (!monthlyStats.some((m) => m.ym === selectedYm)) {
      setSelectedYm(monthlyStats[0].ym);
    }
  }, [monthlyStats, selectedYm]);

  const month = monthlyStats.find((m) => m.ym === selectedYm) || monthlyStats[0] || null;

  const selectMonth = (ym) => {
    setSelectedYm(ym);
    setDrillExpenses(false);
    setActiveMainKey(null);
    setActiveCatKey(null);
  };

  if (!month) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 28 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>📊</div>
        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Hozircha statistika yo'q</div>
        <div className="sub">Oylik, avans, kredit va xarajatlarni kiriting — jadval va rangli grafik avtomatik chiqadi.</div>
      </div>
    );
  }

  // Asosiy 100% grafik: qizil xarajat, yashil yig'ildi, sariq kredit
  const mainSegments = [
    { key: 'expense', label: 'Xarajat', value: month.expense, pct: month.expensePct, color: STAT_COLORS.expense },
    { key: 'credit', label: 'Kredit', value: month.credit, pct: month.creditPct, color: STAT_COLORS.credit },
    { key: 'saved', label: "Yig'ildi", value: month.saved, pct: month.savedPct, color: STAT_COLORS.saved },
  ];

  const mainCenter = (() => {
    if (activeMainKey) {
      const seg = mainSegments.find((s) => s.key === activeMainKey);
      if (seg) {
        return {
          title: seg.label,
          value: fmtShort(seg.value),
          sub: `${seg.pct}%`,
        };
      }
    }
    if (month.totalIncome > 0) {
      return {
        title: month.deficit > 0 ? 'Chiqim jami' : 'Jami kirim',
        value: fmtShort(month.deficit > 0 ? month.expense + month.credit : month.totalIncome),
        sub: '100% · so\'m',
      };
    }
    if (month.expense + month.credit > 0) {
      return {
        title: 'Jami chiqim',
        value: fmtShort(month.expense + month.credit),
        sub: '100% · so\'m',
      };
    }
    return { title: month.shortLabel, value: '0', sub: "ma'lumot yo'q" };
  })();

  const handleMainSelect = (key) => {
    if (key === 'expense' && month.expense > 0) {
      setDrillExpenses(true);
      setActiveMainKey(null);
      setActiveCatKey(null);
      return;
    }
    setActiveMainKey((cur) => (cur === key ? null : key));
  };

  // Drill-down: oylik xarajatlar = 100%
  const catSegments = month.categories.map((c) => ({
    key: c.key,
    label: c.label,
    value: c.total,
    pct: c.pct,
    color: c.color,
  }));

  const catCenter = (() => {
    if (activeCatKey) {
      const c = month.categories.find((x) => x.key === activeCatKey);
      if (c) {
        return {
          title: `${c.emoji} ${c.label}`,
          value: fmtShort(c.total),
          sub: `${c.pct}%`,
        };
      }
    }
    return {
      title: 'Oylik xarajat',
      value: fmtShort(month.expense),
      sub: '100% · so\'m',
    };
  })();

  const activeCategoryObj = activeCatKey ? month.categories.find((c) => c.key === activeCatKey) : null;
  const activeMonths = monthlyStats.filter((m) => m.hasData);

  return (
    <>
      {/* Oylar tanlovi */}
      {monthlyStats.length > 1 && (
        <div className="chips" style={{ marginBottom: 12 }}>
          {monthlyStats.map((m) => (
            <button
              key={m.ym}
              type="button"
              className={`chip ${m.ym === month.ym ? 'on' : ''}`}
              onClick={() => selectMonth(m.ym)}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {/* 100% Rangli aylana grafik (yoki Xarajatlar 100% drill-down) */}
      <div className="card stat-chart-card">
        {!drillExpenses ? (
          <>
            <div className="row" style={{ marginBottom: 12 }}>
              <div>
                <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase' }}>
                  {month.label} · 100% statistika
                </div>
                <div className="sub" style={{ fontSize: 12 }}>
                  {month.expense > 0 ? "Xarajat ustiga bossangiz — 100% tafsilot ochiladi" : "Kirim, kredit va jamg'arma nisbati"}
                </div>
              </div>
              <span className={`badge ${month.deficit > 0 ? 'red' : month.hasData ? 'green' : ''}`}>
                {month.deficit > 0 ? `-${fmtShort(month.deficit)}` : month.hasData ? '100%' : 'Bo\'sh'}
              </span>
            </div>

            <div className="donut-stage">
              <DonutChart
                segments={mainSegments}
                centerTitle={mainCenter.title}
                centerValue={mainCenter.value}
                centerSub={mainCenter.sub}
                activeKey={activeMainKey}
                onSelect={handleMainSelect}
              />
            </div>

            {/* Rangli ko'rsatkichlar */}
            <div className="stat-legend">
              <button
                type="button"
                className={`stat-leg-row clickable ${month.expense > 0 ? 'has-drill' : ''}`}
                onClick={() => {
                  if (month.expense > 0) {
                    setDrillExpenses(true);
                    setActiveMainKey(null);
                    setActiveCatKey(null);
                  }
                }}
              >
                <div className="row-l">
                  <span className="stat-dot" style={{ background: STAT_COLORS.expense }} />
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div className="tx-title">Xarajat {month.expense > 0 && <span className="stat-tap-hint">· batafsil</span>}</div>
                    <div className="tx-meta num">{fmtSum(month.expense)}</div>
                  </div>
                </div>
                <div className="stat-leg-r num">
                  <b style={{ color: STAT_COLORS.expense }}>{month.expensePct}%</b>
                  {month.expense > 0 && <Ic n="chevronRight" size={16} />}
                </div>
              </button>

              <button
                type="button"
                className="stat-leg-row clickable"
                onClick={() => setActiveMainKey((k) => (k === 'credit' ? null : 'credit'))}
              >
                <div className="row-l">
                  <span className="stat-dot" style={{ background: STAT_COLORS.credit }} />
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div className="tx-title">Kredit</div>
                    <div className="tx-meta num">{fmtSum(month.credit)}</div>
                  </div>
                </div>
                <div className="stat-leg-r num">
                  <b style={{ color: '#A16207' }}>{month.creditPct}%</b>
                </div>
              </button>

              <button
                type="button"
                className="stat-leg-row clickable"
                onClick={() => setActiveMainKey((k) => (k === 'saved' ? null : 'saved'))}
              >
                <div className="row-l">
                  <span className="stat-dot" style={{ background: STAT_COLORS.saved }} />
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div className="tx-title">Yig'ilgan summa</div>
                    <div className="tx-meta num">
                      {month.deficit > 0 ? `Yetishmovchilik: -${fmtSum(month.deficit)}` : fmtSum(month.saved)}
                    </div>
                  </div>
                </div>
                <div className="stat-leg-r num">
                  <b style={{ color: STAT_COLORS.saved }}>{month.savedPct}%</b>
                </div>
              </button>
            </div>

            {/* Oylik va Avans taqsimoti */}
            {(month.oylik > 0 || month.avans > 0 || month.extraIncome > 0) && (
              <div className="income-split-box">
                <div className="row" style={{ marginBottom: 6, fontSize: 12 }}>
                  <span className="faint" style={{ fontWeight: 700, textTransform: 'uppercase' }}>Daromad tuzilishi</span>
                  <b className="num">{fmtSum(month.totalIncome)}</b>
                </div>
                {(month.oylik > 0 || month.avans > 0) && (
                  <div className="split-bar">
                    {month.oylik > 0 && (
                      <div className="split-seg oylik" style={{ width: `${month.oylikPct}%` }} />
                    )}
                    {month.avans > 0 && (
                      <div className="split-seg avans" style={{ width: `${month.avansPct}%` }} />
                    )}
                  </div>
                )}
                <div className="income-split-meta num">
                  <span>
                    <i className="mini-dot oylik" /> Oylik: <b>{fmtShort(month.oylik)}</b>
                    {month.oylikPct > 0 ? ` (${month.oylikPct}%)` : ''}
                  </span>
                  <span>
                    <i className="mini-dot avans" /> Avans: <b>{fmtShort(month.avans)}</b>
                    {month.avansPct > 0 ? ` (${month.avansPct}%)` : ''}
                  </span>
                </div>
                {month.extraIncome > 0 && (
                  <div className="faint num" style={{ marginTop: 4 }}>
                    + Qo'shimcha kirim: <b>{fmtSum(month.extraIncome)}</b>
                  </div>
                )}
              </div>
            )}

            {month.transferSaved > 0 && (
              <div className="faint num" style={{ marginTop: 10, textAlign: 'center' }}>
                Shu oyda jamg'armaga alohida o'tkazilgan: <b>{fmtSum(month.transferSaved)}</b>
              </div>
            )}
          </>
        ) : (
          /* Drill-down: oylik xarajatlar = 100% */
          <>
            <div className="row" style={{ marginBottom: 12 }}>
              <button
                type="button"
                className="btn soft sm"
                onClick={() => { setDrillExpenses(false); setActiveCatKey(null); }}
              >
                <Ic n="arrowLeft" size={15} /> Orqaga
              </button>
              <div style={{ textAlign: 'right' }}>
                <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase' }}>
                  {month.shortLabel} xarajatlari
                </div>
                <b className="num" style={{ fontSize: 13, color: STAT_COLORS.expense }}>100% · {fmtSum(month.expense)}</b>
              </div>
            </div>

            <div className="donut-stage">
              <DonutChart
                segments={catSegments}
                centerTitle={catCenter.title}
                centerValue={catCenter.value}
                centerSub={catCenter.sub}
                activeKey={activeCatKey}
                onSelect={(k) => setActiveCatKey((cur) => (cur === k ? null : k))}
              />
            </div>

            <div className="stat-cat-list">
              {month.categories.map((c) => {
                const isOpen = activeCatKey === c.key;
                return (
                  <div key={c.key} className={`stat-cat-item ${isOpen ? 'open' : ''}`}>
                    <button
                      type="button"
                      className="stat-cat-btn"
                      onClick={() => setActiveCatKey((cur) => (cur === c.key ? null : c.key))}
                    >
                      <div className="cat-row-top" style={{ marginBottom: 6 }}>
                        <span className="row-l" style={{ gap: 8 }}>
                          <span className="stat-dot sm" style={{ background: c.color }} />
                          <span>{c.emoji} <b>{c.label}</b> <span className="faint">({c.count} ta)</span></span>
                        </span>
                        <span className="num" style={{ fontWeight: 700 }}>
                          {fmtShort(c.total)} <span className="cat-pct-badge" style={{ color: c.color }}>{c.pct}%</span>
                        </span>
                      </div>
                      <div className="bar-track light">
                        <div className="bar-fill" style={{ width: `${Math.max(4, c.pct)}%`, background: c.color }} />
                      </div>
                    </button>

                    {isOpen && c.items.length > 0 && (
                      <div className="cat-tx-sublist">
                        {c.items.map((it) => (
                          <div key={it.id} className="cat-tx-subrow">
                            <span className="sub" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {fmtDateUz(it.tx_date)} · {it.note || c.label}
                            </span>
                            <b className="num" style={{ fontSize: 12, flex: 'none' }}>{fmtShort(it.amount)}</b>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {activeCategoryObj && (
              <div className="faint" style={{ marginTop: 10, textAlign: 'center' }}>
                Yopish uchun kategoriya ustiga qayta bosing
              </div>
            )}
          </>
        )}
      </div>

      {/* Avtomatik hulosa va xarajatlar tahlili */}
      {month.insights && month.insights.length > 0 && (
        <>
          <div className="sec-title">
            <h2>Hulosa va tahlil</h2>
            <span className="faint">{month.shortLabel}</span>
          </div>
          <div className="insight-list">
            {month.insights.map((ins, i) => (
              <div key={i} className={`insight-card ${ins.tone || 'info'}`}>
                <span className="insight-em">{insightIcon(ins.tone)}</span>
                <div style={{ minWidth: 0 }}>
                  <b>{ins.title}</b>
                  <p>{ins.text}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Har oylar jadvali */}
      <div className="sec-title">
        <h2>Har oylar jadvali</h2>
        <span className="faint num">{monthlyStats.length} oy</span>
      </div>
      <div className="card table-card">
        <div className="table-scroll">
          <table className="stat-table num">
            <thead>
              <tr>
                <th className="sticky-col">Oy</th>
                <th>Oylik</th>
                <th>Avans</th>
                <th>Jami</th>
                <th className="c-red">Xarajat</th>
                <th className="c-yellow">Kredit</th>
                <th className="c-green">Yig'ildi</th>
              </tr>
            </thead>
            <tbody>
              {monthlyStats.map((m) => (
                <tr
                  key={m.ym}
                  className={m.ym === month.ym ? 'selected' : ''}
                  onClick={() => selectMonth(m.ym)}
                >
                  <td className="sticky-col">
                    <b>{m.shortLabel}</b>
                    <span className="tbl-year">{m.ym.slice(0, 4)}</span>
                  </td>
                  <td>{fmtShort(m.oylik)}</td>
                  <td>{fmtShort(m.avans)}</td>
                  <td><b>{fmtShort(m.totalIncome)}</b></td>
                  <td className="c-red">{fmtShort(m.expense)}</td>
                  <td className="c-yellow">{fmtShort(m.credit)}</td>
                  <td className={m.deficit > 0 ? 'c-red' : 'c-green'}>
                    <b>{m.deficit > 0 ? `-${fmtShort(m.deficit)}` : fmtShort(m.saved)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
            {overallStats && activeMonths.length >= 2 && (
              <tfoot>
                <tr>
                  <td className="sticky-col"><b>Jami</b></td>
                  <td><b>{fmtShort(overallStats.oylik)}</b></td>
                  <td><b>{fmtShort(overallStats.avans)}</b></td>
                  <td><b>{fmtShort(overallStats.totalIncome)}</b></td>
                  <td className="c-red"><b>{fmtShort(overallStats.expense)}</b></td>
                  <td className="c-yellow"><b>{fmtShort(overallStats.credit)}</b></td>
                  <td className="c-green"><b>{fmtShort(overallStats.saved)}</b></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <div className="faint" style={{ padding: '8px 14px 10px', borderTop: '1px solid var(--line)' }}>
          Jadvaldagi summalar so'mda ko'rsatilgan. Oy ustiga bossangiz grafigi ochiladi.
        </div>
      </div>

      {/* Umumiy (ko'p oylik) xulosa */}
      {overallStats && overallStats.monthsCount >= 2 && (
        <div className="card">
          <div className="faint" style={{ fontWeight: 700, textTransform: 'uppercase', marginBottom: 10 }}>
            Umumiy ko'rsatkich ({overallStats.monthsCount} oy)
          </div>
          <div className="grid2" style={{ marginBottom: overallStats.bestMonth ? 10 : 0 }}>
            <div>
              <span className="faint">O'rtacha oylik xarajat</span>
              <div className="num" style={{ fontWeight: 800, fontSize: 15 }}>{fmtSum(overallStats.avgExpense)}</div>
            </div>
            <div>
              <span className="faint">O'rtacha yig'ildi</span>
              <div className="num" style={{ fontWeight: 800, fontSize: 15, color: STAT_COLORS.saved }}>
                {fmtSum(overallStats.avgSaved)} ({overallStats.savedPct}%)
              </div>
            </div>
          </div>
          {overallStats.bestMonth && (
            <div style={{ paddingTop: 10, borderTop: '1px solid var(--line)', fontSize: 13 }} className="row">
              <span className="sub">Eng yaxshi oy</span>
              <b className="num" style={{ color: STAT_COLORS.saved }}>
                {overallStats.bestMonth.label} · {fmtSum(overallStats.bestMonth.saved)}
              </b>
            </div>
          )}
        </div>
      )}
    </>
  );
}
