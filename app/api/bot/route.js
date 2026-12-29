import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';
import { sendMessage, editMessageText, answerCallbackQuery } from '../../../lib/bot';
import {
  CATEGORIES,
  CAT_MAP,
  INCOME_KINDS,
  RESERVE_MODES,
  fmtSum,
  fmtDateUz,
  parseAmountToken,
  parseQuickEntry,
  formatDailySummary,
  escapeHtml,
} from '../../../lib/budget';
import {
  getOrCreateProfile,
  getSnapshot,
  setBotState,
  updateProfile,
  recordIncome,
  recordExpense,
  moveSaving,
  adjustBalance,
  upsertPrimaryCredit,
  payBill,
  deleteTx,
  undoLastTx,
} from '../../../lib/store';

export const dynamic = 'force-dynamic';

const MAIN_KB = {
  keyboard: [
    [{ text: '📊 Bugungi holat' }, { text: '➖ Xarajat' }],
    [{ text: '💰 Pul tushdi' }, { text: '💳 Kredit' }],
    [{ text: "🏦 Jamg'arma" }, { text: '⚙️ Sozlamalar' }],
  ],
  resize_keyboard: true,
};

function miniAppRow() {
  return process.env.APP_URL
    ? [[{ text: '📱 Reja ilovasini ochish', web_app: { url: process.env.APP_URL } }]]
    : [];
}

function incomePickerMarkup() {
  return {
    inline_keyboard: [
      [
        { text: '💵 Oylik (10-kun)', callback_data: 'inc_pick:oylik' },
        { text: '💸 Avans (25-kun)', callback_data: 'inc_pick:avans' },
      ],
      [{ text: "➕ Qo'shimcha kirim", callback_data: 'inc_pick:extra' }],
      [{ text: '❌ Bekor qilish', callback_data: 'cancel_flow' }],
    ],
  };
}

function cancelMarkup() {
  return {
    inline_keyboard: [[{ text: '❌ Bekor qilish', callback_data: 'cancel_flow' }]],
  };
}

function helpText(p) {
  return [
    '<b>REJA — Oylik va byudjet boti</b>',
    '',
    `📅 Oylik: har oy <b>${p.oylik_day}-kun</b>`,
    `📅 Avans: har oy <b>${p.avans_day}-kun</b>`,
    `🏦 Avto-jamg'arma: <b>${p.save_percent}%</b>`,
    '',
    '<b>Tez ishlatish:</b>',
    '• Xarajat: <code>45000 tushlik</code>, <code>35k taksi</code>, <code>120 000 bozor</code>',
    '• Kirim: <b>💰 Pul tushdi</b> yoki /kirim',
    '• Kredit (11-kun): <b>💳 Kredit</b> yoki /kredit',
    '• Bugungi limit: <b>📊 Bugungi holat</b> yoki /holat',
    "• Majburiy to'lov qo'shish: /majburiy",
    "• Balansni to'g'irlash: /balans",
    '• Oxirgi amalni bekor qilish: /bekor',
    '• Tarix: /tarix',
    '',
    '<i>Qisqartmalar: <code>50k</code> / <code>50 ming</code> = 50 000, <code>1.5m</code> / <code>1.5 mln</code> = 1 500 000</i>',
  ].join('\n');
}

