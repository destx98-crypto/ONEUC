// Asia/Tashkent (UTC+5, yozgi vaqt yo'q)
const TZ_OFFSET_MS = 5 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

export const CATEGORIES = [
  { key: 'food', label: 'Ovqat', emoji: '🍽', color: '#E5484D', words: ['ovqat', 'tushlik', 'nonushta', 'kechki', 'non', 'osh', 'kafe', 'choy', 'qahva', 'coffee', 'somsa', 'shashlik', 'suv', 'ichimlik', 'fastfood', 'burger', 'pizza', 'kfc', 'lagmon', 'lavash'] },
  { key: 'transport', label: 'Transport', emoji: '🚕', color: '#2563EB', words: ['taksi', 'taxi', 'yandex', 'metro', 'avtobus', 'benzin', 'gaz', 'metan', 'yo\'l', 'yol', 'kira', 'probka', 'moy', 'zapchast', 'shina', 'avto', 'mashina'] },
  { key: 'home', label: "Ro'zg'or", emoji: '🛒', color: '#0D9488', words: ['bozor', 'market', 'korzinka', 'havas', 'makro', 'supermarket', 'mahsulot', 'meva', 'sabzavot', 'gosht', 'go\'sht', 'sut', 'un', 'yog', 'yog\'', 'uy', 'ro\'zg\'or', 'rozgor', 'sovun', 'poroshok'] },
  { key: 'bills', label: "To'lovlar", emoji: '💡', color: '#D97706', words: ['internet', 'wifi', 'telefon', 'aloqa', 'beeline', 'ucell', 'uzmobile', 'mobiuz', 'svet', 'elektr', 'kommunal', 'ijara', 'kvartira', 'suv', 'isitish', 'obuna', 'click', 'payme'] },
  { key: 'clothes', label: 'Kiyim', emoji: '👕', color: '#6366F1', words: ['kiyim', 'koylak', 'ko\'ylak', 'shim', 'oyoq', 'krossovka', 'tufli', 'kurtka', 'futbolka', 'sartarosh', 'barber', 'kosmetika', 'parfum'] },
  { key: 'health', label: "Sog'liq", emoji: '💊', color: '#EC4899', words: ['dori', 'apteka', 'doktor', 'shifokor', 'klinika', 'tish', 'analiz', 'sport', 'zal', 'fitnes', 'stomatolog'] },
  { key: 'fun', label: "Ko'ngilochar", emoji: '🎯', color: '#8B5CF6', words: ['kino', 'oyin', 'o\'yin', 'pubg', 'uc', 'sovga', 'sovg\'a', 'bayram', 'tug\'ilgan', 'sayohat', 'dam', 'do\'st', 'choyxona'] },
  { key: 'other', label: 'Boshqa', emoji: '📦', color: '#64748B', words: [] },
];

export const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

export const STAT_COLORS = {
  expense: '#E03E3E', // qizil - xarajat
  saved: '#16A34A',   // yashil - yig'ilgan summa
  credit: '#EAB308',  // sariq - kredit
};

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

