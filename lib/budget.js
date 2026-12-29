// Asia/Tashkent (UTC+5, yozgi vaqt yo'q)
const TZ_OFFSET_MS = 5 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

export const CATEGORIES = [
  { key: 'food', label: 'Ovqat', emoji: '🍽', words: ['ovqat', 'tushlik', 'nonushta', 'kechki', 'non', 'osh', 'kafe', 'choy', 'qahva', 'coffee', 'somsa', 'shashlik', 'suv', 'ichimlik', 'fastfood', 'burger', 'pizza', 'kfc', 'lagmon', 'lavash'] },
  { key: 'transport', label: 'Transport', emoji: '🚕', words: ['taksi', 'taxi', 'yandex', 'metro', 'avtobus', 'benzin', 'gaz', 'metan', 'yo\'l', 'yol', 'kira', 'probka', 'moy', 'zapchast', 'shina', 'avto', 'mashina'] },
  { key: 'home', label: "Ro'zg'or", emoji: '🛒', words: ['bozor', 'market', 'korzinka', 'havas', 'makro', 'supermarket', 'mahsulot', 'meva', 'sabzavot', 'gosht', 'go\'sht', 'sut', 'un', 'yog', 'yog\'', 'uy', 'ro\'zg\'or', 'rozgor', 'sovun', 'poroshok'] },
  { key: 'bills', label: "To'lovlar", emoji: '💡', words: ['internet', 'wifi', 'telefon', 'aloqa', 'beeline', 'ucell', 'uzmobile', 'mobiuz', 'svet', 'elektr', 'kommunal', 'ijara', 'kvartira', 'suv', 'isitish', 'obuna', 'click', 'payme'] },
  { key: 'clothes', label: 'Kiyim', emoji: '👕', words: ['kiyim', 'koylak', 'ko\'ylak', 'shim', 'oyoq', 'krossovka', 'tufli', 'kurtka', 'futbolka', 'sartarosh', 'barber', 'kosmetika', 'parfum'] },
  { key: 'health', label: "Sog'liq", emoji: '💊', words: ['dori', 'apteka', 'doktor', 'shifokor', 'klinika', 'tish', 'analiz', 'sport', 'zal', 'fitnes', 'stomatolog'] },
  { key: 'fun', label: "Ko'ngilochar", emoji: '🎯', words: ['kino', 'oyin', 'o\'yin', 'pubg', 'uc', 'sovga', 'sovg\'a', 'bayram', 'tug\'ilgan', 'sayohat', 'dam', 'do\'st', 'choyxona'] },
  { key: 'other', label: 'Boshqa', emoji: '📦', words: [] },
];

export const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

export const INCOME_KINDS = {
  oylik: { label: 'Oylik', emoji: '💵' },
  avans: { label: 'Avans', emoji: '💸' },
  extra: { label: "Qo'shimcha kirim", emoji: '➕' },
};

export const RESERVE_MODES = {
  cycle: { label: 'Oylikdan', desc: "To'lov kuni tushgan davrda to'liq ajratiladi" },
  split: { label: '50/50', desc: "Oldingi davrda yarmi, o'z davrida qolgani ajratiladi" },
  always: { label: 'Doim band', desc: "To'lanmaguncha to'liq summa ajratib turiladi" },
};

export const MONTHS_UZ = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

