import { supabase } from './supabase';
import {
  computeBudget,
  getTashkentToday,
  addMonths,
  isValidYMD,
  CAT_MAP,
  guessCategory,
} from './budget';

const PROFILE_COLS =
  'id,telegram_id,first_name,username,oylik_day,avans_day,save_percent,savings_goal,savings_goal_name,reminders_enabled,onboarded,bot_state,last_reminded_date,created_at,updated_at';

export async function getOrCreateProfile(tgUser) {
  const tgId = Number(tgUser.id);
  const { data: existing } = await supabase
    .from('budget_profiles')
    .select(PROFILE_COLS)
    .eq('telegram_id', tgId)
    .maybeSingle();

  const patch = {
    first_name: tgUser.first_name ?? null,
    username: tgUser.username ?? null,
  };

  if (existing) {
    if (existing.first_name !== patch.first_name || existing.username !== patch.username) {
      const { data: updated } = await supabase
        .from('budget_profiles')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select(PROFILE_COLS)
        .single();
      return updated || existing;
    }
    return existing;
  }

  const { data: created, error } = await supabase
    .from('budget_profiles')
    .insert({ telegram_id: tgId, ...patch })
    .select(PROFILE_COLS)
    .single();

  if (error && error.code === '23505') {
    const { data: again } = await supabase
      .from('budget_profiles')
      .select(PROFILE_COLS)
      .eq('telegram_id', tgId)
      .single();
    return again;
  }
  if (error) throw error;
  return created;
}

export async function getProfileById(profileId) {
  const { data } = await supabase
    .from('budget_profiles')
    .select(PROFILE_COLS)
    .eq('id', profileId)
    .maybeSingle();
  return data;
}

export async function updateProfile(profileId, patch) {
  const { data, error } = await supabase
    .from('budget_profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', profileId)
    .select(PROFILE_COLS)
    .single();
  if (error) throw error;
  return data;
}

export async function setBotState(profileId, state) {
  await supabase
    .from('budget_profiles')
    .update({ bot_state: state || null, updated_at: new Date().toISOString() })
    .eq('id', profileId);
}

export async function getBills(profileId) {
  const { data, error } = await supabase
    .from('budget_bills')
    .select('*')
    .eq('profile_id', profileId)
    .order('due_day', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getAllTx(profileId) {
  const { data, error } = await supabase
    .from('budget_tx')
    .select('id,tx_type,amount,category,note,meta,tx_date,created_at')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) throw error;
  return data || [];
}

function isMissingGoalsTable(error) {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || /budget_goals/i.test(error.message || '');
}

export async function getGoals(profileId) {
  const { data, error } = await supabase
    .from('budget_goals')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: true });
  if (error) {
    if (isMissingGoalsTable(error)) return { goals: [], ready: false };
    throw error;
  }
  return { goals: data || [], ready: true };
}

export async function createGoal(profile, { title, targetAmount, months, deadlineDate }) {
  const cleanTitle = String(title || '').trim().slice(0, 60);
  if (!cleanTitle) throw new Error('Maqsad nomini kiriting');
  const target = Math.round(Number(targetAmount));
  if (!Number.isFinite(target) || target <= 0) throw new Error("Maqsad summasi noto'g'ri");

  const startDate = getTashkentToday();
  let deadline = '';
  if (deadlineDate && isValidYMD(deadlineDate)) {
    if (deadlineDate < startDate) throw new Error("Tugash sanasi bugundan oldin bo'lmasin");
    deadline = deadlineDate;
  } else {
    const m = Math.round(Number(months));
    if (!Number.isInteger(m) || m < 1 || m > 120) {
      throw new Error("Muddat 1 dan 120 oygacha bo'lsin");
    }
    deadline = addMonths(startDate, m);
  }

  const { data, error } = await supabase
    .from('budget_goals')
    .insert({
      profile_id: profile.id,
      title: cleanTitle,
      target_amount: target,
      start_date: startDate,
      deadline_date: deadline,
      is_active: true,
    })
    .select('*')
    .single();
  if (error) {
    if (isMissingGoalsTable(error)) {
      throw new Error("Avval Supabase'da budget_goals jadvalini yarating (supabase/schema.sql)");
    }
    throw error;
  }
  return data;
}