async function showBills(chatId, profile) {
  const snap = await getSnapshot(profile);
  const bills = snap.budget.bills;
  const credit = bills.find((b) => b.kind === 'credit') || null;
  const lines = ['💳 <b>Kredit va majburiy to\'lovlar</b>', ''];

  if (bills.length === 0) {
    lines.push("Hozircha kredit yoki majburiy to'lov kiritilmagan.");
    lines.push("Pastdagi tugma orqali oylik kreditingizni (11-kun) kiriting.");
  } else {
    for (const b of bills) {
      const modeLabel = RESERVE_MODES[b.reserve_mode]?.label || 'Oylikdan';
      const status = b.overdue
        ? `⚠️ ${Math.abs(b.daysUntil)} kun o'tgan`
        : b.isDueToday
          ? '🔔 BUGUN'
          : `${b.daysUntil} kun qoldi`;
      lines.push(
        `<b>${escapeHtml(b.title)}</b> — ${fmtSum(b.amount)}\n` +
        `   📅 ${b.due_day}-kun (${fmtDateUz(b.nextDue)}, ${status})\n` +
        `   🔒 Ajratish: ${modeLabel}` +
        (b.reserved > 0 ? ` · <b>hozir band: ${fmtSum(b.reserved)}</b>` : ' · hozir band emas')
      );
      lines.push('');
    }
  }

  const kb = [];
  for (const b of bills.slice(0, 4)) {
    kb.push([{ text: `✅ "${b.title}" to'landi (${fmtSum(b.amount)})`, callback_data: `bill_pay:${b.id}` }]);
  }
  kb.push([
    { text: credit ? '✏️ Kredit summasini o\'zgartirish' : '➕ Kredit qo\'shish (11-kun)', callback_data: 'credit_set' },
  ]);
  if (credit) {
    kb.push([
      { text: `${credit.reserve_mode === 'cycle' ? '✓ ' : ''}Oylikdan`, callback_data: 'credit_mode:cycle' },
      { text: `${credit.reserve_mode === 'split' ? '✓ ' : ''}50/50`, callback_data: 'credit_mode:split' },
      { text: `${credit.reserve_mode === 'always' ? '✓ ' : ''}Doim band`, callback_data: 'credit_mode:always' },
    ]);
  }
  kb.push([{ text: "➕ Boshqa majburiy to'lov", callback_data: 'bill_add' }]);

  await sendMessage(chatId, lines.join('\n').trim(), { reply_markup: { inline_keyboard: kb } });
}

async function showSavings(chatId, profile) {
  const snap = await getSnapshot(profile);
  const bal = snap.budget.savingsBalance;
  const goal = Number(profile.savings_goal) || 0;
  const pct = goal > 0 ? Math.min(100, Math.round((bal / goal) * 100)) : 0;

  const lines = [
    "🏦 <b>Jamg'arma (Tejash)</b>",
    '',
    `💰 Yig'ilgan summa: <b>${fmtSum(bal)}</b>`,
    `⚙️ Avto-jamg'arma: har oylik/avansdan <b>${profile.save_percent}%</b>`,
  ];
  if (goal > 0) {
    const filled = Math.min(10, Math.round((pct / 100) * 10));
    lines.push(
      `🎯 Maqsad${profile.savings_goal_name ? ` (${escapeHtml(profile.savings_goal_name)})` : ''}: <b>${fmtSum(goal)}</b> (${pct}%)`,
      '🟩'.repeat(filled) + '⬜'.repeat(10 - filled)
    );
  }
  lines.push('', `<i>Bu davrda jamg'arildi: ${fmtSum(snap.budget.cycleSaved)}</i>`);

  await sendMessage(chatId, lines.join('\n'), {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "➕ Jamg'armaga qo'shish", callback_data: 'sav_add' },
          { text: '↩️ Olish', callback_data: 'sav_withdraw' },
        ],
        [{ text: `📊 Foizni o'zgartirish (${profile.save_percent}%)`, callback_data: 'sav_pct' }],
      ],
    },
  });
}

async function showSettings(chatId, profile) {
  const snap = await getSnapshot(profile);
  const lines = [
    '⚙️ <b>Sozlamalar</b>',
    '',
    `📅 Oylik kuni: <b>${profile.oylik_day}-kun</b>`,
    `📅 Avans kuni: <b>${profile.avans_day}-kun</b>`,
    `🏦 Avto-jamg'arma: <b>${profile.save_percent}%</b>`,
    `🔔 Kunlik eslatma (09:00): <b>${profile.reminders_enabled ? 'Yoqilgan' : "O'chirilgan"}</b>`,
    `👛 Joriy balans: <b>${fmtSum(snap.budget.walletBalance)}</b>`,
    '',
    "<i>Oylik/avans kunlarini va maqsadni Mini App'da ham qulay o'zgartirishingiz mumkin.</i>",
  ];

  await sendMessage(chatId, lines.join('\n'), {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "⚖️ Balansni to'g'irlash", callback_data: 'bal_sync' },
          { text: `📊 Jamg'arma ${profile.save_percent}%`, callback_data: 'sav_pct' },
        ],
        [
          {
            text: profile.reminders_enabled ? "🔕 Eslatmani o'chirish" : '🔔 Eslatmani yoqish',
            callback_data: 'rem_toggle',
          },
        ],
        ...miniAppRow(),
      ],
    },
  });
}

