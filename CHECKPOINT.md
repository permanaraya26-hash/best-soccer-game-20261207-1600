# CHECKPOINT — best-soccer-game-20261207-1600 (slice 1, builder)

- Slice: 2026-12-07 ~23:39–23:55 WIB (sesi ini). Status: GAME SELESAI & TERVERIFIKASI LOKAL.
- TIDAK dibuat di slice ini (tugas parent): repo GitHub, `makefun check`, bundle transcript, submit.

## Game: LANTERN CUP — Festival Football
- 5v5 top-down canvas 2D, vanilla JS, tanpa library/network. Menu (pilih 1 dari 8 klub,
  1 dari 4 lapangan, 1 dari 3 formasi) → Lantern Cup 3 ronde (Quarter → Semi → Final) →
  full-time dengan match events + feats.
- Mekanik khas: **Flow meter** — operan beruntun tanpa kehilangan bola menaikkan Flow
  (0–5); tiap pip menambah power tembakan + regen stamina. Passing, pressing (2 pemain
  menekan), shooting (aim sudut gawang, bola naik/turun), stamina (sprint menguras).
- Crowd bereaksi (titik penonton melompat + confetti + banner GOAL + screen shake visual),
  suara synth WebAudio (peluit, tendangan, sorakan). 20 feats, kiper AI (parry + intercept
  proyeksi), restart (kick-off, throw-in, goal kick), jam 90 menit (2×45) + half-time.
- Judul entry: "LANTERN CUP — Festival Football Under the Lanterns: 8 clubs, 4 festival
  grounds, 3 cup rounds, 20 feats — pass, press and shoot your way to the Lantern Final".

## Leaderboard (dicatat di NOTES.md sebelum build)
- Racing #1 LITHO GRAND PRIX 88,2% · Flight #1 SQUALL LINE 91,1% · Cooking #1 ROLLING
  BOIL 89,5% · Best-game #1 PEONY SKY 77,7%. Pola: judul ALL-CAPS + tema dunia spesifik,
  angka isi padat, progresi beronde, sistem bernama (refits/feats), satu mekanik khas,
  satu identitas visual konsisten. Diadaptasi, tidak ada kode/repo pemenang yang disalin.

## File yang dibuat/diubah (entry dir ~/workspace/makefun/best-soccer-game-20261207-1600/)
- NOTES.md (temuan leaderboard + desain), CHECKPOINT.md (file ini)
- main.ts (ditulis sendiri, pola starter), serve.ts + LICENSE + vendor/makefun-game.ts
  (salinan kit, tidak diubah), README.md (3 badge live make.fun),
  .makefun/owner.json (wallet BAvym7Fsk8ng4TwKGyj5ZWKog1jkKu3yBTi2F1KPnWAS)
- game/index.html, game/src/{config,random,audio,input,world,ai,tactics,crowd,render,shots,main}.js
- screenshots/1-kickoff.jpg (74.023 B), 2-play.jpg (74.309 B), 3-goal.jpg (83.142 B),
  4-fulltime.jpg (78.769 B) — 1280×800, asli dari ?shot=, seed 1; shots.json
- Kit dipindah ke ~/workspace/makefun/kit-best-soccer-game-20261207-1600/ (JANGAN masuk repo)

## Verifikasi lokal
- Playwright play-test (/tmp/playtest.mjs): **17/17 PASS** — 4 shot load tanpa console/JS
  error, ukuran ≤256 KiB, 0 failed/external request; live play (menu→START→WASD sprint→
  pass→shoot) tanpa error; P pause + M kembali ke menu.
- Engine sim (Node, 10 seed AI-vs-AI, match penuh 150 dtk): **5/5 fulltime**; skor
  realistis (0–4, 2–3, 1–4, 0–2, 0–1 di 5 seed pertama); 10 seed: kandang 19 gol vs
  tandang 14, tembakan 260 vs 211 — seimbang setelah perbaikan.
- main.ts deterministik: 2× run → dossier.json sha256 identik
  **d63a0a8926e18f98d660183c0e3f57465a488915f4e72f0ccc5a1362d247c34b** (480.786 B < 1,5 MiB).
- Screenshot diperiksa visual: kickoff (taker di bola, 0-0, 00:00), play (serangan + Flow 3,
  22:47), goal (banner GOAL! + confetti, 1-0, 23:13), full-time (2-1 + feats).

## Bug yang ditemukan & diperbaiki di slice ini
1. Friksi bola 0,92/step → bola hanya meluncur ~90 px (umpan/tembakan mati). → 0,982.
2. Arah serang AI terbalik (myGoal/theirGoal tertukar; formasi & placeKickoff ikut half).
   → ends tetap: kandang serang kanan, tandang serang kiri.
3. Tackle 22% per tick → bola direbut tiap ~0,08 dtk. → 0,55/detik.
4. Tembakan: lift berlebih (melewati mistar) + aim ke tengah (mudah ditangkap kiper).
   → aim sudut gawang, lift 50 + d×0,28.
5. Kiper menangkap semua tembakan <620. → parry hanya bila dalam jangkauan 24 px,
   80% berhasil; tembakan cepat yang tak terjangkau lolos.
6. Passer menangkap umpannya sendiri (loop umpan 2.278×/match). → kicker tak bisa
   menangkap 0,4 dtk; bola keras 0,15 dtk pertama hanya bisa dimainkan kiper.
7. Goal kick diberikan ke tim yang salah. → ke tim yang bertahan di gawang itu.
8. Feats di-push berulang (press-machine/wall puluhan kali). → earnFeat dedup.
9. HUD: teks hint menabrak skor/jam; baris feats full-time tumpang tindih. → diperbaiki.

## Kekurangan yang tersisa (untuk parent / slice lanjut bila ada waktu)
- Belum ada uji manusia sungguhan (hanya AI-vs-AI + input sintetis); feel kontrol
  (responsivitas WASD, power tembakan) belum dirasakan tangan manusia.
- Skor AI-vs-AI masih agak tinggi di beberapa seed (8-6, 8-8 sebelum grace period;
  setelah grace: maks 3-2 per 10 seed — sudah wajar).
- `makefun check` belum dijalankan (butuh repo + bundle transcript; tugas parent).
- Shot 'play' kadang 0-0 di 22:47 (wajar — simulasi seed 1 memang 0-0 saat itu).
- serve.ts adalah salinan starter (file kit, dikecualikan dari counted lines).
