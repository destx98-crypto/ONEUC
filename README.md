# REJA — Oylik va byudjet rejasi boti

Oylik (**10-kun**) va avans (**25-kun**) tushishiga qarab **kunlik limit** hisoblaydigan, **11-kun kreditini** oldindan band qiladigan va **jamg'arma (tejash)** yuritadigan Telegram Bot + Mini App.

## Imkoniyatlar
- **2 bosqichli davr**: oyning 10-kuni (oylik) va 25-kuni (avans) oralig'i bo'yicha aniq kunlik limit.
- **11-kun krediti va majburiy to'lovlar**: 3 xil rejim — `Oylikdan` (to'lov kuni tushgan davrda to'liq band qiladi), `50/50` (oldingi davrda yarmini ajratadi), `Doim band`.
- **Dinamik kunlik limit**: bugun kamroq sarflasangiz ertangi limit oshadi; ko'proq sarflasangiz ogohlantiradi va ertangi limitni qayta hisoblaydi.
- **Avto-jamg'arma va maqsadli yig'ish**: har oylik va avansdan belgilangan foiz (masalan, 10%) jamg'armaga ajratiladi; muddatli maqsadlar (masalan, 6 oyda 3 mln) uchun oyiga / har oylik-avansdan / kuniga qanchadan yig'ish kerakligi avtomatik hisoblanadi.
- **Tez xarajat yozish (chatda)**: `45000 tushlik`, `35k taksi`, `120 000 bozor`, `1.5m telefon` yoki `/bekor` (oxirgi amalni qaytarish).
- **Mini App**: Bugungi limit, Kredit va maqsadli jamg'arma, Tarix va kategoriyalar tahlili, Sozlamalar.
- **Kunlik eslatma**: har kuni 09:00 (Toshkent vaqti) da limit, 10/25-kun oylik va 11-kun kredit eslatmasi.

## Ishga tushirish

1. **Supabase**: SQL Editor'da [`supabase/schema.sql`](supabase/schema.sql) faylini ishga tushiring. (Eski ONEUC jadvallari bilan to'qnashmaydi — yangi `budget_*` jadvallar yaratiladi.)
2. **Environment o'zgaruvchilari** (Vercel'da mavjudlari saqlanadi, `CRON_SECRET` ixtiyoriy qo'shiladi):
   - `BOT_TOKEN`
   - `WEBHOOK_SECRET`
   - `APP_URL`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
   - `CRON_SECRET` (kunlik cron uchun; bo'lmasa `WEBHOOK_SECRET` ham ishlaydi)
3. **Deploy**: Vercel'ga deploy qiling (`vercel.json` har kuni 04:00 UTC / 09:00 Toshkent vaqtida `/api/cron/daily` ni chaqiradi).
4. **Telegram webhook** (allaqachon ulangan bo'lsa o'zgartirish shart emas):
   ```bash
   curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<APP_URL>/api/bot&secret_token=<WEBHOOK_SECRET>"
   ```
5. **Buyruqlar ro'yxati (BotFather → /setcommands)**:
   ```text
   start - Boshlash
   holat - Bugungi limit va holat
   kirim - Oylik yoki avans kiritish
   chiqim - Xarajat yozish
   kredit - Kredit va majburiy to'lovlar
   jamgarma - Jamg'arma va maqsad
   maqsad - Maqsadli pul yig'ish (masalan: Telefon 3 mln 6 oy)
   balans - Balansni to'g'irlash
   tarix - Oxirgi amallar
   bekor - Oxirgi amalni bekor qilish
   sozlamalar - Sozlamalar
   yordam - Qo'llanma
   ```