function capFirst(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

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

/**
 * Input maydonida raqamlarni orasi ochilgan holda formatlaydi: "50000" -> "50 000"
 */
export function fmtInputAmount(raw) {
  if (raw === null || raw === undefined) return '';
  let digits = String(raw).replace(/[^\d]/g, '');
  if (!digits) return '';
  digits = digits.replace(/^0+(?=\d)/, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function fmtMonthUz(ym) {
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return String(ym || '');
  return `${capFirst(MONTHS_UZ[m - 1])} ${y}`;
}

export function fmtMonthShortUz(ym) {
  const [, m] = String(ym || '').split('-').map(Number);
  if (!m || m < 1 || m > 12) return String(ym || '');
  return capFirst(MONTHS_UZ[m - 1]);
}

/**
 * Eng katta qoldiq usuli (largest remainder) bilan foizlar yig'indisini aynan 100 ga tenglashtiradi.
 */
export function roundPercents(values) {
  const nums = values.map((v) => Math.max(0, Number(v) || 0));
  const total = nums.reduce((s, v) => s + v, 0);
  if (total <= 0) return nums.map(() => 0);

  const exact = nums.map((v) => (v / total) * 100);
  const floors = exact.map((e) => Math.floor(e));
  let remainder = 100 - floors.reduce((s, f) => s + f, 0);

  const order = exact
    .map((e, i) => ({ i, frac: e - floors[i], val: nums[i] }))
    .filter((x) => x.val > 0)
    .sort((a, b) => b.frac - a.frac || b.val - a.val);

  for (let k = 0; k < order.length && remainder > 0; k++) {
    floors[order[k].i] += 1;
    remainder -= 1;
  }
  return floors;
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

export function isValidYMD(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return false;
  const { y, m, d } = parseYMD(ymd);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  return d <= daysInMonth(y, m);
}

export function addMonths(ymd, months) {
  const { y, m, d } = parseYMD(ymd);
  const n = Math.max(1, Math.round(Number(months) || 1));
  return clampDate(y, m + n, d);
}

export function fmtDateUzFull(ymd, refYmd = '') {
  if (!isValidYMD(ymd)) return '';
  const { y, m, d } = parseYMD(ymd);
  const refY = refYmd ? parseYMD(refYmd).y : 0;
  return refY && y === refY ? `${d}-${MONTHS_UZ[m - 1]}` : `${d}-${MONTHS_UZ[m - 1]} ${y}`;
}

export function countPaydaysUntil(todayYmd, deadlineYmd, oylikDay = 10, avansDay = 25) {
  if (deadlineYmd <= todayYmd) return 1;
  const { y: ty, m: tm } = parseYMD(todayYmd);
  const { y: dy, m: dm } = parseYMD(deadlineYmd);
  const totalMonths = (dy - ty) * 12 + (dm - tm) + 1;
  let count = 0;
  for (let i = 0; i <= Math.min(totalMonths, 120); i++) {
    const oDate = clampDate(ty, tm + i, oylikDay);
    const aDate = clampDate(ty, tm + i, avansDay);
    if (oDate > todayYmd && oDate <= deadlineYmd) count += 1;
    if (aDate !== oDate && aDate > todayYmd && aDate <= deadlineYmd) count += 1;
  }
  return Math.max(1, count);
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
 * Maqsadli jamg'arma progressi, oylik/davr/kunlik reja va jadval holatini hisoblaydi.
 */
export function computeGoalProgress(goal, savedAmount, todayYmd = getTashkentToday(), profile = {}) {
  const target = Math.max(0, Math.round(Number(goal.target_amount) || 0));
  const saved = Math.max(0, Math.round(Number(savedAmount) || 0));
  const remaining = Math.max(0, target - saved);
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  const isCompleted = target > 0 && saved >= target;

  const startDate = isValidYMD(goal.start_date) ? goal.start_date : todayYmd;
  const deadlineDate = isValidYMD(goal.deadline_date) ? goal.deadline_date : addMonths(todayYmd, 6);

  const totalDays = Math.max(1, diffDays(deadlineDate, startDate));
  const rawDaysLeft = diffDays(deadlineDate, todayYmd);
  const isOverdue = !isCompleted && rawDaysLeft < 0;
  const daysLeft = Math.max(0, rawDaysLeft);
  const elapsedDays = Math.max(0, Math.min(totalDays, diffDays(todayYmd, startDate)));

  const rawMonthsLeft = daysLeft / 30.4375;
  const roundedWhole = Math.round(rawMonthsLeft);
  const monthsForCalc = daysLeft >= 28
    ? (Math.abs(rawMonthsLeft - roundedWhole) <= 0.12 ? Math.max(1, roundedWhole) : rawMonthsLeft)
    : 1;
  const monthsLeft = daysLeft > 0 ? Math.round(rawMonthsLeft * 10) / 10 : 0;

  const paydaysLeft = countPaydaysUntil(todayYmd, deadlineDate, profile.oylik_day || 10, profile.avans_day || 25);

  const requiredMonthly = isCompleted
    ? 0
    : daysLeft >= 28
      ? Math.ceil(remaining / monthsForCalc)
      : remaining;
  const requiredPerCycle = isCompleted ? 0 : Math.ceil(remaining / paydaysLeft);
  const requiredDaily = isCompleted ? 0 : Math.ceil(remaining / Math.max(1, daysLeft));

  const expectedByNow = Math.round((target * elapsedDays) / totalDays);
  const paceDiff = saved - expectedByNow;
  const tolerance = Math.max(10000, Math.round(target * 0.03));

  let paceStatus = 'on_track';
  if (isCompleted) paceStatus = 'completed';
  else if (isOverdue) paceStatus = 'overdue';
  else if (elapsedDays === 0) paceStatus = 'on_track';
  else if (paceDiff >= tolerance) paceStatus = 'ahead';
  else if (paceDiff <= -tolerance) paceStatus = 'behind';

  return {
    ...goal,
    target_amount: target,
    start_date: startDate,
    deadline_date: deadlineDate,
    saved,
    remaining,
    pct,
    isCompleted,
    isOverdue,
    totalDays,
    daysLeft,
    elapsedDays,
    monthsLeft,
    paydaysLeft,
    requiredMonthly,
    requiredPerCycle,
    requiredDaily,
    expectedByNow,
    paceDiff,
    paceStatus,
  };
}

/**
 * Balans, kredit zaxirasi, maqsadli jamg'arma, bugungi limit va kategoriya tahlilini hisoblaydi.
 */
export function computeBudget({ profile, bills = [], goals = [], transactions = [], todayYmd = getTashkentToday() }) {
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
  const goalSavedMap = {};

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    const d = tx.tx_date;
    const inCycle = d >= cycle.start && d <= todayYmd;
    const goalId = tx.meta?.goal_id || null;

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
      if (goalId) goalSavedMap[goalId] = (goalSavedMap[goalId] || 0) + amt;
    } else if (tx.tx_type === 'saving_withdraw') {
      walletBalance += amt;
      savingsBalance -= amt;
      if (inCycle) cycleSaved -= amt;
      if (goalId) goalSavedMap[goalId] = (goalSavedMap[goalId] || 0) - amt;
    } else if (tx.tx_type === 'adjust') {
      walletBalance += amt;
    }
  }

  if (savingsBalance < 0) savingsBalance = 0;

  const goalStatuses = (goals || [])
    .filter((g) => g.is_active !== false)
    .map((g) => computeGoalProgress(g, goalSavedMap[g.id] || 0, todayYmd, profile))
    .sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
      return a.daysLeft - b.daysLeft;
    });

  const goalsTotalSaved = goalStatuses.reduce((s, g) => s + g.saved, 0);
  const unallocatedSavings = Math.max(0, savingsBalance - goalsTotalSaved);
  const activeGoals = goalStatuses.filter((g) => !g.isCompleted);
  const goalsDailyNeed = activeGoals.reduce((s, g) => s + g.requiredDaily, 0);
  const goalsCycleNeed = activeGoals.reduce((s, g) => s + g.requiredPerCycle, 0);
  const goalsMonthlyNeed = activeGoals.reduce((s, g) => s + g.requiredMonthly, 0);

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

  const sortedCatEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const catPcts = roundPercents(sortedCatEntries.map(([, total]) => total));
  const categories = sortedCatEntries.map(([key, total], idx) => ({
    key,
    label: CAT_MAP[key]?.label || 'Boshqa',
    emoji: CAT_MAP[key]?.emoji || '📦',
    color: CAT_MAP[key]?.color || '#64748B',
    total,
    pct: cycleExpense > 0 ? catPcts[idx] : 0,
  }));

  const upcomingCredit = billStatuses.find((b) => b.kind === 'credit') || null;
  const urgentBills = billStatuses.filter((b) => b.daysUntil <= 5);

  // Sarflash tezligi bo'yicha taxminiy tugash kuni
  const elapsedDays = Math.max(1, diffDays(todayYmd, cycle.start) + 1);
  const avgDailySpend = cycleExpense > 0 ? Math.round(cycleExpense / elapsedDays) : 0;
  const estDaysLeftAtRate = avgDailySpend > 0 && currentSpendable > 0
    ? Math.floor(currentSpendable / avgDailySpend)
    : null;

  // Oylik statistika va avans/oylik nisbati tahlili
  const monthlyStats = computeMonthlyStats(transactions, { todayYmd, upcomingCredit });
  const overallStats = computeOverallStats(monthlyStats);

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
    goals: goalStatuses,
    goalsTotalSaved,
    unallocatedSavings,
    goalsDailyNeed,
    goalsCycleNeed,
    goalsMonthlyNeed,
    monthlyStats,
    overallStats,
    typicalOylik: overallStats.typicalOylik,
    typicalAvans: overallStats.typicalAvans,
  };
}

