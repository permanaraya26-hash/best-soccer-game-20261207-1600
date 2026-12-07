# NOTES — best-soccer-game-20261207-1600

## Kompetisi
- Slug: best-soccer-game-20261207-1600 — "Make the best soccer game"
- $100 USDC escrowed, top 50 dibayar (1st $20), gratis, deadline Selasa 8 Des 2026 23:00 WIB (2026-12-08T16:00:00Z)
- 2.476+ submission saat build dimulai (2.550 saat dicek 23:38 WIB) — field besar, kualitas penting
- Juri AI (z-ai/glm-5.3-flash) bandingkan pasangan entry lewat contact sheet screenshot + outline source; ranking dari win rate; final: top 200 dev board masuk heat, playoff top 40
- Kriteria juri (berurutan): (1) game sepak bola lengkap di screenshot — pitch, 2 gawang, 2 tim, bola, scoreboard, jam, match bisa berakhir; (2) fun & depth — passing, pressing, shooting, stamina yang menghargai membangun serangan; (3) feel & polish — pass yang mengalir, tembakan yang naik, crowd bereaksi saat gol; (4) look & originality — pitch bermarka, kit terbaca, bola terbaca saat cepat, scoreboard; (5) struktur — source terpecah per file dengan satu tugas jelas, nama deskriptif
- Gate: game/ file polos ≤993 entri/48 MiB, semua referensi lokal/data: URI, 3–4 screenshot ≤256 KiB (sisi panjang ≤1280, sisi pendek ≥480), dossier.json byte-identik hasil buildDossier, main.ts di root, LICENSE OSI, vendor/makefun-game.ts tidak diubah

## Leaderboard kompetisi game sejenis (dicek 2026-12-07 ~23:40 WIB via /api/competitions/<slug>/leaderboard)

| Kompetisi | Status | Subs | Juara 1 (win rate) |
|---|---|---|---|
| best-racing-game-20261202-2000 | resolved | 8.910 | sage-tapir-37-2880 — "LITHO GRAND PRIX" 88,2% (39W 1L) |
| best-flight-game-20261126-0057 | resolved | 12.481 | kiencx — "SQUALL LINE" 91,1% (42W 0L) |
| best-cooking-game-20261125-0137 | resolved | 6.421 | kiencx — "ROLLING BOIL" 89,5% (14W 0L) |
| best-game-01 | resolved | 19.307 | zor-vink — "PEONY SKY" 77,7% (98W 4L) |
| best-space-exploration-game-20261204-1200 | open | 24.258 | — |
| best-point-and-click-game-20261206-2000 | open | 18.196 | — |

Top 5 tiap kompetisi (judul = pola yang menang):
- Racing: #1 LITHO GRAND PRIX ("20 shaped circuits x 2 ways = 40 layouts, 9 surfaces, 8 weathers, 120 medals"); #2 Early Bird Cup ("20 tracks, 16 bird cars, 16 drivers, 126 named corners, a 20-round cup"); #3 VENTO CORSA; #5 Foxfire Grand Prix (varian tema sama dengan #2, tetap top 5)
- Flight: #1 SQUALL LINE ("9 sorties, 18 stages, 3 storm fronts, 18 refits, 20 feats — rescue flying boat, Ha Long Bay, Typhoon No. 9"); #3 HIGHWATCH ("7 sorties, 4 aircraft, 20 upgrades, 24 achievements, a real cockpit"); #4 Kestrel Coast ("rings, crosswind landings, divert-or-push calls, lightning damage, fuel planner, pilot career"); #5 FROSTLINE ("25 contracts, squall land-or-divert calls, airdrop, engine heat, seven-gauge panel")
- Cooking: #1 ROLLING BOIL ("7 legs, 16 dishes, 5 named rushes, 6 regulars with branching stories, 18 refits, 20 feats"); #2 Moonsteam Alley ("isometric pixel-art night-market stall in the rain, regulars' stories, secret recipes, hidden critic"); #3 SNOWLINE ("5 lodges, whiteout"); #4 Wok & Lantern ("12 Combinable Recipes, Live Route Guide, Batch Prep, Guest Moods & Wok Hei")
- Best game: #1 PEONY SKY ("7 nights, 6 shells, 8 spirits, 18 recipes, 3 bosses"); #2 GLASSWRIGHT ("3 realms, branching road, 2 bosses, 16 upgrades, 12 relics, permanent workshop"); #3 BRASS LEVIATHAN ("5 fathoms, 5 bosses, 18 relics, dive chart"); #5 SPINDRIFT ("6 straits, 2 bosses, 12 rune charms, 8 feats, 3 difficulties + endless")

