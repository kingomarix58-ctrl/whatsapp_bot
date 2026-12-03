# 🚀 YOUNG CEO BOT — deploy guide (GitHub → Render + Supabase → APK)

Everything is in this one project: the **WhatsApp bot**, the **web app / API** (sign-in, dashboard, subscriptions) and the
**Android app wrapper**. It runs as ONE service. Cost: **free**, except the OpenAI API (it uses your paid OpenAI credits).

```
Phone app (APK)  ──https──▶  Render (free)  ◀──────▶  WhatsApp
                              bot + API + web         (linked device)
                                   │
                                   ▼
                          Supabase (free Postgres)  ← users, coins, payments, WhatsApp login
```

## 0. What you need (all free to create)
| Account | Used for |
|---|---|
| GitHub | stores the code, builds the APK |
| Render | runs the bot + API 24/7 (free web service) |
| Supabase | database (survives Render restarts) |
| Gmail | sends sign-in codes (free "App password") |
| OpenAI | AI answers — the only paid part (add a little credit; set `AI_DAILY_LIMIT` to control cost) |
| UptimeRobot | pings Render so the free server doesn't sleep |

## 1. Put the code on GitHub
1. github.com → **New repository** → name `young-ceo-bot` → **Private** → Create.
2. Unzip `young-ceo-bot.zip` on your phone/PC. In the repo click **Add file → Upload files** and drag everything **inside** the folder (keep the `.github` folder — if your phone hides it, use a PC or the GitHub app/Codespaces).
3. Never upload a `.env` file or your OpenAI key. Secrets go only in Render's dashboard.

## 2. Supabase database (free)
1. supabase.com → **New project** (any name, strong DB password, nearest region).
2. **SQL Editor → New query** → paste the content of `supabase/schema.sql` → **Run**.
3. **Project Settings → API**: copy the **Project URL** (`https://xxxx.supabase.co`) and the **secret / service_role key**.
   ⚠️ That key is a master key: only put it in Render's environment variables. Never in GitHub, never in the app.