export async function updateGoal(profile, goalId, patch = {}) {
  const update = {};
  const today = getTashkentToday();

  if (patch.title !== undefined) {
    const t = String(patch.title || '').trim().slice(0, 60);
    if (!t) throw new Error('Maqsad nomini kiriting');
    update.title = t;
  }
  if (patch.target_amount !== undefined) {
    const amt = Math.round(Number(patch.target_amount));
    if (!Number.isFinite(amt) || amt <= 0) throw new Error("Summa noto'g'ri");
    update.target_amount = amt;
  }
  if (patch.deadline_date !== undefined && patch.deadline_date !== '') {
    if (!isValidYMD(patch.deadline_date)) throw new Error("Sana noto'g'ri");
    update.deadline_date = patch.deadline_date;
  } else if (patch.months !== undefined) {
    const m = Math.round(Number(patch.months));
    if (!Number.isInteger(m) || m < 1 || m > 120) throw new Error("Muddat 1-120 oy bo'lsin");
    update.deadline_date = addMonths(today, m);
  }
  if (patch.is_active !== undefined) update.is_active = Boolean(patch.is_active);

  if (Object.keys(update).length === 0) throw new Error("O'zgarish yo'q");

  const { data, error } = await supabase
    .from('budget_goals')
    .update(update)
    .eq('id', goalId)
    .eq('profile_id', profile.id)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Maqsad topilmadi');
  return data;
}

export async function deleteGoal(profile, goalId) {
  const { error } = await supabase
    .from('budget_goals')
    .delete()
    .eq('id', goalId)
    .eq('profile_id', profile.id);
  if (error) throw error;
  return true;
}

export async function getSnapshot(profile) {
  const today = getTashkentToday();
  const [bills, transactions, goalRes] = await Promise.all([
    getBills(profile.id),
    getAllTx(profile.id),
    getGoals(profile.id),
  ]);
  const budget = computeBudget({
    profile,
    bills,
    goals: goalRes.goals,
    transactions,
    todayYmd: today,
  });
  return {
    profile: sanitizeProfile(profile),
    budget,
    allBills: bills,
    goalsReady: goalRes.ready,
    recentTx: transactions.slice(0, 80),
    todayTx: transactions.filter((t) => t.tx_date === today),
  };
}

export function sanitizeProfile(p) {
  return {
    id: p.id,
    telegram_id: p.telegram_id,
    first_name: p.first_name,
    username: p.username,
    oylik_day: p.oylik_day,
    avans_day: p.avans_day,
    save_percent: p.save_percent,
    savings_goal: Number(p.savings_goal) || 0,
    savings_goal_name: p.savings_goal_name || '',
    reminders_enabled: Boolean(p.reminders_enabled),
    onboarded: Boolean(p.onboarded),
  };
}