async function showHistory(chatId, profile) {
  const snap = await getSnapshot(profile);
  const list = snap.recentTx.slice(0, 12);
  if (list.length === 0) {
    await sendMessage(chatId, "Hozircha hech qanday amal yo'q.");
    return;
  }
  const lines = ["🧾 <b>Oxirgi amallar</b>", ''];
  for (const t of list) {
    const d = fmtDateUz(t.tx_date);
    if (t.tx_type === 'income') {
      const k = INCOME_KINDS[t.category]?.label || 'Kirim';
      lines.push(`🟢 ${d} · +${fmtSum(t.amount)} (${k}${t.note ? `: ${escapeHtml(t.note)}` : ''})`);
    } else if (t.tx_type === 'expense') {
      const c = CAT_MAP[t.category] || CAT_MAP.other;
      lines.push(`🔴 ${d} · -${fmtSum(t.amount)} (${c.emoji} ${escapeHtml(t.note || c.label)})`);
    } else if (t.tx_type === 'credit_payment') {
      lines.push(`💳 ${d} · -${fmtSum(t.amount)} (${escapeHtml(t.note || 'Kredit')})`);
    } else if (t.tx_type === 'saving_add') {
      lines.push(`🏦 ${d} · ${fmtSum(t.amount)} → jamg'arma`);
    } else if (t.tx_type === 'saving_withdraw') {
      lines.push(`↩️ ${d} · ${fmtSum(t.amount)} ← jamg'armadan`);
    } else if (t.tx_type === 'adjust') {
      const sign = Number(t.amount) >= 0 ? '+' : '';
      lines.push(`⚖️ ${d} · ${sign}${fmtSum(t.amount)} (balans to'g'irlandi)`);
    }
  }
  await sendMessage(chatId, lines.join('\n'));
}

async function sendExpenseResult(chatId, profile, tx) {
  const snap = await getSnapshot(profile);
  const b = snap.budget;
  const c = CAT_MAP[tx.category] || CAT_MAP.other;
  const lines = [
    `✅ <b>Xarajat qo'shildi</b>`,
    `${c.emoji} ${escapeHtml(tx.note || c.label)}: <b>-${fmtSum(tx.amount)}</b>`,
    '',
    b.todayLeft >= 0
      ? `🎯 Bugun yana qoldi: <b>${fmtSum(b.todayLeft)}</b> (limit: ${fmtSum(b.dailyLimit)})`
      : `⚠️ Bugungi limitdan <b>${fmtSum(Math.abs(b.todayLeft))}</b> ga oshdi!`,
    `📅 Ertaga taxminiy limit: <b>${fmtSum(b.tomorrowLimit)}</b>`,
  ];

  const catRow1 = CATEGORIES.slice(0, 4).map((cat) => ({
    text: cat.emoji,
    callback_data: `tx_cat:${tx.id}:${cat.key}`,
  }));
  const catRow2 = [
    ...CATEGORIES.slice(4, 8).map((cat) => ({
      text: cat.emoji,
      callback_data: `tx_cat:${tx.id}:${cat.key}`,
    })),
    { text: '↩️ Bekor', callback_data: `undo_tx:${tx.id}` },
  ];

  await sendMessage(chatId, lines.join('\n'), {
    reply_markup: { inline_keyboard: [catRow1, catRow2] },
  });
}

async function sendIncomeResult(chatId, profile, { tx, savedTx }) {
  const snap = await getSnapshot(profile);
  const b = snap.budget;
  const kInfo = INCOME_KINDS[tx.category] || INCOME_KINDS.oylik;
  const nextLabel = b.cycle.nextKind === 'oylik' ? 'oylik' : 'avans';

  const lines = [
    `${kInfo.emoji} <b>${kInfo.label} qabul qilindi: +${fmtSum(tx.amount)}</b>`,
    '',
  ];
  if (savedTx) {
    lines.push(`🏦 Avto-jamg'arma (${profile.save_percent}%): <b>${fmtSum(savedTx.amount)}</b>`);
  }
  if (b.reservedTotal > 0) {
    lines.push(`🔒 Kredit/to'lov uchun band: <b>${fmtSum(b.reservedTotal)}</b>`);
  } else if (b.upcomingCredit) {
    lines.push(`ℹ️ Keyingi kredit (${fmtDateUz(b.upcomingCredit.nextDue)}): ${fmtSum(b.upcomingCredit.amount)}`);
  }
  if (b.shortfall > 0) {
    lines.push(`🚨 Diqqat: to'lov uchun <b>${fmtSum(b.shortfall)}</b> yetmayapti`);
  }
  lines.push(
    `⏳ Keyingi ${nextLabel}gacha (${fmtDateUz(b.cycle.nextPayday)}): <b>${b.cycle.daysLeft} kun</b>`,
    `🟢 Erkin sarflashga: <b>${fmtSum(Math.max(0, b.currentSpendable))}</b>`,
    '',
    `🎯 <b>Yangi kunlik limit: ${fmtSum(b.dailyLimit)}</b>`,
    `✅ Bugun yana qoldi: <b>${fmtSum(b.todayLeft)}</b>`
  );

  const kb = [];
  if (savedTx) {
    kb.push([{ text: `↩️ Avto-jamg'armani bekor qilish (${fmtSum(savedTx.amount)})`, callback_data: `undo_tx:${savedTx.id}` }]);
  }
  kb.push([{ text: '↩️ Kirimni bekor qilish', callback_data: `undo_tx:${tx.id}` }]);

  await sendMessage(chatId, lines.join('\n'), { reply_markup: { inline_keyboard: kb } });
}