/**
 * Bir oy uchun avtomatik xulosa va xarajatlarni tahlil qiladi (oylik vs avans nisbatini ham inobatga oladi).
 */
function buildMonthInsights(stat, prevStat, upcomingCredit) {
  const insights = [];
  const {
    oylik,
    avans,
    totalIncome,
    expense,
    credit,
    saved,
    deficit,
    expensePct,
    creditPct,
    savedPct,
    oylikPct,
    avansPct,
    categories,
  } = stat;

  // 1. Oylik va Avans nisbati tahlili
  if (oylik > 0 && avans > 0) {
    if (avans > oylik) {
      insights.push({
        tone: 'warn',
        title: "Avans oylikdan ko'proq kiritilgan",
        text: `Avans (${fmtSum(avans)}) oylikdan (${fmtSum(oylik)}) katta chiqyapti. Odatda avans oylikdan kamroq bo'ladi — kirim turini tekshirib ko'ring.`,
      });
    } else if (avans === oylik) {
      insights.push({
        tone: 'info',
        title: 'Oylik va avans teng',
        text: `Bu oyda oylik ham, avans ham ${fmtSum(oylik)} bo'lib kiritilgan. Odatda avans kichikroq ulushni tashkil qiladi.`,
      });
    } else {
      insights.push({
        tone: 'info',
        title: `Oylik ${oylikPct}% · Avans ${avansPct}%`,
        text: `Oylik (${fmtSum(oylik)}) asosiy qismni, avans (${fmtSum(avans)}) esa kichikroq qismni tashkil qildi — reja bo'yicha to'g'ri taqsimot.`,
      });
    }
  } else if (oylik > 0 && avans === 0) {
    insights.push({
      tone: 'info',
      title: 'Avans hali kiritilmagan',
      text: `Bu oyda faqat oylik (${fmtSum(oylik)}) kiritilgan. Avans tushganda qo'shilsa, oylik jami va foizlar yanada aniq ko'rinadi.`,
    });
  } else if (avans > 0 && oylik === 0) {
    insights.push({
      tone: 'info',
      title: 'Hozircha faqat avans kiritilgan',
      text: `Avans (${fmtSum(avans)}) oylikdan kamroq bo'lgani uchun asosiy tushum (oylik) kiritilganda kredit va jamg'arma yuki to'liq ko'rinadi.`,
    });
  }

  // 2. Jamg'arma va umumiy holat
  if (totalIncome > 0) {
    if (deficit > 0) {
      insights.push({
        tone: 'danger',
        title: 'Xarajat daromaddan oshdi',
        text: `Bu oyda xarajat va kredit jami daromaddan ${fmtSum(deficit)} ga ko'proq ketdi. Keyingi oyda kunlik limitga qat'iyroq amal qilish kerak.`,
      });
    } else if (savedPct >= 25) {
      insights.push({
        tone: 'good',
        title: `Ajoyib jamg'arma: ${savedPct}%`,
        text: `Daromadning ${savedPct}% qismi (${fmtSum(saved)}) yig'ildi. Bu moliyaviy xavfsizlik uchun juda zo'r natija!`,
      });
    } else if (savedPct >= 15) {
      insights.push({
        tone: 'good',
        title: `Barqaror jamg'arma: ${savedPct}%`,
        text: `Bu oyda ${fmtSum(saved)} (${savedPct}%) yig'ildi. Shu tempni saqlasangiz, maqsadlaringizga bemalol yetasiz.`,
      });
    } else if (saved > 0) {
      insights.push({
        tone: 'warn',
        title: `Jamg'arma ulushi past: ${savedPct}%`,
        text: `Faqat ${fmtSum(saved)} (${savedPct}%) yig'ildi. Mayda xarajatlarni biroz qisqartirib, 20% ga yaqinlashtirish mumkin.`,
      });
    } else {
      insights.push({
        tone: 'warn',
        title: "Bu oyda pul yig'ilmadi",
        text: `Butun daromad (${fmtSum(totalIncome)}) xarajat (${expensePct}%) va kreditga (${creditPct}%) sarflandi.`,
      });
    }
  }

  // 3. Kredit yuki (oylik va avans kontekstida)
  if (credit > 0 && totalIncome > 0) {
    if (creditPct >= 40) {
      insights.push({
        tone: 'danger',
        title: `Kredit yuki yuqori: ${creditPct}%`,
        text: `Kredit to'lovlari (${fmtSum(credit)}) jami daromadning ${creditPct}% ini olmoqda. Yangi kredit olmaslik va asosiy oylikdan birinchi navbatda ajratish muhim.`,
      });
    } else if (creditPct >= 25) {
      const avansNote = avans > 0 && credit > avans
        ? ` Kredit avansdan (${fmtSum(avans)}) katta, shuning uchun uni katta oylikdan yopish to'g'ri.`
        : '';
      insights.push({
        tone: 'warn',
        title: `Kredit ulushi: ${creditPct}%`,
        text: `Kreditga ${fmtSum(credit)} (${creditPct}%) ketdi.${avansNote}`,
      });
    } else if (avans > 0 && credit > avans) {
      insights.push({
        tone: 'info',
        title: "Kreditni oylikdan yopish ma'qul",
        text: `Kredit (${fmtSum(credit)}) avansdan (${fmtSum(avans)}) kattaroq — uni katta tushum (oylik) hisobidan band qilganingiz to'g'ri.`,
      });
    }
  } else if (credit === 0 && upcomingCredit && upcomingCredit.amount > 0 && avans > 0 && upcomingCredit.amount > avans) {
    insights.push({
      tone: 'info',
      title: 'Kredit uchun eslatma',
      text: `Kredit (${fmtSum(upcomingCredit.amount)}) avansdan katta. Uni asosiy oylikdan to'liq band qilish ("Oylikdan" rejimi) eng qulay usul.`,
    });
  }

  // 4. Eng katta xarajat kategoriyasi tahlili
  if (categories.length > 0 && expense > 0) {
    const top = categories[0];
    let tip = '';
    if (top.pct >= 40) {
      const estSave = Math.round(top.total * 0.15);
      if (top.key === 'food') tip = ` Haftalik reja bilan 15% (~${fmtSum(estSave)}) tejash mumkin.`;
      else if (top.key === 'transport') tip = ` Yo'l/taksi xarajatini optimallashtirib ~${fmtSum(estSave)} tejash mumkin.`;
      else if (top.key === 'fun') tip = ` Ko'ngilochar xarajatlarni me'yorida ushlab ~${fmtSum(estSave)} yig'ish mumkin.`;
      else tip = ` Shu bo'limni 15% qisqartirsangiz ~${fmtSum(estSave)} tejaladi.`;
    }
    insights.push({
      tone: top.pct >= 45 ? 'warn' : 'info',
      title: `Eng katta xarajat: ${top.emoji} ${top.label} (${top.pct}%)`,
      text: `Oylik xarajatning ${fmtSum(top.total)} qismi shu bo'limga ketgan.${tip}`,
    });
  }

  // 5. O'tgan oy bilan solishtirish
  if (prevStat && (prevStat.expense > 0 || prevStat.totalIncome > 0)) {
    const prevName = fmtMonthShortUz(prevStat.ym);
    if (prevStat.expense > 0 && expense > 0) {
      const diff = expense - prevStat.expense;
      const pct = Math.round((Math.abs(diff) / prevStat.expense) * 100);
      if (pct >= 5) {
        if (diff > 0) {
          insights.push({
            tone: 'warn',
            title: `${prevName}ga nisbatan xarajat +${pct}%`,
            text: `Xarajatlar ${fmtSum(diff)} ga oshgan (${fmtSum(prevStat.expense)} → ${fmtSum(expense)}).`,
          });
        } else {
          insights.push({
            tone: 'good',
            title: `${prevName}ga nisbatan xarajat -${pct}%`,
            text: `Barakalla! Xarajatlar ${fmtSum(Math.abs(diff))} ga kamaygan (${fmtSum(prevStat.expense)} → ${fmtSum(expense)}).`,
          });
        }
      }
    }
    if (prevStat.totalIncome > 0 && totalIncome > 0 && saved !== prevStat.saved) {
      const sDiff = saved - prevStat.saved;
      if (Math.abs(sDiff) >= 50000) {
        insights.push({
          tone: sDiff > 0 ? 'good' : 'warn',
          title: sDiff > 0 ? `Yig'im ${prevName}dan ko'p` : `Yig'im ${prevName}dan kam`,
          text: `${prevName}: ${fmtSum(prevStat.saved)} → ${fmtMonthShortUz(stat.ym)}: ${fmtSum(saved)} (${sDiff > 0 ? '+' : '-'}${fmtSum(Math.abs(sDiff))}).`,
        });
      }
    }
  }

  return insights;
}