export async function recordIncome(profile, { amount, kind = 'oylik', note = '', autoSave = true, goalId = null, autoSaveAmount = null }) {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Summa noto\'g\'ri');
  const today = getTashkentToday();
  const safeKind = ['oylik', 'avans', 'extra'].includes(kind) ? kind : 'oylik';

  let targetGoal = null;
  if (goalId) {
    const { data: g } = await supabase
      .from('budget_goals')
      .select('id,title')
      .eq('id', goalId)
      .eq('profile_id', profile.id)
      .maybeSingle();
    if (g) targetGoal = g;
  }

  const { data: tx, error } = await supabase
    .from('budget_tx')
    .insert({
      profile_id: profile.id,
      tx_type: 'income',
      amount: amt,
      category: safeKind,
      note: String(note || '').slice(0, 120),
      tx_date: today,
    })
    .select('*')
    .single();
  if (error) throw error;

  let savedTx = null;
  const pct = Number(profile.save_percent) || 0;
  if (autoSave && (safeKind === 'oylik' || safeKind === 'avans')) {
    const customSave = autoSaveAmount !== null && autoSaveAmount !== undefined
      ? Math.round(Number(autoSaveAmount))
      : null;
    const saveAmt = customSave !== null && Number.isFinite(customSave) && customSave > 0
      ? Math.min(amt, customSave)
      : (pct > 0 ? Math.round((amt * pct) / 100) : 0);

    if (saveAmt > 0) {
      const meta = { from_tx_id: tx.id };
      if (targetGoal) {
        meta.goal_id = targetGoal.id;
        meta.goal_title = targetGoal.title;
      }
      const kindLabel = safeKind === 'oylik' ? 'Oylik' : 'Avans';
      const saveNote = targetGoal
        ? `${kindLabel}dan "${targetGoal.title}" maqsadiga`
        : `${kindLabel}dan avto-jamg'arma (${pct}%)`;

      const { data: stx } = await supabase
        .from('budget_tx')
        .insert({
          profile_id: profile.id,
          tx_type: 'saving_add',
          amount: saveAmt,
          category: targetGoal ? 'goal' : 'auto_save',
          note: saveNote.slice(0, 120),
          meta,
          tx_date: today,
        })
        .select('*')
        .single();
      savedTx = stx || null;
    }
  }

  return { tx, savedTx };
}

export async function recordExpense(profile, { amount, category, note = '' }) {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Summa noto\'g\'ri');
  const today = getTashkentToday();
  const cleanNote = String(note || '').trim().slice(0, 120);
  const cat = category && CAT_MAP[category] ? category : guessCategory(cleanNote);

  const { data: tx, error } = await supabase
    .from('budget_tx')
    .insert({
      profile_id: profile.id,
      tx_type: 'expense',
      amount: amt,
      category: cat,
      note: cleanNote,
      tx_date: today,
    })
    .select('*')
    .single();
  if (error) throw error;
  return tx;
}

export async function moveSaving(profile, { amount, direction = 'add', note = '', goalId = null }) {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Summa noto\'g\'ri');
  const today = getTashkentToday();
  const tx_type = direction === 'withdraw' ? 'saving_withdraw' : 'saving_add';

  let targetGoal = null;
  if (goalId) {
    const snap = await getSnapshot(profile);
    targetGoal = snap.budget.goals.find((g) => g.id === goalId) || null;
    if (!targetGoal) throw new Error('Maqsad topilmadi');
    if (tx_type === 'saving_withdraw' && amt > targetGoal.saved) {
      throw new Error(`"${targetGoal.title}" maqsadida buncha mablag' yo'q`);
    }
    if (tx_type === 'saving_withdraw' && amt > snap.budget.savingsBalance) {
      throw new Error("Jamg'armada buncha mablag' yo'q");
    }
  } else if (tx_type === 'saving_withdraw') {
    const snap = await getSnapshot(profile);
    if (amt > snap.budget.savingsBalance) {
      throw new Error("Jamg'armada buncha mablag' yo'q");
    }
  }

  const meta = targetGoal ? { goal_id: targetGoal.id, goal_title: targetGoal.title } : {};
  const defaultNote = targetGoal
    ? (tx_type === 'saving_add' ? `${targetGoal.title} uchun` : `${targetGoal.title} dan olindi`)
    : (tx_type === 'saving_add' ? "Jamg'armaga qo'shildi" : "Jamg'armadan olindi");

  const { data: tx, error } = await supabase
    .from('budget_tx')
    .insert({
      profile_id: profile.id,
      tx_type,
      amount: amt,
      category: targetGoal ? 'goal' : 'saving',
      note: String(note || defaultNote).slice(0, 120),
      meta,
      tx_date: today,
    })
    .select('*')
    .single();
  if (error) throw error;
  return tx;
}

export async function adjustBalance(profile, targetBalance) {
  const target = Math.round(Number(targetBalance));
  if (!Number.isFinite(target) || target < 0) throw new Error('Balans noto\'g\'ri');
  const snap = await getSnapshot(profile);
  const delta = target - snap.budget.walletBalance;
  if (delta === 0) return null;

  const { data: tx, error } = await supabase
    .from('budget_tx')
    .insert({
      profile_id: profile.id,
      tx_type: 'adjust',
      amount: delta,
      category: 'adjust',
      note: "Balans to'g'irlandi",
      tx_date: getTashkentToday(),
    })
    .select('*')
    .single();
  if (error) throw error;
  return tx;
}

