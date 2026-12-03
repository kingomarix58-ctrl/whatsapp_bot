# 👑 YOUNG CEO pack (on top of Knightbot-MD)

Everything uses the `$` prefix. All original `.` commands still work.

## Setup
1. `npm install` (no new packages) and install system **ffmpeg** (sounds).
2. Copy `.env.example` to `.env`, set `OPENAI_API_KEY=` (the only key needed). Set `ownerNumber` in `settings.js`.
3. `npm start`. Run `npm test` any time (needs ffmpeg).

## Change things without typing commands: `$settings`
- Group admins: `$settings` → panel with numbered ✅/❌ list → **reply with a number** to flip it (panel stays open 60 s).
- Owner: `$settings global` → switches a feature off everywhere. A group can only turn things off further, never override a global off.
- Switches: AI · Games · Economy & shop · XP for chatting · Level-up messages · Sound effects. Saved in `data/features.json`.
- Sound library tools (add/delete/check) are in `SOUNDS.md`. Other limits live in `data/soundConfig.json` and `.env`.
- WhatsApp's tappable buttons are unreliable with Baileys, so the panel uses number replies, which always work.

## Commands (`$menu` / `$menu 2` shows them in the bot)
- **AI (OpenAI):** `$ai $chat $ask $explain $summarize $translate <lang> $rewrite $grammar $code $ideas $story $poem $math $homework $quizmaker $define $imagine $clearchat`. Reply to a message instead of typing text. Limit per user/day = `AI_DAILY_LIMIT` (images cost 3, premium ×3, owner unlimited).
- **Profile/XP:** `$profile $rank $level $xp $leaderboard $top $setbio`
- **Economy (virtual coins only):** `$balance $daily $weekly $work $beg $crime $deposit $withdraw $transfer $shop $buy $inventory $use $crate $opencrate $richlist`
- **Games:** coinflip, dice, slots, rps (optional bets), numberguess, mathquiz, scramble, riddle, trivia, guesscapital, emojiquiz, wouldyourather, **wordle, hangman (`$hm`), connect4 (+`$join`), duel (`$duel @user bet`, `$accept`/`$decline`), minesweeper (`$mine A1`), 2048**, `$cancelgame`.
- **Fun & utilities:** `$fact $joke $quote $motivation $compliment $pickup $fortune $truth $dare $neverhaveiever $mostlikely $question $roast $ship $rate $choose $random $time $date $calc $unit $remind $timer $qr`
- **Group world (groups only):** `$world $classes $chooseclass $missions $complete $guild (create/join/leave/rank) $worldleaderboard` — daily missions are fed by real chat activity and game wins.
- **Premium:** `$plans $premium $redeem <code> $subscribe`. Owner makes codes with `$gencode <days>`. No payment processing exists, so nothing is ever "paid" automatically.
- **Owner only:** `$backup $backups $restore <name> confirm $maintenance on|off $botstats $health $logs $users $groups $banuser $unbanuser $broadcast $restart confirm $shutdown confirm $reload $gencode`.
  `$broadcast` only reaches groups whose admins opted in with `$announcements on`. A backup runs automatically every 6 h (last 10 kept in `data/backups/`).
- **Sounds:** see SOUNDS.md.

## Data files (auto-created in `data/`)
`users.json`, `features.json`, `aiUsage.json`, `world.json`, `misc.json` (reminders/bans/maintenance), `sounds.json`, `soundSettings.json`, `backups/`.

## Also under `$` (the original moderation/media handlers, converted)
Moderation and admin (kick, promote, warn, antilink, tagall, welcome…), stickers, tts, weather, tictactoe, hangman, music/video downloads, etc.
Every command in this project uses `$`; there is no `.` prefix anymore. The master-list names `$closegroup $opengroup $lock $unlock $toimage $setwelcome $setgoodbye $allcommands` map onto them.

## New in this version
`$wordchain/$endchain`, `$storychain/$addline/$storyend`, `$bingo/$bingocard/$bingodraw/$bingoclaim`; `$weather $currency $wikipedia $shortlink $stopwatch`; `$antiflood $groupstats $members $poll $resetwarn`; the web/Android app (see DEPLOY.md); Supabase persistence.

## Not included
Chess, checkers, memory, snake, tournaments/team games, a SQLite/ES-module rewrite, automatic bank-transfer detection without a payment gateway.