/**
 * Barcha tranzaksiyalardan oylik jadval, 100% aylana grafik ulushlari,
 * xarajat kategoriyalari (100% xarajat sifatida) va avtomatik xulosalarni hisoblaydi.
 */
export function computeMonthlyStats(transactions = [], { todayYmd = getTashkentToday(), upcomingCredit = null } = {}) {
  const byMonth = {};

  const ensure = (ym) => {
    if (!byMonth[ym]) {
      byMonth[ym] = {
        ym,
        oylik: 0,
        avans: 0,
        extraIncome: 0,
        expense: 0,
        credit: 0,
        savingAdd: 0,
        savingWithdraw: 0,
        catMap: {},
        catItems: {},
      };
    }
    return byMonth[ym];
  };

  for (const tx of transactions) {
    if (!tx?.tx_date) continue;
    const ym = ymOf(tx.tx_date);
    if (!/^\d{4}-\d{2}$/.test(ym)) continue;
    const amt = Number(tx.amount) || 0;
    const row = ensure(ym);

    if (tx.tx_type === 'income') {
      if (tx.category === 'oylik') row.oylik += amt;
      else if (tx.category === 'avans') row.avans += amt;
      else row.extraIncome += amt;
    } else if (tx.tx_type === 'expense') {
      row.expense += amt;
      const cat = CAT_MAP[tx.category] ? tx.category : 'other';
      row.catMap[cat] = (row.catMap[cat] || 0) + amt;
      if (!row.catItems[cat]) row.catItems[cat] = [];
      row.catItems[cat].push({
        id: tx.id,
        amount: amt,
        note: tx.note || '',
        tx_date: tx.tx_date,
      });
    } else if (tx.tx_type === 'credit_payment') {
      row.credit += amt;
    } else if (tx.tx_type === 'saving_add') {
      row.savingAdd += amt;
    } else if (tx.tx_type === 'saving_withdraw') {
      row.savingWithdraw += amt;
    }
  }

  // Kamida joriy oy ro'yxatda bo'lsin
  const currentYm = ymOf(todayYmd);
  ensure(currentYm);

  // Eng eskisidan eng yangisiga qarab hisoblaymiz (o'tgan oy bilan solishtirish uchun)
  const ascKeys = Object.keys(byMonth).sort();
  const computedAsc = [];

  for (let i = 0; i < ascKeys.length; i++) {
    const r = byMonth[ascKeys[i]];
    const totalIncome = r.oylik + r.avans + r.extraIncome;
    const outflow = r.expense + r.credit;
    const rawSaved = totalIncome - outflow;
    const saved = Math.max(0, rawSaved);
    const deficit = Math.max(0, -rawSaved);
    const transferSaved = Math.max(0, r.savingAdd - r.savingWithdraw);

    // 100% aylana grafik: qizil = xarajat, sariq = kredit, yashil = yig'ildi
    const hasIncomeBase = totalIncome > 0 && deficit === 0;
    const pctBase = hasIncomeBase ? totalIncome : outflow;
    const [expensePct, creditPct, savedPct] = pctBase > 0
      ? roundPercents([r.expense, r.credit, hasIncomeBase ? saved : 0])
      : [0, 0, 0];

    // Oylik vs Avans foiz ulushi
    const paySum = r.oylik + r.avans;
    const [oylikPct, avansPct] = paySum > 0 ? roundPercents([r.oylik, r.avans]) : [0, 0];

    // Xarajat ustiga bosganda: oylik xarajatlar 100% deb olinadi
    const sortedCats = Object.entries(r.catMap).sort((a, b) => b[1] - a[1]);
    const catPcts = roundPercents(sortedCats.map(([, val]) => val));
    const categories = sortedCats.map(([key, total], idx) => {
      const meta = CAT_MAP[key] || CAT_MAP.other;
      const items = (r.catItems[key] || []).sort((a, b) => (a.tx_date < b.tx_date ? 1 : -1));
      return {
        key,
        label: meta.label,
        emoji: meta.emoji,
        color: meta.color || '#64748B',
        total,
        pct: r.expense > 0 ? catPcts[idx] : 0,
        count: items.length,
        items,
      };
    });

    const stat = {
      ym: r.ym,
      label: fmtMonthUz(r.ym),
      shortLabel: fmtMonthShortUz(r.ym),
      isCurrent: r.ym === currentYm,
      oylik: r.oylik,
      avans: r.avans,
      extraIncome: r.extraIncome,
      totalIncome,
      oylikPct,
      avansPct,
      expense: r.expense,
      credit: r.credit,
      saved,
      deficit,
      rawSaved,
      transferSaved,
      expensePct,
      creditPct,
      savedPct,
      hasData: totalIncome > 0 || r.expense > 0 || r.credit > 0 || transferSaved > 0,
      categories,
      insights: [],
    };

    const prevStat = computedAsc.length > 0 ? computedAsc[computedAsc.length - 1] : null;
    stat.insights = buildMonthInsights(stat, prevStat, upcomingCredit);
    computedAsc.push(stat);
  }

  // Eng yangi oydan boshlab qaytaramiz
  return computedAsc.reverse();
}