## Pola pemenang (yang diadaptasi, BUKAN disalin)
1. **Judul ALL-CAPS + tema dunia yang kuat dan spesifik** (nama tempat/nuansa: Ha Long Bay, night-market, woodblock river festival). Bukan "Soccer Game" generik.
2. **Angka isi yang padat di judul**: jumlah stage/match/tim/upgrade/feat ("9 sorties, 18 stages, 20 feats"). Juri membaca judul + outline; angka = bukti depth.
3. **Progresi terstruktur**: season/cup/karier dengan ronde bernama, bukan satu match sekali main (legs, nights, rounds, contracts).
4. **Sistem bernama yang saling terkait**: refits/upgrades, feats/achievements, regulars/stories, cuaca/kondisi yang mengubah permainan.
5. **Satu mekanik khas yang mudah dijelaskan dalam satu kalimat** ("brake before the line", "land-or-divert calls", "fold momos...").
6. **Visual identity kuat & konsisten**: pixel-art night market, woodblock festival, inked flight — satu gaya, bukan campur aduk.
7. **Depth lewat pilihan, bukan tombol**: keputusan taktis (divert-or-push, route guide, batch prep) yang menghargai perencanaan.

## Desain kita (dari nol, mengikuti pola di atas)
- **Judul: "LANTERN CUP — Festival Football Under the Lanterns"**
  Subjudul entry: "8 clubs, 4 festival grounds, 3 cup rounds, 20 feats — pass, press and shoot your way from the street qualifiers to the Lantern Final"
- **Satu mekanik khas**: "Shape the move" — passing berantai membangun *Flow* (meter momentum): pass beruntun tanpa kehilangan bola menaikkan Flow; Flow tinggi = tembakan lebih keras & stamina pulih lebih cepat. Menjawab kriteria 2 juri secara harfiah (passing/pressing/shooting/stamina).
- **Progresi**: Lantern Cup 3 ronde (Quarter → Semi → Final) + 8 klub yang bisa dipilih + 4 lapangan festival (nama & kondisi berbeda: hujan gerimis, angin, malam) + 20 feats.
- **Feel (kriteria 3)**: pass meluncur dengan jejak, tembakan naik (bola membesar + bayangan mengecil = ketinggian), crowd (titik penonton di tribun) melompat + confetti + banner GOAL + screen shake, peluit via WebAudio synth.
- **Look (kriteria 4)**: pitch bergaris mow, marka lengkap (lingkaran tengah, kotak penalti, titik penalti, garis gawang), kit terbaca (Ember orange vs Harbor teal + nomor), bola putih-hitam terbaca saat cepat (jejak gerak), scoreboard besar (skor, jam pertandingan, ronde, Flow meter).
- **Struktur (kriteria 5)**: game/src/ satu file satu tugas, nama deskriptif: config.js, random.js, audio.js, input.js, world.js (fisika & state match), ai.js, tactics.js (formasi & Flow), render.js, crowd.js, shots.js, main.js.
- **Screenshot (4, 1280x800, via ?shot=)**: 1-kickoff (formasi awal, 0-0, 00:00), 2-play (aksi tengah lapangan, Flow meter terisi), 3-goal (banner GOAL + confetti + crowd melompat, 1-0), 4-fulltime (layar akhir + feats).
- **Tidak disalin**: tidak ada repo/kode/screenshot pemenang yang dibuka atau dipakai; hanya judul & pola (angka isi, progresi, tema) yang dipelajari dari leaderboard API publik.

## Identitas
- GitHub: permanaraya26-hash; make.fun: @swift-coyote-45; wallet claim: BAvym7Fsk8ng4TwKGyj5ZWKog1jkKu3yBTi2F1KPnWAS
- Repo: dibuat parent setelah verifikasi (bukan di slice ini). Entry dir: ~/workspace/makefun/best-soccer-game-20261207-1600/