async function handleCallback(cq) {
  const data = cq.data || '';
  const chatId = cq.message?.chat?.id;
  const msgId = cq.message?.message_id;
  if (!chatId) return;

  const profile = await getOrCreateProfile(cq.from);

  if (data === 'cancel_flow') {
    await setBotState(profile.id, null);
    await answerCallbackQuery(cq.id, 'Bekor qilindi');
    await editMessageText(chatId, msgId, 'Bekor qilindi.');
    return;
  }

  if (data.startsWith('inc_pick:')) {
    const kind = data.split(':')[1];
    if (!INCOME_KINDS[kind]) {
      await answerCallbackQuery(cq.id, 'Xato');
      return;
    }
    await setBotState(profile.id, { step: 'await_income', kind });
    await answerCallbackQuery(cq.id);
    await sendMessage(
      chatId,
      `${INCOME_KINDS[kind].emoji} <b>${INCOME_KINDS[kind].label}</b> summasini yuboring:\n<i>Masalan: <code>4500000</code> yoki <code>4.5 mln</code></i>`,
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (data === 'credit_set') {
    await setBotState(profile.id, { step: 'await_credit_amount' });
    await answerCallbackQuery(cq.id);
    await sendMessage(
      chatId,
      "💳 Oylik kredit summasini yuboring (oyning <b>11-kuni</b> yechib olinadi).\n<i>Masalan: <code>1500000</code> yoki o'chirish uchun <code>0</code></i>",
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (data.startsWith('credit_mode:')) {
    const mode = data.split(':')[1];
    if (RESERVE_MODES[mode]) {
      const snap = await getSnapshot(profile);
      const credit = snap.budget.bills.find((b) => b.kind === 'credit');
      if (credit) {
        await upsertPrimaryCredit(profile, {
          title: credit.title,
          amount: credit.amount,
          dueDay: credit.due_day,
          reserveMode: mode,
        });
        await answerCallbackQuery(cq.id, `Saqlandi: ${RESERVE_MODES[mode].label}`);
        await showBills(chatId, profile);
        return;
      }
    }
    await answerCallbackQuery(cq.id, 'Avval kredit kiriting');
    return;
  }

  if (data.startsWith('bill_pay:')) {
    const billId = data.slice('bill_pay:'.length);
    try {
      const { bill } = await payBill(profile, billId);
      const snap = await getSnapshot(profile);
      await answerCallbackQuery(cq.id, "To'lov qayd etildi!");
      await sendMessage(
        chatId,
        `✅ <b>${escapeHtml(bill.title)}</b> to'landi: <b>${fmtSum(bill.amount)}</b>\n\n` +
        `👛 Qolgan balans: <b>${fmtSum(snap.budget.walletBalance)}</b>\n` +
        `🎯 Bugungi limit: <b>${fmtSum(snap.budget.dailyLimit)}</b>`
      );
    } catch (e) {
      await answerCallbackQuery(cq.id, e?.message || 'Xato', true);
    }
    return;
  }

  if (data === 'bill_add') {
    await setBotState(profile.id, { step: 'await_bill' });
    await answerCallbackQuery(cq.id);
    await sendMessage(
      chatId,
      "Majburiy to'lovni shu ko'rinishda yuboring:\n<code>Nomi summa kun</code>\n<i>Masalan: <code>Internet 120000 5</code> yoki <code>Ijara 2.5m 1</code></i>",
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (data === 'sav_add' || data === 'sav_withdraw') {
    await setBotState(profile.id, { step: data === 'sav_add' ? 'await_saving_add' : 'await_saving_withdraw' });
    await answerCallbackQuery(cq.id);
    await sendMessage(
      chatId,
      data === 'sav_add'
        ? "🏦 Jamg'armaga qo'shmoqchi bo'lgan summani yuboring:"
        : "↩️ Jamg'armadan olmoqchi bo'lgan summani yuboring:",
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (data === 'sav_pct') {
    await setBotState(profile.id, { step: 'await_percent' });
    await answerCallbackQuery(cq.id);
    await sendMessage(
      chatId,
      "Har oylik va avansdan necha foiz jamg'armaga ajratilsin? (<code>0</code>–<code>70</code>)",
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (data === 'bal_sync') {
    await setBotState(profile.id, { step: 'await_balance' });
    await answerCallbackQuery(cq.id);
    await sendMessage(
      chatId,
      "👛 Hozir karta va naqd pulingizda jami qancha summa bor?\n<i>Masalan: <code>1850000</code></i>",
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (data === 'rem_toggle') {
    const updated = await updateProfile(profile.id, { reminders_enabled: !profile.reminders_enabled });
    await answerCallbackQuery(cq.id, updated.reminders_enabled ? 'Eslatma yoqildi' : "Eslatma o'chirildi");
    await showSettings(chatId, updated);
    return;
  }

  if (data.startsWith('undo_tx:')) {
    const txId = data.slice('undo_tx:'.length);
    const removed = await deleteTx(profile, txId);
    if (!removed) {
      await answerCallbackQuery(cq.id, 'Topilmadi yoki allaqachon o\'chirilgan', true);
      return;
    }
    const snap = await getSnapshot(profile);
    await answerCallbackQuery(cq.id, 'Bekor qilindi');
    await editMessageText(
      chatId,
      msgId,
      `↩️ Bekor qilindi (${fmtSum(removed.amount)}).\n🎯 Bugungi limit: <b>${fmtSum(snap.budget.dailyLimit)}</b> · Qoldi: <b>${fmtSum(snap.budget.todayLeft)}</b>`
    );
    return;
  }

  if (data.startsWith('tx_cat:')) {
    const [, txId, cat] = data.split(':');
    if (!CAT_MAP[cat]) {
      await answerCallbackQuery(cq.id);
      return;
    }
    const { data: tx } = await supabase
      .from('budget_tx')
      .update({ category: cat })
      .eq('id', txId)
      .eq('profile_id', profile.id)
      .select('id,amount,category,note')
      .maybeSingle();
    if (!tx) {
      await answerCallbackQuery(cq.id, 'Topilmadi');
      return;
    }
    const c = CAT_MAP[cat];
    await answerCallbackQuery(cq.id, `Kategoriya: ${c.label}`);
    const snap = await getSnapshot(profile);
    await editMessageText(
      chatId,
      msgId,
      `✅ <b>Xarajat yangilandi</b>\n${c.emoji} ${escapeHtml(tx.note || c.label)}: <b>-${fmtSum(tx.amount)}</b>\n\n` +
      (snap.budget.todayLeft >= 0
        ? `🎯 Bugun yana qoldi: <b>${fmtSum(snap.budget.todayLeft)}</b>`
        : `⚠️ Limitdan <b>${fmtSum(Math.abs(snap.budget.todayLeft))}</b> ga oshdi!`)
    );
    return;
  }

  if (data.startsWith('q_exp:')) {
    const [, amtStr, cat] = data.split(':');
    const amount = Number(amtStr);
    if (!Number.isFinite(amount) || amount <= 0) {
      await answerCallbackQuery(cq.id, 'Xato');
      return;
    }
    const tx = await recordExpense(profile, { amount, category: cat });
    await answerCallbackQuery(cq.id, 'Saqlandi!');
    await editMessageText(chatId, msgId, `✅ Xarajat saqlandi: <b>${fmtSum(amount)}</b>`);
    await sendExpenseResult(chatId, profile, tx);
    return;
  }

  if (data.startsWith('q_inc:')) {
    const [, amtStr, kind] = data.split(':');
    const amount = Number(amtStr);
    if (!Number.isFinite(amount) || amount <= 0) {
      await answerCallbackQuery(cq.id, 'Xato');
      return;
    }
    const res = await recordIncome(profile, { amount, kind });
    await answerCallbackQuery(cq.id, 'Kirim saqlandi!');
    await editMessageText(chatId, msgId, `💰 Kirim saqlandi: <b>${fmtSum(amount)}</b>`);
    await sendIncomeResult(chatId, profile, res);
    return;
  }

  await answerCallbackQuery(cq.id);
}

async function handleMessage(msg) {
  const chatId = msg.chat?.id;
  const text = (msg.text || '').trim();
  if (!chatId || !text) return;

  const profile = await getOrCreateProfile(msg.from);
  const cmd = text.split(/\s+/)[0].toLowerCase().replace(/@\w+$/, '');

  // Bekor qilish / chiqish
  if (cmd === '/bekor') {
    if (profile.bot_state) {
      await setBotState(profile.id, null);
      await sendMessage(chatId, 'Jarayon bekor qilindi.', { reply_markup: MAIN_KB });
      return;
    }
    const removed = await undoLastTx(profile);
    if (!removed) {
      await sendMessage(chatId, "Bekor qiladigan amal yo'q.", { reply_markup: MAIN_KB });
      return;
    }
    const snap = await getSnapshot(profile);
    await sendMessage(
      chatId,
      `↩️ Oxirgi amal bekor qilindi (<b>${fmtSum(removed.amount)}</b>).\n🎯 Bugungi limit: <b>${fmtSum(snap.budget.dailyLimit)}</b> · Qoldi: <b>${fmtSum(snap.budget.todayLeft)}</b>`,
      { reply_markup: MAIN_KB }
    );
    return;
  }

  // Buyruqlar yoki asosiy menyu tugmalari (har qanday bot_state'ni tozalaydi)
  const menuMatch =
    cmd === '/start' || cmd === '/holat' || cmd === '/bugun' || cmd === '/kirim' ||
    cmd === '/chiqim' || cmd === '/kredit' || cmd === '/jamgarma' || cmd === '/majburiy' ||
    cmd === '/balans' || cmd === '/tarix' || cmd === '/sozlamalar' || cmd === '/yordam' ||
    text === '📊 Bugungi holat' || text === '➖ Xarajat' || text === '💰 Pul tushdi' ||
    text === '💳 Kredit' || text === "🏦 Jamg'arma" || text === '⚙️ Sozlamalar';

  if (menuMatch && profile.bot_state) {
    await setBotState(profile.id, null);
  }

  if (cmd === '/start') {
    const snap = await getSnapshot(profile);
    const hasData = snap.recentTx.length > 0 || snap.budget.bills.length > 0;
    const greeting = [
      `Assalomu alaykum, <b>${escapeHtml(profile.first_name || "do'st")}</b>! 👋`,
      '',
      "Men <b>REJA</b> — oylik va avansingizni reja bilan ishlatish, <b>11-kun kreditini</b> oldindan band qilish va pul tejash botiman.",
      '',
      hasData
        ? formatDailySummary(snap.budget, profile)
        : `📅 Oylik: <b>${profile.oylik_day}-kun</b> · Avans: <b>${profile.avans_day}-kun</b> · Avto-jamg'arma: <b>${profile.save_percent}%</b>\n\nBoshlash uchun kreditingizni (11-kun) va qo'lingizdagi pulni kiriting:`,
    ].join('\n');

    await sendMessage(chatId, greeting, { reply_markup: MAIN_KB });
    await sendMessage(chatId, 'Tez boshqaruv:', {
      reply_markup: {
        inline_keyboard: [
          ...miniAppRow(),
          [
            { text: '💰 Pul tushdi', callback_data: 'inc_pick:oylik' },
            { text: '💳 Kredit (11-kun)', callback_data: 'credit_set' },
          ],
        ],
      },
    });
    return;
  }

  if (cmd === '/holat' || cmd === '/bugun' || text === '📊 Bugungi holat') {
    const snap = await getSnapshot(profile);
    await sendMessage(chatId, formatDailySummary(snap.budget, profile), {
      reply_markup: { inline_keyboard: miniAppRow() },
    });
    return;
  }

  if (cmd === '/kirim' || text === '💰 Pul tushdi') {
    await sendMessage(chatId, 'Qanday pul tushdi?', { reply_markup: incomePickerMarkup() });
    return;
  }

  if (cmd === '/chiqim' || text === '➖ Xarajat') {
    await setBotState(profile.id, { step: 'await_expense' });
    await sendMessage(
      chatId,
      "Xarajatni yuboring:\n<i>Masalan: <code>45000 tushlik</code>, <code>30k taksi</code>, <code>120 000 bozor</code></i>",
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (cmd === '/kredit' || cmd === '/majburiy' || text === '💳 Kredit') {
    await showBills(chatId, profile);
    return;
  }

  if (cmd === '/jamgarma' || text === "🏦 Jamg'arma") {
    await showSavings(chatId, profile);
    return;
  }

  if (cmd === '/balans') {
    await setBotState(profile.id, { step: 'await_balance' });
    await sendMessage(
      chatId,
      "👛 Hozir karta va naqd pulingizda jami qancha bor?\n<i>Masalan: <code>1850000</code></i>",
      { reply_markup: cancelMarkup() }
    );
    return;
  }

  if (cmd === '/tarix') {
    await showHistory(chatId, profile);
    return;
  }

  if (cmd === '/sozlamalar' || text === '⚙️ Sozlamalar') {
    await showSettings(chatId, profile);
    return;
  }

  if (cmd === '/yordam') {
    await sendMessage(chatId, helpText(profile), { reply_markup: MAIN_KB });
    return;
  }

  // Ko'p bosqichli jarayonlar (bot_state)
  const st = profile.bot_state;
  if (st?.step === 'await_income') {
    const parsed = parseQuickEntry(text);
    const amount = parsed?.amount || parseAmountToken(text);
    if (!amount) {
      await sendMessage(chatId, "Summani tushunmadim. Masalan: <code>4500000</code> yoki <code>4.5 mln</code>", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    await setBotState(profile.id, null);
    const res = await recordIncome(profile, { amount, kind: st.kind || 'oylik', note: parsed?.note || '' });
    if (!profile.onboarded) await updateProfile(profile.id, { onboarded: true });
    await sendIncomeResult(chatId, profile, res);
    return;
  }

  if (st?.step === 'await_expense') {
    const parsed = parseQuickEntry(text);
    if (!parsed) {
      await sendMessage(chatId, "Masalan: <code>45000 tushlik</code> yoki <code>35k taksi</code>", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    await setBotState(profile.id, null);
    const tx = await recordExpense(profile, { amount: parsed.amount, note: parsed.note });
    await sendExpenseResult(chatId, profile, tx);
    return;
  }

  if (st?.step === 'await_credit_amount') {
    const trimmed = text.trim();
    const isZero = /^0+$/.test(trimmed);
    const amount = isZero ? 0 : parseAmountToken(trimmed);
    if (amount === null) {
      await sendMessage(chatId, "Summani yuboring. Masalan: <code>1500000</code> (o'chirish uchun <code>0</code>)", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    await setBotState(profile.id, null);
    await upsertPrimaryCredit(profile, { amount, dueDay: 11, reserveMode: 'cycle', title: 'Kredit' });
    if (!profile.onboarded) await updateProfile(profile.id, { onboarded: true });
    const snap = await getSnapshot(profile);
    await sendMessage(
      chatId,
      amount > 0
        ? `✅ Kredit saqlandi: <b>${fmtSum(amount)}</b> (har oyning <b>11-kuni</b>).\n🎯 Bugungi limit: <b>${fmtSum(snap.budget.dailyLimit)}</b>`
        : "✅ Kredit o'chirildi.",
      { reply_markup: MAIN_KB }
    );
    await showBills(chatId, profile);
    return;
  }

  if (st?.step === 'await_bill') {
    // Format: "Internet 120000 5"
    const m = /^(.+?)\s+(\d[\d.,]*(?:\s*(?:mln|m|ming|k))?)\s+(\d{1,2})$/i.exec(text);
    if (!m) {
      await sendMessage(chatId, "Format: <code>Nomi summa kun</code>\n<i>Masalan: <code>Internet 120000 5</code></i>", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    const title = m[1].trim().slice(0, 80);
    const amount = parseAmountToken(m[2]);
    const dueDay = Number(m[3]);
    if (!title || !amount || !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
      await sendMessage(chatId, "Ma'lumot noto'g'ri. Masalan: <code>Internet 120000 5</code>", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    await setBotState(profile.id, null);
    await supabase.from('budget_bills').insert({
      profile_id: profile.id,
      title,
      amount,
      due_day: dueDay,
      kind: 'bill',
      reserve_mode: 'cycle',
    });
    const snap = await getSnapshot(profile);
    await sendMessage(
      chatId,
      `✅ Qo'shildi: <b>${escapeHtml(title)}</b> — ${fmtSum(amount)} (har oy ${dueDay}-kun).\n🎯 Bugungi limit: <b>${fmtSum(snap.budget.dailyLimit)}</b>`,
      { reply_markup: MAIN_KB }
    );
    return;
  }

  if (st?.step === 'await_saving_add' || st?.step === 'await_saving_withdraw') {
    const amount = parseAmountToken(text);
    if (!amount) {
      await sendMessage(chatId, "Summani to'g'ri kiriting. Masalan: <code>200000</code>", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    await setBotState(profile.id, null);
    try {
      await moveSaving(profile, {
        amount,
        direction: st.step === 'await_saving_withdraw' ? 'withdraw' : 'add',
      });
      const snap = await getSnapshot(profile);
      await sendMessage(
        chatId,
        `✅ Bajarildi!\n🏦 Jamg'arma: <b>${fmtSum(snap.budget.savingsBalance)}</b>\n🎯 Bugungi limit: <b>${fmtSum(snap.budget.dailyLimit)}</b>`,
        { reply_markup: MAIN_KB }
      );
    } catch (e) {
      await sendMessage(chatId, `⚠️ ${escapeHtml(e?.message || 'Xato')}`, { reply_markup: MAIN_KB });
    }
    return;
  }

  if (st?.step === 'await_percent') {
    const p = Number(text.replace('%', '').trim());
    if (!Number.isInteger(p) || p < 0 || p > 70) {
      await sendMessage(chatId, "0 dan 70 gacha butun son kiriting. Masalan: <code>10</code>", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    await setBotState(profile.id, null);
    await updateProfile(profile.id, { save_percent: p });
    await sendMessage(chatId, `✅ Avto-jamg'arma <b>${p}%</b> qilib belgilandi.`, { reply_markup: MAIN_KB });
    return;
  }

  if (st?.step === 'await_balance') {
    const isZero = /^0+$/.test(text.trim());
    const target = isZero ? 0 : parseAmountToken(text);
    if (target === null) {
      await sendMessage(chatId, "Balansni raqam bilan yuboring. Masalan: <code>1850000</code>", {
        reply_markup: cancelMarkup(),
      });
      return;
    }
    await setBotState(profile.id, null);
    await adjustBalance(profile, target);
    if (!profile.onboarded) await updateProfile(profile.id, { onboarded: true });
    const snap = await getSnapshot(profile);
    await sendMessage(chatId, `✅ Balans yangilandi!\n\n${formatDailySummary(snap.budget, profile)}`, {
      reply_markup: MAIN_KB,
    });
    return;
  }

  // Bo'sh holatda tez kiritish: "45000 tushlik" -> xarajat; "50000" -> tanlash
  const quick = parseQuickEntry(text);
  if (quick) {
    if (quick.note) {
      const tx = await recordExpense(profile, { amount: quick.amount, note: quick.note });
      await sendExpenseResult(chatId, profile, tx);
      return;
    }
    await sendMessage(
      chatId,
      `<b>${fmtSum(quick.amount)}</b> — nima sifatida saqlay?`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              { text: '🍽 Ovqat', callback_data: `q_exp:${quick.amount}:food` },
              { text: '🚕 Transport', callback_data: `q_exp:${quick.amount}:transport` },
            ],
            [
              { text: "🛒 Ro'zg'or", callback_data: `q_exp:${quick.amount}:home` },
              { text: "📦 Boshqa", callback_data: `q_exp:${quick.amount}:other` },
            ],
            [
              { text: '💵 Oylik (+)', callback_data: `q_inc:${quick.amount}:oylik` },
              { text: '💸 Avans (+)', callback_data: `q_inc:${quick.amount}:avans` },
            ],
          ],
        },
      }
    );
    return;
  }

  await sendMessage(chatId, "Tushunmadim 😊\nXarajat uchun <code>45000 tushlik</code> deb yozing yoki /yordam buyrug'ini bosing.", {
    reply_markup: MAIN_KB,
  });
}

export async function POST(req) {
  if (
    !process.env.WEBHOOK_SECRET ||
    req.headers.get('x-telegram-bot-api-secret-token') !== process.env.WEBHOOK_SECRET
  ) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = await req.json().catch(() => null);
  if (!update) return NextResponse.json({ ok: true });

  try {
    if (update.callback_query) {
      await handleCallback(update.callback_query);
    } else if (update.message) {
      await handleMessage(update.message);
    }
  } catch (e) {
    console.error('BOT_UPDATE_ERROR', e?.message || e);
  }

  return NextResponse.json({ ok: true });
}