/**
 * Barcha oylar bo'yicha umumiy statistika va o'rtacha oylik/avans qiymatlarini hisoblaydi.
 */
export function computeOverallStats(monthlyStats = []) {
  const active = monthlyStats.filter((m) => m.hasData);
  const totals = active.reduce(
    (acc, m) => ({
      oylik: acc.oylik + m.oylik,
      avans: acc.avans + m.avans,
      extraIncome: acc.extraIncome + m.extraIncome,
      totalIncome: acc.totalIncome + m.totalIncome,
      expense: acc.expense + m.expense,
      credit: acc.credit + m.credit,
      saved: acc.saved + m.saved,
      deficit: acc.deficit + m.deficit,
    }),
    { oylik: 0, avans: 0, extraIncome: 0, totalIncome: 0, expense: 0, credit: 0, saved: 0, deficit: 0 }
  );

  const count = active.length;
  const oylikMonths = active.filter((m) => m.oylik > 0);
  const avansMonths = active.filter((m) => m.avans > 0);

  const typicalOylik = oylikMonths.length > 0
    ? oylikMonths[0].oylik
    : 0;
  const typicalAvans = avansMonths.length > 0
    ? avansMonths[0].avans
    : 0;

  const avgOylik = oylikMonths.length > 0
    ? Math.round(oylikMonths.reduce((s, m) => s + m.oylik, 0) / oylikMonths.length)
    : 0;
  const avgAvans = avansMonths.length > 0
    ? Math.round(avansMonths.reduce((s, m) => s + m.avans, 0) / avansMonths.length)
    : 0;
  const avgExpense = count > 0 ? Math.round(totals.expense / count) : 0;
  const avgSaved = count > 0 ? Math.round(totals.saved / count) : 0;

  const [expensePct, creditPct, savedPct] = totals.totalIncome > 0 && totals.expense + totals.credit <= totals.totalIncome
    ? roundPercents([totals.expense, totals.credit, totals.saved])
    : totals.expense + totals.credit > 0
      ? roundPercents([totals.expense, totals.credit, 0])
      : [0, 0, 0];

  const bestMonth = active.reduce((best, m) => {
    if (!best || m.saved > best.saved) return m;
    return best;
  }, null);

  return {
    monthsCount: count,
    ...totals,
    expensePct,
    creditPct,
    savedPct,
    typicalOylik,
    typicalAvans,
    avgOylik,
    avgAvans,
    avgExpense,
    avgSaved,
    bestMonth: bestMonth && bestMonth.saved > 0
      ? { ym: bestMonth.ym, label: bestMonth.label, saved: bestMonth.saved, savedPct: bestMonth.savedPct }
      : null,
  };
}

