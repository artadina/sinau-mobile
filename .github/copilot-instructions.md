# Aturan Proyek Sinau Mobile

## Sumber kebenaran
- Kebutuhan: docs/BRD.md, docs/PRD.md, docs/ERD.md, docs/DECISIONS.md (dan docs/API.md bila ada).
- Jika tidak jelas atau bertentangan: JANGAN mengarang. Berhenti dan tanya.
- Beri komentar singkat berisi ID kebutuhan (mis. FR-L03, AC-05) pada kode penting.

## Aturan keras
- Hanya aplikasi Android untuk role Learner. Tidak ada fitur Admin atau Superadmin.
- Aplikasi TIDAK menghitung skor dan tidak menyimpan kunci jawaban; semua dari server.
- Tidak ada peringkat antar pengguna.
- Teks antarmuka bahasa Indonesia, bahasa awam, alur minim langkah, pesan error ramah.
- Tidak memakai dependency berbayar.
- Jangan menambah fitur di luar PRD.

## Cara kerja
- Kerjakan hanya tahap yang diminta. Tampilkan rencana file dulu.
- Akhiri dengan daftar FR/AC terpenuhi, belum, dan asumsi.

## Desain
- docs/design/sinau_learner_mobile_ui.html HANYA referensi gaya (palet, nuansa, daftar layar). Jangan menyalin tata letak persisnya, teks, atau data contohnya. Fitur dan isi mengikuti PRD.
- Pengguna: dewasa 25+ tahun, literasi digital terbatas. Utamakan: teks besar, area ketuk besar, satu tujuan per layar, label teks pada semua ikon, bahasa awam, alur sependek mungkin.
- Ukuran teks minimal: isi 17, keterangan 15, tidak ada teks di bawah 14; judul layar 24-26. Area ketuk minimal 48, tombol utama 52-56.
- Gunakan token dari src/theme (colors, typography, spacing). Dilarang menulis ukuran font, warna, atau jarak langsung di layar (hard-coded).
- Hormati ukuran font sistem dengan batas maxFontSizeMultiplier 1.3.