export async function upsertPrimaryCredit(profile, { amount, dueDay = 11, reserveMode = 'cycle', title = 'Kredit' }) {
  const bills = await getBills(profile.id);
  const existing = bills.find((b) => b.kind === 'credit' && b.is_active);
  const amt = Math.round(Number(amount));
  const dd = Math.min(31, Math.max(1, Math.round(Number(dueDay) || 11)));
  const mode = ['cycle', 'split', 'always'].includes(reserveMode) ? reserveMode : 'cycle';

  if (amt <= 0) {
    if (existing) {
      await supabase.from('budget_bills').update({ is_active: false }).eq('id', existing.id);
    }
    return null;
  }

  if (existing) {
    const { data, error } = await supabase
      .from('budget_bills')
      .update({ title: String(title || existing.title).slice(0, 80), amount: amt, due_day: dd, reserve_mode: mode, is_active: true })
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('budget_bills')
    .insert({
      profile_id: profile.id,
      title: String(title || 'Kredit').slice(0, 80),
      amount: amt,
      due_day: dd,
      kind: 'credit',
      reserve_mode: mode,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function payBill(profile, billId, { customAmount } = {}) {
  const { data: bill } = await supabase
    .from('budget_bills')
    .select('*')
    .eq('id', billId)
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!bill) throw new Error("To'lov topilmadi");

  const snap = await getSnapshot(profile);
  const bStatus = snap.budget.bills.find((b) => b.id === bill.id);
  const dueMonth = bStatus ? bStatus.dueMonth : getTashkentToday().slice(0, 7);
  const payAmt = customAmount ? Math.round(Number(customAmount)) : Number(bill.amount);
  if (!Number.isFinite(payAmt) || payAmt <= 0) throw new Error('Summa noto\'g\'ri');

  const { data: tx, error } = await supabase
    .from('budget_tx')
    .insert({
      profile_id: profile.id,
      tx_type: 'credit_payment',
      amount: payAmt,
      category: bill.kind,
      note: `${bill.title} (${dueMonth})`,
      meta: { bill_id: bill.id, cycle_month: dueMonth, prev_paid_month: bill.last_paid_month || null },
      tx_date: getTashkentToday(),
    })
    .select('*')
    .single();
  if (error) throw error;

  await supabase
    .from('budget_bills')
    .update({ last_paid_month: dueMonth })
    .eq('id', bill.id);

  return { tx, bill, dueMonth };
}

export async function deleteTx(profile, txId) {
  const { data: tx } = await supabase
    .from('budget_tx')
    .select('*')
    .eq('id', txId)
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!tx) return null;

  // Agar kredit to'lovi o'chirilsa, billning last_paid_month holatini qaytarish
  if (tx.tx_type === 'credit_payment' && tx.meta?.bill_id) {
    await supabase
      .from('budget_bills')
      .update({ last_paid_month: tx.meta.prev_paid_month || null })
      .eq('id', tx.meta.bill_id)
      .eq('profile_id', profile.id);
  }

  // Agar asosiy kirim o'chirilsa, unga bog'langan avto-jamg'arma ham o'chiriladi
  if (tx.tx_type === 'income') {
    await supabase
      .from('budget_tx')
      .delete()
      .eq('profile_id', profile.id)
      .eq('tx_type', 'saving_add')
      .contains('meta', { from_tx_id: tx.id });
  }

  await supabase
    .from('budget_tx')
    .delete()
    .eq('id', tx.id)
    .eq('profile_id', profile.id);

  return tx;
}

export async function undoLastTx(profile) {
  const { data } = await supabase
    .from('budget_tx')
    .select('id')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(1);
  if (!data || !data.length) return null;
  return deleteTx(profile, data[0].id);
}