/**
 * Telegram bot uchun /statistika matnini tayyorlaydi.
 */
export function formatMonthlyStatsSummary(monthStat, overall = null) {
  if (!monthStat) return "Hozircha statistika uchun ma'lumot yo'q.";
  const lines = [
    `📊 <b>${monthStat.label} — Oylik statistika</b>`,
    '',
    `💵 Oylik: <b>${fmtSum(monthStat.oylik)}</b>` + (monthStat.oylikPct > 0 ? ` (${monthStat.oylikPct}%)` : ''),
    `💸 Avans: <b>${fmtSum(monthStat.avans)}</b>` + (monthStat.avansPct > 0 ? ` (${monthStat.avansPct}%)` : ''),
  ];
  if (monthStat.extraIncome > 0) {
    lines.push(`➕ Qo'shimcha: <b>${fmtSum(monthStat.extraIncome)}</b>`);
  }
  lines.push(
    `💰 Jami kirim: <b>${fmtSum(monthStat.totalIncome)}</b>`,
    '',
    `🔴 Xarajat: <b>${fmtSum(monthStat.expense)}</b> (${monthStat.expensePct}%)`,
    `🟡 Kredit: <b>${fmtSum(monthStat.credit)}</b> (${monthStat.creditPct}%)`,
    monthStat.deficit > 0
      ? `⚠️ Ortiqcha sarf: <b>-${fmtSum(monthStat.deficit)}</b>`
      : `🟢 Yig'ildi: <b>${fmtSum(monthStat.saved)}</b> (${monthStat.savedPct}%)`
  );

  if (monthStat.categories.length > 0) {
    lines.push('', '<b>Xarajatlar tarkibi (100%):</b>');
    for (const c of monthStat.categories.slice(0, 6)) {
      lines.push(`• ${c.emoji} ${c.label}: ${fmtSum(c.total)} — <b>${c.pct}%</b>`);
    }
  }

  if (monthStat.insights.length > 0) {
    lines.push('', '<b>Hulosa va tahlil:</b>');
    for (const ins of monthStat.insights.slice(0, 3)) {
      const icon = ins.tone === 'danger' ? '🚨' : ins.tone === 'warn' ? '⚠️' : ins.tone === 'good' ? '✅' : 'ℹ️';
      lines.push(`${icon} ${ins.text}`);
    }
  }

  if (overall && overall.monthsCount >= 2) {
    lines.push(
      '',
      `📈 <i>${overall.monthsCount} oy jami yig'ildi: <b>${fmtSum(overall.saved)}</b> (o'rtacha ${fmtSum(overall.avgSaved)}/oy)</i>`
    );
  }
  return lines.join('\n');
}