4. That's all: the bot creates/updates rows by itself (`public.kv`). You can look at them in **Table Editor → kv**.
   What is stored: users, coins, XP, subscriptions, payments, settings **and the WhatsApp login** (so redeploys don't need re-pairing).

## 3. Gmail sign-in codes
1. Google Account → **Security** → turn on **2-Step Verification**.
2. Search **App passwords** → create one named `youngceo` → copy the 16 letters.
3. You will use: `SMTP_USER` = that Gmail address, `SMTP_PASS` = the 16-letter app password.
   (Your owner e-mail also receives its login code **on WhatsApp** once the bot is linked, so you are never locked out.)

## 4. Render (hosting)
1. render.com → sign up with GitHub → **New + → Blueprint** → pick your `young-ceo-bot` repo → **Apply**. (`render.yaml` and the `Dockerfile` do the rest; Docker is needed because the sound system uses ffmpeg.)
2. When asked, fill the environment variables:
   | Key | Value |
   |---|---|
   | `OPENAI_API_KEY` | your OpenAI key |
   | `SMTP_USER` / `SMTP_PASS` | from step 3 |
   | `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` | from step 2 |
   | `PAY_ACCOUNT_NAME` | the name on your OPay account (shown to payers) |
   | `OWNER_EMAIL`, `OWNER_NUMBER`, `PAIRING_NUMBER`, `PAY_*` | already filled (07034777523 → `2347034777523`, OPay 9013045904). Change them in the Render dashboard any time. |
3. Wait for the first deploy (5–10 min). Your URL looks like `https://young-ceo-bot-xxxx.onrender.com`.
4. **Link WhatsApp**: open **Logs** in Render → find `Your Pairing Code : XXXX-XXXX` (also shown in the app's Dashboard for the owner).
   On the phone that has number `07034777523`: WhatsApp → **Linked devices → Link a device → Link with phone number instead** → type the code.
   The bot is then online. Send `$menu` to it.
   *Tip:* if you link your own personal number, the bot talks as you. For a clean setup use a second SIM/number as `PAIRING_NUMBER` and keep `OWNER_NUMBER` as your personal one.
5. **Keep it awake (free tier sleeps after 15 min idle)**: uptimerobot.com → **Add monitor** → HTTP(s) → URL `https://YOUR-URL/health` → every 5 minutes.
   Render's free plan gives ~750 h/month — enough for one always-on service.

## 5. Sign in as the owner (no subscription, ever)
Open your Render URL (or the APK) → enter **kingomarix58@gmail.com** → the 6-digit code arrives on your WhatsApp (and e-mail) → you get the **OWNER** badge:
no plans, no payment screen, full Dashboard / Settings / Admin tabs. Every other e-mail is a normal user and sees the Subscription tab.
The server decides this from the verified e-mail, so nobody can fake it from the app.

## 6. Build the Android app (APK) with GitHub
1. GitHub repo → **Settings → Secrets and variables → Actions → Variables → New repository variable**
   `API_URL` = `https://young-ceo-bot-xxxx.onrender.com` (your Render URL, no trailing slash).
2. **Actions** tab → **Build Android APK** → **Run workflow** (≈5–8 min).
3. Open the finished run → **Artifacts → young-ceo-bot-apk** → download, unzip → `app-debug.apk`.
4. On your phone: open the APK → allow "Install unknown apps" → install. Done: your own working app.
5. Any change in `public/` re-builds the APK automatically.
**Later, for Google Play:** you need a signed *release* build (AAB), your own keystore, an app icon/screenshots and Google's one-time developer fee. Tell me when you are ready and I will add the release workflow.

## 7. Payments (money goes to YOUR OPay)
Default = **bank transfer to your OPay account** (`9013045904`). It is free and the money goes straight to you — the app never touches money.
1. User opens **Subscription** → picks a plan → enters their WhatsApp number + name on the transfer → app shows *OPay 9013045904* and a reference like `YC-3F9A1C`.
2. User transfers the exact amount (reference in the narration) from any bank app.
3. You get a WhatsApp message: *New payment pending… Ref YC-3F9A1C*. Check your OPay app. Then approve in the app (**Admin → Payments → Approve**) or on WhatsApp: `$approve YC-3F9A1C` (`$reject YC-3F9A1C` if it didn't arrive; `$payments` lists the pending ones).
4. Approval switches on **Premium in the app and in the bot** for that user instantly (3× AI limit, +25 % daily coins) and messages them on WhatsApp.
Change prices/plans with the Render variable `PLANS_JSON`, e.g.
`[{"id":"monthly","name":"Premium — 1 month","days":30,"price":2000}]`.
**Optional automatic payments (Paystack):** create a Paystack business account, set your **OPay** (or any bank) as the *settlement account* in the Paystack dashboard, put the secret key in `PAYSTACK_SECRET_KEY` and set the webhook URL to `https://YOUR-URL/api/webhooks/paystack`. Payments are then approved automatically (signature + amount are checked). Paystack keeps a fee and pays out to the account you registered there — I cannot set that account from code.

## 8. Katabump (or any bot panel) instead of / besides Render
The same zip works on a panel host: upload it, **Node 20**, startup command `npm start`, add the same environment variables, and install `ffmpeg` if the panel allows (without it only the sound-effects feature is affected).
I could not verify Katabump's panel screens, so follow its own "Node.js bot" instructions. A panel with a **persistent disk** keeps the WhatsApp login by itself; then Supabase is a bonus backup.
For the APK the `API_URL` must be a public https address of whichever host runs the bot. Run the bot in only ONE place at a time (two hosts with the same WhatsApp login will fight each other).

## 9. Using it
* Prefix is **`$`** everywhere (`$menu`, `$menu 2`, `$menu 3`, `$kick`, `$warn`, `$antilink`, `$sticker`…).
* `$settings` in a group = tap-a-number on/off panel for admins. Owner: `$settings global`, or the **Settings** tab in the app.
* Owner extras: `$backup`, `$restore`, `$maintenance on`, `$broadcast`, `$grant`, `$payments`, `$approve`.

## 10. Safety checklist
* Keep the repo **Private** (it contains your OPay number and owner e-mail by design — they are shown to payers anyway).
* `SUPABASE_SERVICE_KEY`, `OPENAI_API_KEY`, `SMTP_PASS`, `APP_SECRET`, `PAYSTACK_SECRET_KEY` only in Render → Environment. If one leaks, regenerate it.
* `APP_SECRET` is auto-generated by `render.yaml`; don't change it unless you want everyone logged out.
* Sound files: copy your own audio into `sounds/<category>/` in the repo (Render's disk is wiped on every deploy, git is not).

## 11. Troubleshooting
| Problem | Fix |
|---|---|
| App says "Cannot reach the server" | Free Render is waking up (up to ~1 min). Retry. Check the `API_URL` variable. |
| No sign-in code | Owner: look on WhatsApp / Render logs (`OWNER LOGIN CODE`). Others: check `SMTP_USER`/`SMTP_PASS` (App password, not your normal password). |
| Pairing code never appears | Logs → make sure `PAIRING_NUMBER` is digits only with country code; redeploy. |
| Bot asks to re-pair after deploys | Check `SUPABASE_URL`/`SUPABASE_SERVICE_KEY` and that the SQL in step 2 ran (logs show `[sync] restored … file(s)`). |
| `$sound` says unavailable | Add audio files (see SOUNDS.md); run `$soundcheck`. |
| AI replies "not set up" | `OPENAI_API_KEY` missing/invalid or out of credit. |

## 12. What is NOT included (be aware)
Chess, checkers, tournaments/team games, SQLite/ESM rewrite (Supabase + JSON mirror is used instead), Play-Store release signing, iOS app, automatic bank-transfer detection without a gateway.
Some inherited media downloaders (YouTube/TikTok/etc.) use third-party APIs from the original project and may stop working; the AI, games, economy, moderation, sounds and app do not depend on them.