export function fmtSum(n) {
  const num = Math.round(Number(n) || 0);
  const abs = Math.abs(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${num < 0 ? '-' : ''}${abs} so'm`;
}

export function fmtShort(n) {
  const num = Math.round(Number(n) || 0);
  const abs = Math.abs(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${num < 0 ? '-' : ''}${abs}`;
}

export function fmtDateUz(ymd) {
  const { m, d } = parseYMD(ymd);
  return `${d}-${MONTHS_UZ[m - 1]}`;
}

export function getTashkentToday(now = new Date()) {
  const t = new Date(now.getTime() + TZ_OFFSET_MS);
  const y = t.getUTCFullYear();
  const m = t.getUTCMonth() + 1;
  const d = t.getUTCDate();
  return toYMD(y, m, d);
}

export function toYMD(y, m, d) {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseYMD(ymd) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  return { y, m, d };
}

export function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function clampDate(y, m, day) {
  let yy = y;
  let mm = m;
  while (mm < 1) { mm += 12; yy -= 1; }
  while (mm > 12) { mm -= 12; yy += 1; }
  const dd = Math.min(Math.max(1, Number(day) || 1), daysInMonth(yy, mm));
  return toYMD(yy, mm, dd);
}

export function ymOf(ymd) {
  return String(ymd).slice(0, 7);
}

export function ymdToUtcMs(ymd) {
  const { y, m, d } = parseYMD(ymd);
  return Date.UTC(y, m - 1, d);
}

export function diffDays(aYmd, bYmd) {
  return Math.round((ymdToUtcMs(aYmd) - ymdToUtcMs(bYmd)) / DAY_MS);
}

export function addDays(ymd, n) {
  const t = new Date(ymdToUtcMs(ymd) + n * DAY_MS);
  return toYMD(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/**
 * Oylik (masalan 10-kun) va avans (masalan 25-kun) orasidagi joriy hamda keyingi davrni topadi.
 */
export function getPayCycle(todayYmd, oylikDay = 10, avansDay = 25) {
  const { y, m } = parseYMD(todayYmd);
  const events = [];
  for (const offset of [-1, 0, 1, 2]) {
    const oDate = clampDate(y, m + offset, oylikDay);
    const aDate = clampDate(y, m + offset, avansDay);
    events.push({ date: oDate, kind: 'oylik' });
    if (aDate !== oDate) events.push({ date: aDate, kind: 'avans' });
  }
  events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  let startIdx = 0;
  for (let i = 0; i < events.length; i++) {
    if (events[i].date <= todayYmd) startIdx = i;
  }

  const cur = events[startIdx];
  const next = events[startIdx + 1] || { date: addDays(todayYmd, 15), kind: 'oylik' };
  const afterNext = events[startIdx + 2] || { date: addDays(next.date, 15), kind: 'avans' };
  const totalDays = Math.max(1, diffDays(next.date, cur.date));
  const daysLeft = Math.max(1, diffDays(next.date, todayYmd));

  return {
    kind: cur.kind,
    start: cur.date,
    nextPayday: next.date,
    nextKind: next.kind,
    afterNextPayday: afterNext.date,
    totalDays,
    daysLeft,
  };
}

/**
 * Kredit / majburiy to'lovning navbatdagi to'lanmagan sanasini aniqlaydi.
 */
export function getBillStatus(bill, todayYmd, cycle) {
  const { y, m } = parseYMD(todayYmd);
  const dPrev = clampDate(y, m - 1, bill.due_day);
  const dThis = clampDate(y, m, bill.due_day);
  const dNext = clampDate(y, m + 1, bill.due_day);
  const dAfter = clampDate(y, m + 2, bill.due_day);
  const paid = bill.last_paid_month || '';

  const candidates = [dPrev, dThis, dNext, dAfter].filter((d) => ymOf(d) !== paid);
  let nextDue = dNext;
  for (const d of candidates) {
    // Joriy davr ichida muddati o'tgan (to'lanmagan) to'lov ham hisobga olinadi
    if (d >= cycle.start || d >= todayYmd) {
      nextDue = d;
      break;
    }
  }

  const dueMonth = ymOf(nextDue);
  const daysUntil = diffDays(nextDue, todayYmd);
  const inCurrentCycle = nextDue >= cycle.start && nextDue < cycle.nextPayday;
  const inNextCycle = nextDue >= cycle.nextPayday && nextDue < cycle.afterNextPayday;
  const isPaidThisMonth = paid === ymOf(dThis);

  let reserved = 0;
  if (bill.is_active) {
    if (inCurrentCycle) {
      reserved = Number(bill.amount);
    } else if (bill.reserve_mode === 'always') {
      reserved = Number(bill.amount);
    } else if (bill.reserve_mode === 'split' && inNextCycle) {
      reserved = Math.ceil(Number(bill.amount) / 2);
    }
  }

  return {
    ...bill,
    amount: Number(bill.amount),
    nextDue,
    dueMonth,
    daysUntil,
    inCurrentCycle,
    inNextCycle,
    overdue: daysUntil < 0,
    isDueToday: daysUntil === 0,
    isPaidThisMonth,
    reserved,
  };
}

/**
 * Balans, kredit zaxirasi, bugungi limit va kategoriya tahlilini hisoblaydi.
 */
export function computeBudget({ profile, bills = [], transactions = [], todayYmd = getTashkentToday() }) {
  const cycle = getPayCycle(todayYmd, profile.oylik_day, profile.avans_day);

  let walletBalance = 0;
  let savingsBalance = 0;
  let todayExpense = 0;
  let todayIncome = 0;
  let cycleIncome = 0;
  let cycleExpense = 0;
  let cycleCreditPaid = 0;
  let cycleSaved = 0;
  const catTotals = {};

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    const d = tx.tx_date;
    const inCycle = d >= cycle.start && d <= todayYmd;

    if (tx.tx_type === 'income') {
      walletBalance += amt;
      if (d === todayYmd) todayIncome += amt;
      if (inCycle) cycleIncome += amt;
    } else if (tx.tx_type === 'expense') {
      walletBalance -= amt;
      if (d === todayYmd) todayExpense += amt;
      if (inCycle) {
        cycleExpense += amt;
        const cat = CAT_MAP[tx.category] ? tx.category : 'other';
        catTotals[cat] = (catTotals[cat] || 0) + amt;
      }
    } else if (tx.tx_type === 'credit_payment') {
      walletBalance -= amt;
      if (inCycle) cycleCreditPaid += amt;
    } else if (tx.tx_type === 'saving_add') {
      walletBalance -= amt;
      savingsBalance += amt;
      if (inCycle) cycleSaved += amt;
    } else if (tx.tx_type === 'saving_withdraw') {
      walletBalance += amt;
      savingsBalance -= amt;
      if (inCycle) cycleSaved -= amt;
    } else if (tx.tx_type === 'adjust') {
      walletBalance += amt;
    }
  }

  if (savingsBalance < 0) savingsBalance = 0;

  const billStatuses = bills
    .filter((b) => b.is_active)
    .map((b) => getBillStatus(b, todayYmd, cycle))
    .sort((a, b) => a.daysUntil - b.daysUntil);

  const reservedTotal = billStatuses.reduce((s, b) => s + b.reserved, 0);
  const currentSpendable = walletBalance - reservedTotal;
  const startOfDaySpendable = currentSpendable + todayExpense;

  const dailyLimit = Math.max(0, Math.floor(Math.max(0, startOfDaySpendable) / cycle.daysLeft));
  const todayLeft = dailyLimit - todayExpense;
  const tomorrowLimit = cycle.daysLeft > 1
    ? Math.max(0, Math.floor(Math.max(0, currentSpendable) / (cycle.daysLeft - 1)))
    : Math.max(0, currentSpendable);

  const shortfall = walletBalance < reservedTotal ? reservedTotal - walletBalance : 0;

  const categories = Object.entries(catTotals)
    .map(([key, total]) => ({
      key,
      label: CAT_MAP[key]?.label || 'Boshqa',
      emoji: CAT_MAP[key]?.emoji || '📦',
      total,
      pct: cycleExpense > 0 ? Math.round((total / cycleExpense) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const upcomingCredit = billStatuses.find((b) => b.kind === 'credit') || null;
  const urgentBills = billStatuses.filter((b) => b.daysUntil <= 5);

  // Sarflash tezligi bo'yicha taxminiy tugash kuni
  const elapsedDays = Math.max(1, diffDays(todayYmd, cycle.start) + 1);
  const avgDailySpend = cycleExpense > 0 ? Math.round(cycleExpense / elapsedDays) : 0;
  const estDaysLeftAtRate = avgDailySpend > 0 && currentSpendable > 0
    ? Math.floor(currentSpendable / avgDailySpend)
    : null;

  return {
    today: todayYmd,
    cycle,
    walletBalance,
    savingsBalance,
    reservedTotal,
    shortfall,
    currentSpendable,
    dailyLimit,
    todayExpense,
    todayIncome,
    todayLeft,
    tomorrowLimit,
    cycleIncome,
    cycleExpense,
    cycleCreditPaid,
    cycleSaved,
    avgDailySpend,
    estDaysLeftAtRate,
    categories,
    bills: billStatuses,
    upcomingCredit,
    urgentBills,
  };
}

/**
 * O'zbekcha qisqartmalar bilan summa o'qiydi: "45000", "45 000", "45k", "45 ming", "1.5m", "2 mln"
 */
export function parseAmountToken(raw) {
  if (!raw) return null;
  const s = String(raw).toLowerCase().trim();
  const unitMatch = /^(\d[\d\s.,]*?)\s*(mln|m|ming|k)?$/i.exec(s);
  if (!unitMatch) return null;

  let numStr = unitMatch[1].trim();
  const unit = unitMatch[2] ? unitMatch[2].toLowerCase() : '';

  if (/^\d{1,3}(?:[ .,]\d{3})+$/.test(numStr)) {
    numStr = numStr.replace(/[ .,]/g, '');
  } else {
    numStr = numStr.replace(/\s+/g, '').replace(',', '.');
  }

  let num = Number(numStr);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (unit === 'k' || unit === 'ming') num *= 1000;
  else if (unit === 'm' || unit === 'mln') num *= 1000000;

  const res = Math.round(num);
  return Number.isFinite(res) && res > 0 && res <= 1_000_000_000_000 ? res : null;
}

/**
 * Chat matnidan summa va izohni ajratadi:
 * "45000 tushlik", "35k taksi", "120 000 bozor", "tushlik 45000", "50 ming non", "1.5m telefon"
 */
export function parseQuickEntry(text) {
  const s = String(text || '').trim();
  if (!s) return null;

  const amtRe = '(\\d{1,3}(?:[ .,]\\d{3})+|\\d+(?:[.,]\\d+)?)(?:\\s*(mln|m|ming|k)\\b)?';

  // Boshida summa: "45 000 tushlik", "50 ming non", "35k taksi", "1.5m telefon"
  let m = new RegExp(`^${amtRe}(?:\\s+([\\s\\S]*))?$`, 'i').exec(s);
  if (m) {
    const amount = parseAmountToken(`${m[1]}${m[2] ? ' ' + m[2] : ''}`);
    if (amount) return { amount, note: (m[3] || '').trim().slice(0, 120) };
  }

  // Oxirida summa: "tushlik 45000", "bozor 120 000", "taksi 25k"
  m = new RegExp(`^([\\s\\S]+?)\\s+${amtRe}$`, 'i').exec(s);
  if (m) {
    const amount = parseAmountToken(`${m[2]}${m[3] ? ' ' + m[3] : ''}`);
    if (amount) return { amount, note: m[1].trim().slice(0, 120) };
  }

  return null;
}

export function guessCategory(note) {
  const low = String(note || '').toLowerCase();
  if (!low) return 'other';
  for (const cat of CATEGORIES) {
    if (cat.words.some((w) => low.includes(w))) return cat.key;
  }
  return 'other';
}

export function progressBar(used, limit, width = 10) {
  if (limit <= 0) return used > 0 ? '🟥'.repeat(width) : '⬜'.repeat(width);
  const ratio = used / limit;
  const filled = Math.min(width, Math.max(0, Math.round(ratio * width)));
  const fillChar = ratio > 1 ? '🟥' : ratio > 0.8 ? '🟨' : '🟩';
  return fillChar.repeat(filled) + '⬜'.repeat(Math.max(0, width - filled));
}

export function formatDailySummary(b, profile) {
  const cLabel = b.cycle.nextKind === 'oylik' ? 'Oylik' : 'Avans';
  const lines = [
    `📊 <b>Bugungi holat</b> (${fmtDateUz(b.today)})`,
    '',
    `🎯 Bugungi limit: <b>${fmtSum(b.dailyLimit)}</b>`,
    `💸 Sarflandi: <b>${fmtSum(b.todayExpense)}</b>`,
    b.todayLeft >= 0
      ? `✅ Bugun qoldi: <b>${fmtSum(b.todayLeft)}</b>`
      : `⚠️ Limitdan oshdi: <b>${fmtSum(Math.abs(b.todayLeft))}</b>`,
    progressBar(b.todayExpense, b.dailyLimit),
    '',
    `📅 Ertaga taxminiy limit: <b>${fmtSum(b.tomorrowLimit)}</b>`,
    `⏳ Keyingi ${cLabel.toLowerCase()} (${fmtDateUz(b.cycle.nextPayday)}): <b>${b.cycle.daysLeft} kun</b>`,
    '',
    `👛 Qo'ldagi balans: <b>${fmtSum(b.walletBalance)}</b>`,
  ];

  if (b.reservedTotal > 0) {
    lines.push(`🔒 Kredit/to'lov uchun band: <b>${fmtSum(b.reservedTotal)}</b>`);
  }
  if (b.shortfall > 0) {
    lines.push(`🚨 Diqqat! To'lov uchun <b>${fmtSum(b.shortfall)}</b> yetmayapti`);
  }
  lines.push(`🟢 Erkin sarflashga: <b>${fmtSum(Math.max(0, b.currentSpendable))}</b>`);
  lines.push(`🏦 Jamg'arma: <b>${fmtSum(b.savingsBalance)}</b>` +
    (profile.savings_goal > 0
      ? ` (${Math.min(100, Math.round((b.savingsBalance / profile.savings_goal) * 100))}%)`
      : ''));

  if (b.urgentBills.length > 0) {
    lines.push('');
    for (const bill of b.urgentBills) {
      const when = bill.overdue
        ? `${Math.abs(bill.daysUntil)} kun o'tgan`
        : bill.isDueToday
          ? 'BUGUN'
          : `${bill.daysUntil} kundan keyin`;
      lines.push(`💳 <b>${escapeHtml(bill.title)}</b>: ${fmtSum(bill.amount)} — ${when} (${fmtDateUz(bill.nextDue)})`);
    }
  } else if (b.upcomingCredit) {
    lines.push(`ℹ️ Keyingi kredit (${fmtDateUz(b.upcomingCredit.nextDue)}): ${fmtSum(b.upcomingCredit.amount)}`);
  }

  return lines.join('\n');
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