/**
 * O'zbekcha qisqartmalar bilan summa o'qiydi: "45 000", "45000", "45k", "45 ming", "1.5m", "2 mln"
 */
export function parseAmountToken(raw) {
  if (!raw) return null;
  const s = String(raw).replace(/\u00A0/g, ' ').toLowerCase().trim();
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
 * "45 000 tushlik", "35k taksi", "120 000 bozor", "tushlik 45 000", "50 ming non", "1.5m telefon"
 */
export function parseQuickEntry(text) {
  const s = String(text || '').replace(/\u00A0/g, ' ').trim();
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

/**
 * Maqsad matnini o'qiydi:
 * "Telefon 3 mln 6 oy", "6 oyda 3 mln telefon", "3 mln 6 oy", "Noutbuk 10m 1 yil"
 */
export function parseGoalCommand(text) {
  const s = String(text || '').trim().replace(/\s+/g, ' ');
  if (!s) return null;

  const durRe = /(\d+(?:[.,]\d+)?)\s*(oyda|oyga|oy|yilda|yilga|yil)\b/i;
  const dm = durRe.exec(s);
  if (!dm) return null;

  const rawNum = Number(dm[1].replace(',', '.'));
  if (!Number.isFinite(rawNum) || rawNum <= 0) return null;
  const isYear = /^yil/i.test(dm[2]);
  const months = Math.round(isYear ? rawNum * 12 : rawNum);
  if (!Number.isInteger(months) || months < 1 || months > 120) return null;

  // Muddat bo'lagini olib tashlab, qolgan matndan summa va nomni ajratamiz
  const rest = (s.slice(0, dm.index) + ' ' + s.slice(dm.index + dm[0].length)).trim().replace(/\s+/g, ' ');
  if (!rest) return null;

  const amtRe = /(\d{1,3}(?:[ .,]\d{3})+|\d+(?:[.,]\d+)?)(?:\s*(mln|m|ming|k)\b)?/i;
  const am = amtRe.exec(rest);
  if (!am) return null;

  const amount = parseAmountToken(`${am[1]}${am[2] ? ' ' + am[2] : ''}`);
  if (!amount) return null;

  const title = (rest.slice(0, am.index) + ' ' + rest.slice(am.index + am[0].length))
    .replace(/^[-–—:,\s]+|[-–—:,\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 60);

  return {
    title: title ? title.charAt(0).toUpperCase() + title.slice(1) : 'Maqsad',
    amount,
    months,
  };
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

export function goalProgressBar(pct, width = 10) {
  const safe = Math.max(0, Math.min(100, Number(pct) || 0));
  const filled = Math.min(width, Math.max(0, Math.round((safe / 100) * width)));
  return '🟩'.repeat(filled) + '⬜'.repeat(Math.max(0, width - filled));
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
    (profile.savings_goal > 0 && (!b.goals || b.goals.length === 0)
      ? ` (${Math.min(100, Math.round((b.savingsBalance / profile.savings_goal) * 100))}%)`
      : ''));

  const activeGoals = (b.goals || []).filter((g) => !g.isCompleted);
  if (activeGoals.length > 0) {
    const top = activeGoals[0];
    lines.push('');
    lines.push(
      `🎯 <b>${escapeHtml(top.title)}</b>: ${fmtSum(top.saved)} / ${fmtSum(top.target_amount)} (${top.pct}%)\n` +
      `   Oyiga: <b>${fmtSum(top.requiredMonthly)}</b> · Kuniga: <b>${fmtSum(top.requiredDaily)}</b>` +
      (top.daysLeft > 0 ? ` · ${top.daysLeft} kun qoldi` : '')
    );
    if (activeGoals.length > 1) {
      lines.push(`   <i>+ yana ${activeGoals.length - 1} ta maqsad (/maqsad)</i>`);
    }
  }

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
