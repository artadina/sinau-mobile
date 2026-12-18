# Kontrak API Learner — Laravel Sanctum

Dokumen ini adalah kontrak API untuk alur Learner Android. Sumber kebutuhan: `PRD.md`, `BRD.md`, `ERD.md`, `ARCHITECTURE.md`, dan `DECISIONS.md`.

## Konvensi Umum

- Semua URL diawali `/api`.
- Format data: JSON.
- Header autentikasi: `Authorization: Bearer {token}`.
- Header JSON: `Accept: application/json`; tambahan `Content-Type: application/json` pada body JSON.
- `401` dipakai untuk token tidak ada/tidak valid atau login gagal.
- `403` dipakai untuk role tidak sesuai atau consent belum diberikan.
- `404` dipakai untuk data yang tidak ditemukan atau tidak boleh diakses oleh akun autentikasi.
- `422` dipakai untuk validasi atau kondisi bisnis yang ditolak.
- `429` dipakai untuk throttling.
- Semua URL dan error memakai bahasa Indonesia pada respons.
- Semua data yang terikat Learner dibatasi ke akun terautentikasi. Superadmin dan Admin tidak boleh memakai API Learner.

### Bentuk Error Validasi 422 Seragam

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "email": [
      "Email sudah digunakan oleh akun lain."
    ]
  }
}
```

Pesan `errors` harus selalu berisi nama field dan daftar pesan Indonesia. Field yang tidak bermasalah tidak boleh dikirim. Untuk satu field, pesan ditulis sebagai satu atau lebih string yang ramah.

### Bentuk Error Umum

```json
{
  "message": "Pesan Indonesia yang ramah."
}
```

Untuk akses tanpa consent pada endpoint belajar:

```json
{
  "message": "Anda perlu menyetujui penggunaan data sebelum mulai belajar.",
  "code": "consent_required"
}
```

---

## Bagian A — Akun Learner

### POST /api/register

**Tujuan:** Registrasi Learner terbuka. Role selalu `learner`; field `role` dari klien diabaikan dan tidak boleh menentukan role.  
**Auth:** Publik.  
**FR/AC:** FR-L01, FR-S01, AB-01, AB-15, AB-16; AC-02, AC-03.

**Body request**

```json
{
  "name": "Rani",
  "email": "rani@example.com",
  "password": "Rahasia123",
  "password_confirmation": "Rahasia123",
  "business_name": "Usaha Rani"
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `name` | Wajib, string, maksimal 100 karakter |
| `email` | Wajib, format email valid, unik |
| `password` | Wajib, string, minimal 8 karakter |
| `password_confirmation` | Wajib dan sama dengan `password` |
| `business_name` | Opsional, string, maksimal 150 karakter |
| `role` | Jika dikirim, diabaikan oleh server; tidak boleh mengubah role |

**Respons sukses `201 Created`**

```json
{
  "message": "Pendaftaran berhasil.",
  "data": {
    "user": {
      "id": 12,
      "name": "Rani",
      "email": "rani@example.com",
      "business_name": "Usaha Rani",
      "role": "learner",
      "consent_given": false,
      "consent_at": null
    },
    "token": "1|contoh-token-sanctum",
    "consent_required": true
  }
}
```

**Error**

- `422` email duplikat:

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "email": [
      "Email sudah digunakan oleh akun lain."
    ]
  }
}
```

- `422` validasi lain menggunakan format field yang sama.
- `429` jika registrasi dibatasi untuk mencegah penyalahgunaan. Pesan: `"Terlalu banyak percobaan. Silakan coba lagi beberapa saat."`

---

### POST /api/consent

**Tujuan:** Menandai bahwa Learner menyetujui penggunaan data. Server mengisi `consent_at` dengan waktu persetujuan. Data belajar tidak boleh dicatat sebelum consent aktif.  
**Auth:** Token Sanctum. Learner dengan role lain ditolak.  
**FR/AC:** FR-L02, AB-11, AC-04.

**Body request**

```json
{
  "consent_given": true
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `consent_given` | Wajib, boolean, hanya nilai `true` yang diterima |

**Respons sukses `200 OK`**

```json
{
  "message": "Persetujuan penggunaan data berhasil disimpan.",
  "data": {
    "consent_given": true,
    "consent_at": "2026-11-26T14:51:43+07:00",
    "consent_required": false
  }
}
```

**Error**

- `401`: `"Sesi login Anda sudah berakhir. Silakan login kembali."`
- `403`: role bukan Learner atau access dilakukan pada akun Learner yang ditolak middleware.
- `422`: format field sama. Contoh:

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "consent_given": [
      "Anda perlu mencentang persetujuan untuk melanjutkan."
    ]
  }
}
```

- `429`: `"Terlalu banyak percobaan. Silakan coba lagi beberapa saat."`

---

### POST /api/login

**Tujuan:** Login Learner dan menerbitkan token Sanctum. Akun `admin` dan `superadmin` ditolak dengan pesan umum yang sama dengan kredensial salah.  
**Auth:** Publik.  
**Throttle:** Ya.  
**FR/AC:** FR-L03, FR-S02, AB-02, EC-01; AC-05, AC-07.

**Body request**

```json
{
  "email": "rani@example.com",
  "password": "Rahasia123"
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `email` | Wajib, format email valid |
| `password` | Wajib |

**Respons sukses `200 OK`**

```json
{
  "message": "Login berhasil.",
  "data": {
    "user": {
      "id": 12,
      "name": "Rani",
      "email": "rani@example.com",
      "business_name": "Usaha Rani",
      "role": "learner",
      "consent_given": false,
      "consent_at": null
    },
    "token": "2|contoh-token-sanctum",
    "consent_required": true
  }
}
```

`consent_required` bernilai `false` bila `consent_given=true`.

**Error**

- `401` untuk email atau password salah, atau akun bukan Learner:

```json
{
  "message": "Email atau password tidak sesuai."
}
```

Pesan ini tidak boleh membedakan email tidak terdaftar, password salah, atau akun Admin/Superadmin.

- `422` untuk body tidak memenuhi validasi:

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "email": [
      "Email wajib diisi."
    ],
    "password": [
      "Password wajib diisi."
    ]
  }
}
```

- `429`: `"Terlalu banyak percobaan login. Silakan coba lagi beberapa saat."`

---

### POST /api/logout

**Tujuan:** Membatalkan token Sanctum yang sedang dipakai.  
**Auth:** Token Sanctum.  
**FR/AC:** FR-L03, AC-05.

**Body request:** Tidak ada.

**Respons sukses `200 OK`**

```json
{
  "message": "Anda berhasil keluar."
}
```

**Error**

- `401`: `"Sesi login Anda sudah berakhir. Silakan login kembali."`
- `403`: role selain Learner atau akses yang membatasi API Learner.

---

### GET /api/me

**Tujuan:** Mengambil data pengguna Learner yang terautentikasi beserta status consent.  
**Auth:** Token Sanctum.  
**FR/AC:** FR-L03, FR-L05, AB-11.

**Respons sukses `200 OK`**

```json
{
  "data": {
    "id": 12,
    "name": "Rani",
    "email": "rani@example.com",
    "business_name": "Usaha Rani",
    "role": "learner",
    "consent_given": true,
    "consent_at": "2026-11-26T14:51:43+07:00",
    "consent_required": false
  }
}
```

**Error**

- `401`: `"Sesi login Anda sudah berakhir. Silakan login kembali."`
- `403`: role selain Learner.

---

### PUT /api/profile

**Tujuan:** Mengubah nama dan nama usaha Learner. Email tidak dapat diubah melalui endpoint ini.  
**Auth:** Token Sanctum.  
**FR/AC:** FR-L05, AB-16.

**Body request**

```json
{
  "name": "Rani A.",
  "business_name": "Toko Rani"
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `name` | Wajib, string, maksimal 100 karakter |
| `business_name` | Opsional, string, maksimal 150 karakter |
| `email` | Jika dikirim, diabaikan atau ditolak; email tidak dapat diubah |

**Respons sukses `200 OK`**

```json
{
  "message": "Profil berhasil diperbarui.",
  "data": {
    "id": 12,
    "name": "Rani A.",
    "email": "rani@example.com",
    "business_name": "Toko Rani",
    "role": "learner",
    "consent_given": true,
    "consent_at": "2026-11-26T14:51:43+07:00",
    "consent_required": false
  }
}
```

**Error**

- `401`: `"Sesi login Anda sudah berakhir. Silakan login kembali."`
- `403`: role selain Learner.
- `422`: validasi field `name` atau `business_name` dalam format seragam.
- `429`: `"Terlalu banyak percobaan. Silakan coba lagi beberapa saat."`

---

### PUT /api/profile/password

**Tujuan:** Mengubah password dan mencabut semua token lain, sehingga perangkat lain yang terlogin dipaksa login kembali.  
**Auth:** Token Sanctum.  
**FR/AC:** FR-L05, AB-16.

**Body request**

```json
{
  "current_password": "Rahasia123",
  "password": "RahasiaBaru123",
  "password_confirmation": "RahasiaBaru123"
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `current_password` | Wajib, harus cocok dengan password akun |
| `password` | Wajib, string, minimal 8 karakter, berbeda dari password lama |
| `password_confirmation` | Wajib dan sama dengan `password` |

**Respons sukses `200 OK`**

```json
{
  "message": "Password berhasil diubah. Perangkat lain sudah keluar dari akun."
}
```

**Error**

- `401`: `"Sesi login Anda sudah berakhir. Silakan login kembali."`
- `403`: role selain Learner.
- `422` password lama salah:

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "current_password": [
      "Password saat ini tidak sesuai."
    ]
  }
}
```

- `422` untuk validasi `password` atau `password_confirmation`.
- `429`: `"Terlalu banyak percobaan ubah password. Silakan coba lagi beberapa saat."`

---

### POST /api/forgot-password

**Tujuan:** Meminta tautan reset password. Respons selalu sama untuk email terdaftar maupun tidak terdaftar.  
**Auth:** Publik.  
**Throttle:** Ya.  
**FR/AC:** FR-L04, BR-L03, NFR-05; AC-06.

**Body request**

```json
{
  "email": "rani@example.com"
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `email` | Wajib, format email valid |

**Respons sukses `200 OK`, untuk semua email**

```json
{
  "message": "Jika email terdaftar pada Sinau, tautan reset password telah dikirim."
}
```

Respons ini tidak boleh membocorkan apakah email terdaftar.

**Cara pemakaian Learner**

Learner menerima tautan reset pada email. Tautan membuka halaman web reset password yang sudah tersedia di aplikasi Sinau, bukan API mobile. Learner memasukkan password baru dan konfirmasi password di halaman tersebut. Tautan berlaku terbatas waktu dan hanya dapat dipakai sekali; setelah dipakai atau kedaluwarsa, tautan tidak dapat dipakai lagi.

Setelah reset berhasil, halaman web menampilkan:

```text
Password berhasil diubah, silakan kembali ke aplikasi Sinau
```

Learner tidak diarahkan ke panel Admin maupun panel Superadmin.

**Error**

- `422`:

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "email": [
      "Masukkan format email yang benar."
    ]
  }
}
```

- `429`: `"Terlalu banyak permintaan reset password. Silakan coba lagi beberapa saat."`

---

### DELETE /api/account

**Tujuan:** Learner mengonfirmasi password lalu meminta penghapusan akun. Pelaksanaan harus atomik: soft delete akun, anonimisasi identitas, anonimisasi nama dan isi konten forum milik Learner, cabut semua token, dan pertahankan catatan belajar tanpa identitas personal.  
**Auth:** Token Sanctum.  
**FR/AC:** FR-L06, AB-11, NFR-06, keputusan 6 pada `DECISIONS.md`; AC-43, EC-23.

**Body request**

```json
{
  "password": "Rahasia123"
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `password` | Wajib, harus cocok dengan password akun saat ini |

**Respons sukses `200 OK`**

```json
{
  "message": "Akun dan data personal Anda berhasil dihapus."
}
```

**Error**

- `401`: `"Sesi login Anda sudah berakhir. Silakan login kembali."`
- `403`: role selain Learner.
- `422` password salah atau tidak dikirim:

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "password": [
      "Password tidak sesuai."
    ]
  }
}
```

- `429`: `"Terlalu banyak percobaan. Silakan coba lagi beberapa saat."`

---

## Bagian B — Materi Pembelajaran

Semua endpoint di bagian ini membutuhkan Bearer token Sanctum milik akun ber-role `learner` dan consent yang sudah disetujui. Admin/Superadmin ditolak walaupun token mereka valid. Consent yang belum disetujui menghasilkan `403` dengan `code: "consent_required"`. Semua data progres dibatasi pada pengguna di token; request tidak menerima ID pengguna.

Modul tersedia hanya bila statusnya `published` dan tanggal hari ini berada di antara `active_from` dan `active_until` (inklusif). Unit yang ditampilkan atau diproses harus aktif. Unit berstatus `belum` bila belum memiliki baris progres, `sedang` bila memiliki progres yang belum selesai, dan `selesai` bila `is_completed=true`. Status tes adalah `belum`, `sedang`, atau `selesai`; post-test memakai `terkunci` sebelum semua unit aktif selesai, lalu `belum`/`sedang`/`selesai`. Durasi dan posisi video menggunakan detik.

| Method | URL | Tujuan | FR/AC |
|---|---|---|---|
| `GET` | `/api/modules` | Daftar modul aktif-terbit dengan progres, nama Admin pembuat, jumlah peminat unik, dan peringkat popularitas tanpa mengubah urutan progres | FR-L08, FR-L37, FR-L41, FR-L42; AB-08, AB-19; AC-14, AC-65, AC-75, AC-76 |
| `GET` | `/api/modules/trending` | Daftar modul aktif-terbit diurutkan berdasarkan jumlah Learner unik yang memulai pre-test, termasuk nama Admin pembuat | FR-L41, FR-L42; AB-19; AC-75, AC-76 |
| `GET` | `/api/modules/{module}` | Detail tujuan, nama Admin pembuat, unit aktif berurutan, status tes, progres, jumlah peminat unik, dan metadata izin/kesegaran unduhan | FR-L09, FR-L37, FR-L39, FR-L41, FR-L42; AB-03; AC-14, AC-65, AC-70, AC-75, AC-76 |
| `GET` | `/api/units/{unit}` | Materi unit aktif, data video aman, posisi terakhir, dan status selesai | FR-L10, FR-L11, FR-L12, FR-S07; AC-15, AC-16, AC-18, AC-19; EC-03 |
| `GET` | `/api/units/{unit}/reading.pdf` | Unduh PDF bacaan satu unit aktif sebagai attachment | FR-L39; AC-68, AC-69 |
| `GET` | `/api/modules/{module}/reading.pdf` | Unduh satu PDF gabungan bacaan seluruh unit aktif | FR-L39; AC-68, AC-69 |
| `PUT` | `/api/units/{unit}/progress` | Simpan posisi video terakhir untuk pemilik token | FR-S03, FR-L10; AC-15 |
| `POST` | `/api/units/{unit}/complete` | Tandai unit selesai, hitung ulang progres langkah modul, dan berikan unit aktif berikutnya | FR-L13, FR-L37; AC-17, AC-65 |
| `GET` | `/api/home` | Ambil unit terakhir dipelajari untuk kartu “Lanjutkan belajar” | FR-L14; AC-17 |
| `GET` | `/api/units/{unit}/material/images/{image}` | Ambil gambar privat yang dirujuk materi unit dari modul aktif-terbit | FR-L11; AB-08; AC-14, AC-45 |

### Kunci lintas-modul Learner

Jika Learner sudah membuat attempt pre-test di modul aktif, endpoint aktivitas modul lain ditolak dengan `403` dan `code: "module_locked"` sampai post-test modul aktif selesai. Cakupannya adalah akses materi/unit, simpan progres/penyelesaian unit, kuis, mulai atau melanjutkan tes, simpan/jalankan attempt tes, forum, unduhan bacaan, serta gambar materi. `GET /api/modules`, detail modul, informasi tes, progres, riwayat, dan hasil tes tetap dapat dibaca; daftar, detail, dan progres menyertakan `locked: true` untuk modul lain.

### GET /api/modules

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L08, FR-L37, FR-L40, FR-L41, FR-L42, AB-08, AB-19, AC-14, AC-65, AC-74, AC-75, AC-76.

**Respons sukses `200 OK`** — hanya modul published dalam periode aktif:

```json
{
  "data": [
    {
      "id": 8,
      "title": "Manajemen Rantai Pasok",
      "description": "Pelajari pengelolaan bahan baku dan persediaan.",
      "creator_name": "Ayu Pratama",
      "cover": "/storage/module-covers/supply-chain.jpg",
      "active_unit_count": 3,
      "estimated_duration": 900,
      "status": "in_progress",
      "locked": false,
      "learner_count": 24,
      "popularity_rank": 1,
      "progress_percentage": 40,
      "progress": {
        "completed_steps": 2,
        "total_steps": 5,
        "position_label": "Unit 2 dari 3"
      }
    }
  ]
}
```

`cover` adalah URL/path gambar sampul atau `null`. `active_unit_count` menghitung unit aktif saja. `estimated_duration` adalah jumlah durasi unit aktif yang memiliki durasi, dalam detik. `progress_percentage` menghitung langkah selesai dibagi jumlah langkah (pre-test + unit aktif + post-test), dibulatkan ke bilangan bulat. Langkah tes dihitung selesai bila ada attempt tes selesai. `progress` berisi jumlah langkah selesai/total dan label posisi; label dapat berupa `Menunggu pre-test`, `Unit 2 dari 3`, `Menunggu post-test`, atau `Selesai`. Progres dihitung dari keadaan terkini dan tidak disimpan; perubahan jumlah unit langsung mengubah denominator.

`status` modul bernilai `in_progress`, `not_started`, atau `completed`. `completed` berarti post-test selesai setelah seluruh unit aktif selesai, sesuai syarat lencana. `in_progress` berarti ada attempt pre-test (sedang atau selesai) atau baris progres unit aktif; selain itu `not_started`. Urutan respons: `in_progress` dengan aktivitas terbaru lebih dahulu, lalu `not_started`, lalu `completed`. Jika waktunya sama atau tidak ada aktivitas, ID modul menaik menjadi pemutus urutan yang stabil.
`locked` bernilai `true` bila Learner harus menyelesaikan modul aktif lain terlebih dahulu; modul tetap ditampilkan agar status dan progresnya dapat dilihat.
`learner_count` adalah jumlah akun Learner aktif yang berbeda dengan setidaknya satu attempt pre-test di modul, tanpa batas waktu; pengulangan attempt tidak menambah hitungan. `popularity_rank` adalah peringkat di antara seluruh modul aktif-terbit, jumlah lebih besar mendapat peringkat lebih tinggi dan ID modul menaik menjadi pemutus seri. Daftar ini tetap diurutkan menurut status/progres Learner; gunakan `/api/modules/trending` untuk urutan popularitas.
`creator_name` adalah nama tampilan Admin pembuat modul; untuk Admin yang dihapus, nilainya diberi akhiran `(akun dihapus)`. Field ini tidak memuat email atau data akun lainnya.

**Error:** `401` sesi tidak valid; `403` role bukan Learner atau consent belum diberikan (`consent_required`); `429` terlalu banyak permintaan.

### GET /api/modules/trending

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L41, FR-L42, AB-19, AC-75, AC-76.

Mengembalikan bentuk resource modul yang sama dengan `GET /api/modules`, diurutkan berdasarkan `learner_count` menurun dan ID modul menaik. Hanya modul published dalam periode aktif yang disertakan; seluruh daftar dikembalikan tanpa mengubah urutan default `GET /api/modules`. `learner_count` menghitung akun Learner yang tidak dihapus dengan minimal satu attempt pre-test (`type=pre`) sepanjang waktu. Attempt berulang dihitung satu kali; post-test dan role selain Learner tidak dihitung. Respons hanya memuat agregat dan tidak membocorkan ID atau identitas Learner. `creator_name` mengikuti format pada `GET /api/modules`.

**Error:** `401` sesi tidak valid; `403` role bukan Learner atau consent belum diberikan (`consent_required`); `429` terlalu banyak permintaan.

### GET /api/modules/{module}

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L09, FR-L37, FR-L39, FR-L40, FR-L41, FR-L42, AB-03, AB-08, AB-19, AC-14, AC-65, AC-68, AC-70, AC-74, AC-75, AC-76.

**Respons sukses `200 OK`**

```json
{
  "data": {
    "id": 8,
    "title": "Manajemen Rantai Pasok",
    "description": "Pelajari pengelolaan bahan baku dan persediaan.",
    "creator_name": "Ayu Pratama",
    "learning_objectives": "Mampu mengelola bahan baku dan persediaan.",
    "locked": false,
    "learner_count": 24,
    "progress_percentage": 40,
    "can_download_all": true,
    "content_updated_at": "2026-12-09T10:00:00+00:00",
    "progress": {
      "completed_steps": 2,
      "total_steps": 5,
      "position_label": "Unit 2 dari 3",
      "steps": [
        { "type": "pre_test", "label": "Pre-test", "status": "selesai", "locked": false },
        { "type": "unit", "unit_id": 21, "label": "Pemetaan pemasok", "status": "selesai", "locked": false },
        { "type": "unit", "unit_id": 22, "label": "Pengendalian stok", "status": "sedang", "locked": false },
        { "type": "unit", "unit_id": 23, "label": "Pencegahan waste", "status": "belum", "locked": false },
        { "type": "post_test", "label": "Post-test", "status": "belum", "locked": true }
      ]
    },
    "pre_test": { "status": "selesai" },
    "post_test": { "status": "terkunci" },
    "units": [
      { "id": 21, "title": "Pemetaan pemasok", "sequence_order": 1, "status": "selesai", "can_download": true },
      { "id": 22, "title": "Pengendalian stok", "sequence_order": 2, "status": "sedang", "can_download": true },
      { "id": 23, "title": "Pencegahan waste", "sequence_order": 3, "status": "belum", "can_download": true }
    ]
  }
}
```

`locked` bernilai `true` bila modul lain sedang aktif untuk Learner tersebut. `progress.steps` selalu berurutan pre-test, seluruh unit aktif, lalu post-test. Tiap langkah mempunyai `status` (`belum`, `sedang`, `selesai`) dan `locked`; status unit yang juga ada di `units` tetap menggunakan kontrak lama. `pre_test.status` dan `post_test.status` memakai nilai Indonesia (`belum`, `sedang`, `selesai`, atau `terkunci` untuk post-test). `can_download` bernilai `true` per unit aktif dan `can_download_all` bernilai `true` bila Learner sudah menyelesaikan pre-test dan modul tidak terkunci. `content_updated_at` adalah timestamp perubahan bacaan terbaru dalam modul sebagai ISO 8601, atau `null` bila tidak ada timestamp (termasuk data lama sebelum migration). Endpoint ini hanya mencantumkan unit aktif. Modul tidak ditemukan atau tidak tersedia (termasuk draft, belum aktif, dan kedaluwarsa) menghasilkan `404`.
`creator_name` adalah nama tampilan Admin pembuat modul; Admin yang dihapus memiliki akhiran `(akun dihapus)`. Tidak ada email atau data akun lain yang disertakan.

**Error:** `401`; `403` role/consent; `404` modul tidak ditemukan atau tidak tersedia; `429`.

### GET /api/units/{unit}

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L10, FR-L11, FR-L12, FR-S07, AB-03, AB-08; AC-14, AC-15, AC-16, AC-18, AC-19; EC-03.

**Respons sukses `200 OK`**

```json
{
  "data": {
    "id": 22,
    "module": { "id": 8, "title": "Manajemen Rantai Pasok" },
    "title": "Pengendalian stok",
    "learning_objective": "Menentukan jumlah stok yang sesuai.",
    "duration": 300,
    "reading_content": "<p>Periksa stok secara berkala.</p>",
    "video": { "type": "youtube", "video_id": "dQw4w9WgXcQ" },
    "last_video_pos": 75,
    "is_completed": false
  }
}
```

`reading_content` adalah HTML tersanitasi; referensi gambar privat memakai URL API `/api/units/{unit}/material/images/{image}` dan memerlukan Bearer token. Video YouTube dikirim sebagai ID 11 karakter tervalidasi server dan `type: "youtube"`; URL sumber tidak dikirim. URL file langsung dikirim sebagai `{ "type": "file", "url": "https://cdn.example.test/video.mp4" }`. `duration`, `learning_objective`, atau `last_video_pos` dapat `null` bila tidak tersedia; `is_completed` default `false`.

Unit yang sudah selesai boleh dibuka kembali tanpa batas. Bila modul unit tidak tersedia/terbit, unit nonaktif, atau pre-test modul belum selesai, request ditolak dengan `403` dan kode:

| `code` | Makna | Pesan ramah |
|---|---|---|
| `module_unavailable` | Modul belum/tidak lagi tersedia | `Materi ini belum dapat diakses saat ini.` |
| `unit_inactive` | Unit dinonaktifkan | `Unit ini sedang tidak tersedia.` |
| `pretest_required` | Pre-test modul belum selesai | `Selesaikan pre-test modul terlebih dahulu untuk membuka materi.` |
| `consent_required` | Consent belum disetujui | `Anda perlu menyetujui penggunaan data sebelum mulai belajar.` |

Unit yang tidak ditemukan menghasilkan `404`. Error `422` dengan `code: "video_unavailable"` berarti URL video tersimpan belum valid/aman untuk dikirim; pesan: `Video unit belum dapat diputar.` Error lainnya: `401`, `403` untuk role/consent/kondisi akses di atas, `429`.

### PUT /api/units/{unit}/progress

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-S03, FR-L10; AC-15.

**Body request**

```json
{ "last_video_pos": 75 }
```

`last_video_pos` wajib bilangan bulat minimal `0` (detik). Server melakukan upsert dengan kunci unik pengguna-token dan unit; update posisi tidak mengubah `is_completed`. Baris baru dimulai dengan `is_completed=false`.

**Respons sukses `200 OK`**

```json
{
  "message": "Posisi belajar berhasil disimpan.",
  "data": { "unit_id": 22, "last_video_pos": 75, "is_completed": false }
}
```

**Error:** `401`; `403` untuk role, consent, modul/unit tidak tersedia, atau `pretest_required`; `404` unit tidak ditemukan; `422` validasi field (format error seragam); `429`.

### POST /api/units/{unit}/complete

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L13, AB-03; AC-17.

**Body request:** tidak ada.

**Respons sukses `200 OK`** — panggilan berulang tetap sukses dan tidak menggandakan progres:

```json
{
  "message": "Unit berhasil ditandai selesai.",
  "data": {
    "unit_id": 22,
    "is_completed": true,
    "module_progress_percentage": 60,
    "next_unit": { "id": 23, "title": "Pencegahan waste" }
  }
}
```

`next_unit` adalah unit aktif berikutnya menurut `sequence_order`, atau `null` bila tidak ada. Unit hanya dapat ditandai selesai setelah attempt kuis unit terbaru mencapai passing grade 50; tanpa kuis atau dengan skor di bawah 50, respons `403 unit_quiz_not_passed` dan unit berikutnya tetap terkunci. Persentase memakai urutan langkah pre-test + unit aktif + post-test seperti `GET /api/modules`; kuis unit/rollback tidak mengurangi atau menambah langkah selesai. Error: `401`; `403` untuk role, consent, modul/unit tidak tersedia, pre-test belum selesai, atau kuis belum lulus; `404` unit tidak ditemukan; `429`.

### GET /api/home

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L14; AC-17.

**Respons sukses `200 OK`**

```json
{
  "data": {
    "continue_learning": {
      "unit_id": 22,
      "unit_title": "Pengendalian stok",
      "module_id": 8,
      "module_title": "Manajemen Rantai Pasok",
      "remaining_duration": 225
    }
  }
}
```

Unit terakhir adalah progres milik pemilik token dengan `updated_at` paling baru. Modul yang tidak published/dalam periode aktif dan unit nonaktif diabaikan. `remaining_duration` adalah sisa durasi dalam detik (minimal `0`), atau `null` bila durasi unit tidak diketahui. Jika tidak ada progres yang dapat ditampilkan, `continue_learning` bernilai `null`.

**Error:** `401`; `403` role atau consent; `429`.

### GET /api/units/{unit}/material/images/{image}

**Auth:** Wajib Bearer token Learner dan consent; tidak publik. Ini mengikuti `auth:sanctum` + role Learner pada arsitektur, ditambah pemeriksaan consent endpoint belajar. Gambar hanya dapat diambil bila modul unit published dalam periode aktif dan nama gambar dirujuk oleh materi unit tersebut; gambar dari modul draft/tidak tersedia tidak dapat diakses.

**Respons sukses `200 OK`:** byte gambar inline (`Content-Type: image/jpeg` atau `image/png`, `X-Content-Type-Options: nosniff`), bukan JSON.

**Error:** `401`; `403` role atau consent; `404` gambar tidak ditemukan, tidak dirujuk materi, atau modul tidak tersedia; `429`.

---

Semua endpoint di Bagian B tidak pernah mengirim skor, kunci jawaban, atau pembahasan soal. Endpoint gambar juga tidak mengizinkan akses lintas ke modul yang tidak tersedia. Respons error validasi `422` mengikuti format seragam di bagian Konvensi Umum.

---

## Bagian C — Evaluasi

Semua endpoint di bagian ini butuh token Learner dan consent. Tanpa consent, respons `403` dengan `code: "consent_required"`.

| Method | URL | Tujuan | FR/AC |
|---|---|---|---|
| `GET` | `/api/modules/{module}/tests/{type}` | Informasi pembuka, status pengerjaan, dan status kunci untuk pre/post; `type=pre|post` | FR-L17, FR-L18, FR-L19; AC-19, AC-20, AC-27 |
| `POST` | `/api/modules/{module}/tests/{type}/start` | Memulai atau melanjutkan satu pengerjaan milik Learner; pre hanya satu selesai, post dapat mulai ulang | FR-L22, FR-L23, AB-05; AC-21, AC-29 |
| `PUT` | `/api/test-attempts/{attempt}/answers` | Autosave satu atau beberapa jawaban milik pengerjaan itu | FR-L22, AB-17; AC-21 |
| `POST` | `/api/test-attempts/{attempt}/finish` | Menyelesaikan pengerjaan, menghitung skor di server dalam satu transaksi, dan mengembalikan koreksi setelah selesai | FR-L20, FR-L21, FR-L22, NFR-09; AC-22, AC-28, AC-77 |
| `GET` | `/api/test-attempts/{attempt}/result` | Hasil setelah selesai dengan jawaban dan pembahasan untuk pre-test maupun post-test | FR-L20, FR-L21; AC-28, AC-77 |
| `GET` | `/api/units/{unit}/quiz` | Memuat kuis 3–5 soal milik unit | FR-L28; AC-24, AC-25 |
| `POST` | `/api/units/{unit}/quiz/submit` | Mengirim semua jawaban kuis sekali jalan dan menyimpan satu attempt latihan | FR-L29, FR-L30, AB-04; AC-25, AC-26 |

`type` selain `pre` atau `post` ditolak `404`. Modul draft/tidak aktif menghasilkan `404`. Semua soal sebelum tes selesai atau kuis sebelum submit hanya memuat `id`, `question_text`, `question_format`, `options`, dan posisi soal. Field `correct_key`, `correct_keys`, dan `explanation` tidak boleh ada pada respons sebelum submit. Hasil pre-test dan post-test yang selesai memuat `learner_answers`, `correct_keys`, `is_correct`, `credit`, serta `explanation` per soal. Hasil submit kuis juga memuat kunci dan pembahasan. Skor tes dan kuis dihitung dari jawaban yang diberikan; pilihan checkbox mendapat kredit parsial sesuai AB-17.

### GET /api/modules/{module}/tests/{type}

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L17, FR-L18, FR-L19; AB-05; AC-19, AC-20, AC-27.

**Respons sukses `200 OK`**

```json
{
  "data": {
    "type": "pre",
    "title": "Pre-test Manajemen Rantai Pasok",
    "question_count": 5,
    "estimated_minutes": 10,
    "status": "belum_mulai",
    "locked": false,
    "module_locked": false,
    "pre_test_notice": "Ini hanya untuk mengetahui pemahaman awalmu, bukan penilaian",
    "attempt_id": null
  }
}
```

Untuk post-test yang terkunci:

```json
{
  "data": {
    "type": "post",
    "title": "Post-test Manajemen Rantai Pasok",
    "question_count": 5,
    "estimated_minutes": 10,
    "status": "terkunci",
    "locked": true,
    "remaining_active_units": 2,
    "message": "Selesaikan 2 unit tersisa untuk membuka post-test.",
    "hint": "Kembali ke materi, lalu tandai setiap unit sebagai selesai."
  }
}
```

Status bernilai `belum_mulai`, `sedang_berjalan`, `selesai`, atau `terkunci`. Pre-test yang selesai tidak dapat dimulai lagi. Post-test selesai dapat dipergunakan hanya untuk menampilkan status; memulai akan membuat pengerjaan baru.
`module_locked` bernilai `true` dan `locked` bernilai `true` bila modul lain sedang aktif; endpoint informasi ini tetap mengembalikan `200` agar aplikasi dapat menampilkan status terkunci.

**Error:** `401`; `403` consent/role; `404` modul tidak published/dalam periode aktif atau `type` tidak valid; `429`.

### POST /api/modules/{module}/tests/{type}/start

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L17, FR-L18, FR-L22, FR-L23; AB-05, NFR-09; AC-21, AC-27, AC-29.

**Body request:** tidak ada.

**Respons sukses `200 OK` atau `201 Created`**

```json
{
  "message": "Pengerjaan tes dilanjutkan.",
  "data": {
    "attempt_id": 41,
    "type": "pre",
    "status": "sedang_berjalan",
    "questions": [
      {
        "id": 301,
        "position": 1,
        "question_text": "Apa langkah pertama?",
        "question_format": "multiple_choice",
        "options": {"A": "Memeriksa kebutuhan", "B": "Membeli stok", "C": "Menunggu laporan"}
      }
    ],
    "answers": {
      "301": ["A"]
    }
  }
}
```

Server memilih tepat jumlah soal yang dikonfigurasi. Bila `shuffle_questions=true`, urutan acak ditentukan saat attempt dibuat dan dipertahankan saat dilanjutkan. Jawaban awal kosong memakai `[]`; satu baris `test_attempt_answers` dibuat untuk setiap soal yang dipilih. Respons tidak memuat `correct_key`, `correct_keys`, atau `explanation`.

**Error:** `403` modul lain sedang aktif (`module_locked`), post-test terkunci (`post_test_locked`), atau role/consent; `404` modul/tipe tidak ditemukan; `422` `pretest_already_done` atau `insufficient_questions`; `429`.

Contoh pre-test sudah selesai:

```json
{
  "message": "Pre-test modul ini sudah pernah diselesaikan dan tidak dapat diulang.",
  "code": "pretest_already_done"
}
```

Contoh bank soal kurang:

```json
{
  "message": "Bank soal modul belum memiliki cukup soal untuk tes ini.",
  "code": "insufficient_questions",
  "required": 5,
  "available": 3
}
```

### PUT /api/test-attempts/{attempt}/answers

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L22, AB-17, AB-05; AC-21.

**Body request**

```json
{
  "answers": [
    {"question_id": 301, "selected_keys": ["A"]},
    {"question_id": 302, "selected_keys": ["B", "C"]}
  ]
}
```

Klien dapat mengirim satu atau beberapa jawaban. Untuk pilihan tunggal atau benar/salah, `selected_keys` dapat berisi nol atau satu kunci. Untuk soal pilihan ganda/benar-salah, gunakan `selected_key` tunggal sebagai alternatif kompatibel:

```json
{"question_id": 301, "selected_key": "A"}
```

Jawaban kosong boleh disimpan sebagai array kosong. `question_id` harus termasuk dalam kumpulan soal attempt; kunci harus valid untuk format soal.

**Respons sukses `200 OK`**

```json
{
  "message": "Jawaban berhasil disimpan.",
  "data": {
    "attempt_id": 41,
    "saved_question_ids": [301, 302],
    "status": "sedang_berjalan"
  }
}
```

**Error:** `401`; `403` role/consent atau attempt bukan milik pemilik token; `404` attempt tidak ditemukan untuk pemilik token; `422` validasi/soal diluar pengerjaan, format error seragam atau kode `question_outside_attempt`; `429`.

### POST /api/test-attempts/{attempt}/finish

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L20, FR-L21, FR-L36, NFR-09, AB-05; AC-22, AC-28, AC-63, AC-64, AC-77.

**Body request:** tidak ada. Klien harus mengonfirmasi soal kosong sebelum memanggil endpoint.

**Respons sukses `200 OK`**

```json
{
  "message": "Pengerjaan tes selesai.",
  "data": {
    "attempt_id": 41,
    "type": "pre",
    "status": "selesai",
    "score": 75.00,
    "appreciation": "Terima kasih sudah menyelesaikan tes.",
    "results": [
      {
        "question_id": 301,
        "position": 1,
        "question_text": "Apa langkah pertama?",
        "options": {"A": "Memeriksa kebutuhan", "B": "Membeli stok", "C": "Menunggu laporan"},
        "learner_answers": ["A"],
        "correct_keys": ["A"],
        "is_correct": true,
        "credit": 1.0,
        "explanation": "Memeriksa kebutuhan adalah langkah awal."
      }
    ],
    "badge": null,
    "certificates": null
  }
}
```

Untuk penyelesaian pertama post-test yang memenuhi semua unit aktif dan post-test, respons memuat lencana dan sertifikat modul baru:

```json
{
  "message": "Pengerjaan tes selesai.",
  "data": {
    "attempt_id": 2,
    "type": "post",
    "status": "selesai",
    "score": 0,
    "appreciation": "Terima kasih sudah menyelesaikan tes.",
    "results": [
      {
        "question_id": 1,
        "position": 1,
        "question_text": "Soal post 1",
        "options": {
          "A": "Benar",
          "B": "Salah",
          "C": "Lainnya"
        },
        "learner_answers": [],
        "correct_keys": ["A"],
        "is_correct": false,
        "credit": 0,
        "explanation": "Pembahasan post 1."
      },
      {
        "question_id": 2,
        "position": 2,
        "question_text": "Soal post 2",
        "options": {
          "A": "Benar",
          "B": "Salah",
          "C": "Lainnya"
        },
        "learner_answers": [],
        "correct_keys": ["A"],
        "is_correct": false,
        "credit": 0,
        "explanation": "Pembahasan post 2."
      }
    ],
    "badge": {
      "id": 1,
      "module": {
        "id": 1,
        "title": "Modul 6b116df535f08"
      },
      "earned_at": "2026-12-03T13:26:13+00:00"
    },
    "certificates": {
      "module": {
        "id": 41,
        "type": "module",
        "certificate_number": "SIN-2026-7F3X9Q2A1B8C",
        "learner_name": "Rani",
        "module_title": "Modul 6b116df535f08",
        "issued_at": "2026-12-03T13:26:13+00:00",
        "download_url": "/api/certificates/41/pdf"
      },
      "milestone": null
    }
  }
}
```

Pada post-test baru yang diulang setelah lencana dan sertifikat modul sudah ada, respons tetap memuat hasil pengerjaan tetapi `badge` dan `certificates` bernilai `null`. Pemanggilan ulang attempt pertama yang menerbitkan sertifikat mengembalikan snapshot sertifikat yang sama. Ini berarti pengerjaan baru dicatat tanpa menerbitkan lencana atau sertifikat ulang:

```json
{
  "message": "Pengerjaan tes selesai.",
  "data": {
    "attempt_id": 3,
    "type": "post",
    "status": "selesai",
    "score": 0,
    "appreciation": "Terima kasih sudah menyelesaikan tes.",
    "results": [
      {
        "question_id": 1,
        "position": 1,
        "question_text": "Soal post 1",
        "options": {
          "A": "Benar",
          "B": "Salah",
          "C": "Lainnya"
        },
        "learner_answers": [],
        "correct_keys": ["A"],
        "is_correct": false,
        "credit": 0,
        "explanation": "Pembahasan post 1."
      },
      {
        "question_id": 2,
        "position": 2,
        "question_text": "Soal post 2",
        "options": {
          "A": "Benar",
          "B": "Salah",
          "C": "Lainnya"
        },
        "learner_answers": [],
        "correct_keys": ["A"],
        "is_correct": false,
        "credit": 0,
        "explanation": "Pembahasan post 2."
      }
    ],
    "badge": null,
    "certificates": null
  }
}
```

Skor = jumlah nilai jawaban benar dibagi jumlah soal diberikan × 100, dibulatkan 2 desimal. Jawaban kosong bernilai salah. Untuk checkbox, nilai jawaban adalah jumlah kunci benar dipilih dibagi seluruh kunci benar, tanpa poin dari pilihan salah. Penyimpanan score, is_correct, dan completed_at dilakukan satu transaksi. Panggilan ulang attempt yang sudah selesai bersifat idempotent dan mengembalikan hasil yang sama.

**Error:** `401`; `403` role/consent atau attempt bukan milik pemilik token; `404` attempt tidak ditemukan; `429`.

### GET /api/test-attempts/{attempt}/result

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L20, FR-L21; AB-05; AC-28, AC-77.

**Respons sukses `200 OK`:** bentuk data sama dengan respons finish. Jika attempt belum selesai menghasilkan `403` dengan `code: "attempt_not_finished"` dan pesan `"Hasil tes baru tersedia setelah pengerjaan diselesaikan."`

**Error:** `401`; `403` role/consent, attempt bukan milik pemilik, atau belum selesai; `404` attempt tidak ditemukan; `429`.

### GET /api/units/{unit}/quiz

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L28, AB-04; AC-24, AC-25.

**Respons sukses `200 OK`**

```json
{
  "data": {
    "unit_id": 22,
    "title": "Kuis: Pengendalian stok",
    "question_count": 4,
    "questions": [
      {
        "id": 501,
        "position": 1,
        "question_text": "Stok aman ditentukan dengan...",
        "question_format": "multiple_choice",
        "options": {"A": "Memperhatikan kebutuhan", "B": "Menebak"}
      }
    ]
  }
}
```

Unit harus aktif dan modulnya published; pre-test modul harus sudah selesai seperti Bagian B. Unit dikembalikan dengan 3–5 soal. Respons tidak memuat kunci atau pembahasan.

**Error:** `401`; `403` role/consent atau unit tidak tersedia/pre-test belum selesai; `404` unit tidak ditemukan; `422` kuis tidak memiliki 3–5 soal dengan `code: "invalid_quiz_question_count"`; `429`.

### POST /api/units/{unit}/quiz/submit

**Auth:** Bearer token Learner + consent.
**FR/AC:** FR-L29, FR-L30, AB-04, AB-17; AC-25, AC-26.

**Body request**

```json
{
  "answers": [
    {"question_id": 501, "selected_keys": ["A"]},
    {"question_id": 502, "selected_keys": ["B", "C"]}
  ]
}
```

Semua soal kuis harus dikirim. Format dan validasi sama dengan autosave tes; jawaban yang kosong dapat dikirim sebagai array kosong. Untuk kuis yang kurang memuaskan (skor di bawah passing grade 50), respons tetap menyimpan attempt dan menawarkan rollback. Nilai 50 atau lebih dinyatakan lulus; unit berikutnya baru dapat dibuka setelah attempt kuis terbaru unit saat ini mencapai minimal 50.

**Respons sukses `200 OK`**

```json
{
  "message": "Kuis unit selesai.",
  "data": {
    "attempt_id": 77,
    "unit_id": 22,
    "score": 50.00,
    "results": [
      {
        "question_id": 501,
        "question_text": "Stok aman ditentukan dengan...",
        "options": {"A": "Memperhatikan kebutuhan", "B": "Menebak"},
        "learner_answers": ["A"],
        "correct_keys": ["A"],
        "is_correct": true,
        "explanation": "Menentukan kebutuhan adalah dasar pengendalian stok."
      }
    ],
    "satisfactory": false,
    "passed": false,
    "passing_grade": 50,
    "return_to_material": true,
    "hint": "Lihat kembali materi unit, lalu ulangi kuis kapan saja."
  }
}
```

Skor kuis memakai rumus yang sama dengan tes; kuis unit tidak mengubah `test_attempts`, status selesai unit, atau kunci pembuka unit berikutnya. Setiap submit disimpan sebagai baris baru `unit_quiz_attempts`.

**Error:** `401`; `403` role/consent atau unit tidak tersedia/pre-test belum selesai; `404` unit tidak ditemukan; `422` validasi atau soal diluar unit/kunci tidak valid/soal kuis tidak lengkap; `429`.

---

## Bagian D — Riwayat, Progres, Lencana, dan Sertifikat

Semua endpoint riwayat, progres, dan lencana memerlukan Bearer token Sanctum milik akun ber-role `learner` dan consent yang sudah disetujui. Admin/Superadmin ditolak walaupun token mereka valid. Consent yang belum disetujui menghasilkan `403` dengan `code: "consent_required"`. Semua data dibatasi pada pengguna di token; request tidak menerima ID pengguna.

| Method | URL | Tujuan | FR/AC |
|---|---|---|---|
| `GET` | `/api/progress` | Daftar progres, skor, dan lencana per modul terbit | FR-L26, FR-L27; AC-17, AC-30 |
| `GET` | `/api/history/modules/{module}` | Riwayat selesai per modul, nilai perbandingan grafik, dan status unit | FR-L24, FR-L25; AC-28, AC-29, AC-30 |
| `GET` | `/api/badges` | Daftar lencana milik pengguna terautentikasi | FR-L27; AB-10; AC-28, AC-30 |
| `GET` | `/api/certificates` | Daftar sertifikat milik pengguna terautentikasi | FR-L36; AC-63, AC-64 |
| `GET` | `/api/certificates/{certificate}` | Detail sertifikat milik pengguna terautentikasi | FR-L36; AC-63 |
| `GET` | `/api/certificates/{certificate}/pdf` | Unduh PDF sertifikat dari snapshot penerbitan | FR-L36; AC-63 |
| `POST` | `/api/certificates/verify` | Verifikasi publik memakai nomor dan kode rahasia | FR-L36; AC-63 |

### GET /api/progress

Mengembalikan semua modul `published` dalam periode aktif, masing-masing satu kali, beserta ringkasan progres Learner. `data` selalu berupa daftar; modul yang belum memiliki progres atau riwayat tetap memuat skor `null` dan status tes yang sesuai. Daftar hanya kosong bila tidak ada modul terbit yang tersedia. Urutannya sama dengan `GET /api/modules`: `in_progress` (aktivitas terbaru dahulu), `not_started`, kemudian `completed`; ID modul menaik memutus hasil dengan prioritas dan waktu aktivitas sama.

**Respons sukses `200 OK`:** `data` adalah array dengan bentuk berikut.

| Field | Tipe | Keterangan |
|---|---|---|
| `module` | object | `{id: integer, title: string}` |
| `status` | string | `in_progress`, `not_started`, atau `completed`, mengikuti definisi dan syarat lencana di `GET /api/modules` |
| `locked` | boolean | `true` bila modul lain sedang aktif untuk Learner ini |
| `progress_percent` | integer | Persentase langkah pre-test + unit aktif + post-test selesai dibagi total langkah, dibulatkan |
| `progress` | object | `completed_steps`, `total_steps`, `position_label`, dan `steps` berisi status langkah |
| `units_completed` | integer | Jumlah unit aktif yang selesai |
| `units_total` | integer | Jumlah seluruh unit aktif |
| `pre_test.status` | string | `not_started`, `in_progress`, atau `completed` |
| `post_test.status` | string | `locked`, `not_started`, `in_progress`, atau `completed` |
| `post_test.units_remaining` | integer | Unit aktif yang belum selesai saat post-test `locked`; selain itu selalu `0` |
| `pre_score` | number atau `null` | Skor pre-test selesai yang dipakai untuk perbandingan; maksimal 2 angka desimal |
| `post_score` | number atau `null` | Skor post-test selesai terbaru yang dipakai untuk perbandingan; maksimal 2 angka desimal |
| `score_difference` | number atau `null` | `post_score - pre_score` bila kedua skor tersedia; maksimal 2 angka desimal |
| `attempt_count` | integer | Jumlah pengerjaan pre/post yang sudah selesai pada modul |
| `badge` | object atau `null` | Lencana modul dengan bentuk objek lencana di bawah |

Status unit mengikuti aturan Bagian B: tanpa baris progres berarti belum dimulai, progres yang belum selesai berarti sedang berjalan, dan `is_completed=true` berarti selesai. Seluruh hitungan unit dan persentase hanya memakai unit aktif.

Skor pre/post dan selisih menggunakan aturan pemilihan pengerjaan terbaru yang sama dengan rekap Admin. Skor yang belum tersedia bernilai JSON `null`; semua skor dan selisih dikirim sebagai angka JSON, bukan string.

Contoh respons dari test fitur:

```json
{
  "data": [
    {
      "module": {
        "id": 1,
        "title": "Modul Riwayat 6b116df826454"
      },
      "status": "in_progress",
      "progress_percent": 75,
      "progress": {
        "completed_steps": 3,
        "total_steps": 4,
        "position_label": "Unit 2 dari 2",
        "steps": [
          { "type": "pre_test", "label": "Pre-test", "status": "selesai", "locked": false },
          { "type": "unit", "unit_id": 1, "label": "Unit 1", "status": "selesai", "locked": false },
          { "type": "unit", "unit_id": 2, "label": "Unit 2", "status": "belum", "locked": false },
          { "type": "post_test", "label": "Post-test", "status": "selesai", "locked": true }
        ]
      },
      "units_completed": 1,
      "units_total": 2,
      "pre_test": {
        "status": "completed"
      },
      "post_test": {
        "status": "locked",
        "units_remaining": 1
      },
      "pre_score": 50,
      "post_score": 83.25,
      "score_difference": 33.25,
      "attempt_count": 3,
      "badge": null
    }
  ]
}
```

### GET /api/history/modules/{module}

Mengembalikan riwayat milik pengguna token untuk satu modul yang dapat diakses Learner. Modul draft atau modul yang tidak tersedia menghasilkan `404`. Riwayat kosong tetap menghasilkan respons `200` dengan daftar `attempts` dan `units` sesuai keadaan modul serta bagian perbandingan dan lencana yang belum tersedia bernilai `null`.

**Respons sukses `200 OK`:** `data` berupa object dengan field berikut.

| Field | Tipe | Keterangan |
|---|---|---|
| `module` | object | `{id: integer, title: string}` |
| `attempts` | array | Semua pengerjaan pre/post yang telah selesai milik pengguna pada modul; urutan terbaru dahulu |
| `attempts[].id` | integer | ID pengerjaan |
| `attempts[].type` | string | `pre` atau `post` |
| `attempts[].score` | number | Skor pengerjaan, maksimal 2 angka desimal |
| `attempts[].completed_at` | string | Waktu selesai ISO 8601 beserta offset waktu |
| `attempts[].used_for_comparison` | boolean | `true` untuk pengerjaan yang dipakai dalam nilai pre/post grafik |
| `comparison` | object | Nilai untuk grafik, berisi `pre_score`, `post_score`, `score_difference`, `pre_attempt_id`, dan `post_attempt_id` |
| `comparison.pre_score` | number atau `null` | Skor pre-test selesai yang dipilih |
| `comparison.post_score` | number atau `null` | Skor post-test selesai terbaru yang dipilih |
| `comparison.score_difference` | number atau `null` | Selisih post dikurangi pre; `null` bila salah satu skor belum tersedia |
| `comparison.pre_attempt_id` | integer atau `null` | ID pengerjaan pre-test yang dipilih |
| `comparison.post_attempt_id` | integer atau `null` | ID pengerjaan post-test yang dipilih |
| `units` | array | Unit aktif dalam urutan modul |
| `units[].id` | integer | ID unit |
| `units[].title` | string | Judul unit |
| `units[].status` | string | `not_started`, `in_progress`, atau `completed` |
| `badge` | object atau `null` | Lencana modul bila sudah diberikan |

Semua pengerjaan selesai disertakan meskipun tidak dipakai dalam perbandingan. Pengerjaan terbaru dipilih menurut `completed_at`; jika waktunya sama, ID pengerjaan terbesar menang, sesuai [AdminResultsService.php](/D:/KULIAH/xampp/htdocs/sinau_backend/app/Services/AdminResultsService.php). Hanya skor dan attempt ID yang terpilih memiliki nilai; masing-masing bagian bernilai `null` bila belum ada pengerjaan selesai yang sesuai. Hanya unit aktif yang dicantumkan.

Contoh respons dari test fitur:

```json
{
  "data": {
    "module": {
      "id": 1,
      "title": "Modul Riwayat 6b116df67f55e"
    },
    "attempts": [
      {
        "id": 4,
        "type": "post",
        "score": 85,
        "completed_at": "2026-12-02T13:26:14+00:00",
        "used_for_comparison": true
      },
      {
        "id": 3,
        "type": "post",
        "score": 75,
        "completed_at": "2026-12-02T13:26:14+00:00",
        "used_for_comparison": false
      },
      {
        "id": 2,
        "type": "post",
        "score": 70,
        "completed_at": "2026-12-01T13:26:14+00:00",
        "used_for_comparison": false
      },
      {
        "id": 1,
        "type": "pre",
        "score": 60,
        "completed_at": "2026-11-28T13:26:14+00:00",
        "used_for_comparison": true
      }
    ],
    "comparison": {
      "pre_score": 60,
      "post_score": 85,
      "score_difference": 25,
      "pre_attempt_id": 1,
      "post_attempt_id": 4
    },
    "units": [
      {
        "id": 1,
        "title": "Unit 1",
        "status": "in_progress"
      },
      {
        "id": 2,
        "title": "Unit 2",
        "status": "not_started"
      }
    ],
    "badge": null
  }
}
```

### GET /api/badges

Mengembalikan hanya lencana milik pengguna terautentikasi. `data` selalu berupa daftar dan kosong bila pengguna belum memperoleh lencana.

**Respons sukses `200 OK`:** `data` adalah array berisi objek lencana dengan bentuk yang sama di semua endpoint:

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | integer | ID lencana |
| `module` | object | `{id: integer, title: string}` |
| `earned_at` | string | Waktu perolehan ISO 8601 beserta offset waktu |

Contoh respons dari test fitur:

```json
{
  "data": [
    {
      "id": 1,
      "module": {
        "id": 1,
        "title": "Modul Riwayat 6b116df411933"
      },
      "earned_at": "2026-12-03T13:26:12+00:00"
    }
  ]
}
```

### GET /api/certificates

**Auth:** Bearer token Learner + consent. Hanya sertifikat milik pemegang token yang dikembalikan. Data tidak memuat skor atau kode verifikasi.

**Respons sukses `200 OK`**

```json
{
  "data": [
    {
      "id": 41,
      "type": "module",
      "certificate_number": "SIN-2026-7F3X9Q2A1B8C",
      "learner_name": "Rani",
      "module_title": "Manajemen Rantai Pasok",
      "issued_at": "2026-12-09T10:00:00+00:00",
      "download_url": "/api/certificates/41/pdf"
    },
    {
      "id": 52,
      "type": "milestone",
      "certificate_number": "SIN-2026-8C1A2B3D4E5F",
      "learner_name": "Rani",
      "module_title": "Sertifikat Penyelesaian 3 Modul",
      "issued_at": "2026-12-09T10:00:00+00:00",
      "download_url": "/api/certificates/52/pdf"
    }
  ]
}
```

`type` bernilai `module` atau `milestone`. `GET /api/certificates/{certificate}` mengembalikan satu objek dengan bentuk yang sama; ID sertifikat pengguna lain dibalas `404`. `GET /api/certificates/{certificate}/pdf` mengembalikan `application/pdf` sebagai attachment dan memakai snapshot nama/judul/tanggal, sehingga tetap berfungsi setelah modul diarsipkan atau judulnya berubah. Semua endpoint privat mensyaratkan role Learner dan consent.

### POST /api/certificates/verify

**Auth:** Publik. **Throttle:** 10 request per menit per IP.

**Body request**

```json
{
  "certificate_number": "SIN-2026-7F3X9Q2A1B8C",
  "verification_code": "a1b2c3d4e5f678901234567890abcdef"
}
```

**Respons sukses `200 OK`** — hanya nama Learner, judul/ambang, dan waktu terbit:

```json
{
  "data": {
    "learner_name": "Rani",
    "module_title": "Manajemen Rantai Pasok",
    "issued_at": "2026-12-09T10:00:00+00:00"
  }
}
```

Nomor atau kode yang tidak cocok menghasilkan `404` dengan pesan umum. Body tidak valid menghasilkan `422`; batas request menghasilkan `429`. Tidak ada skor, nilai tes, nomor sertifikat, atau kode verifikasi pada response publik.

Sertifikat modul diterbitkan idempotent pada transaksi penyelesaian post-test saat semua unit aktif dan post-test selesai—tanpa ambang nilai. Setelah jumlah sertifikat modul berbeda mencapai `config('certificates.milestone_module_threshold')` (default `3`), milestone satu kali diterbitkan dengan judul mengikuti ambang. Backfill lama dijalankan dengan `php artisan certificates:backfill` dan aman diulang.

### Objek lencana dan aturan pemberian

Objek lencana selalu berbentuk `{id, module: {id, title}, earned_at}`. Lencana diberikan satu kali per Learner per modul saat post-test modul selesai dan semua unit aktif telah selesai. Pemberian lencana dan penyelesaian attempt post-test dilakukan dalam satu transaksi. Unique `(user_id, module_id)` mencegah lencana ganda; pengulangan post-test tidak memberikan lencana lagi. Respons finish post-test di Bagian C tetap memakai nama field `badge`; objeknya mengikuti bentuk di atas, dan bernilai `null` bila tidak ada lencana baru yang diberikan pada pengerjaan tersebut.

Pemilihan skor pre/post memakai aturan rekap Admin melalui service/query yang sama: pre-test selesai, post-test selesai terbaru, dan selisih `post - pre` hanya bila keduanya tersedia. Semua skor, termasuk skor di daftar attempts, dikirim sebagai angka JSON dengan maksimal 2 angka desimal; waktu dikirim sebagai ISO 8601 dengan offset waktu.

Tidak ada endpoint atau field untuk peringkat, urutan peringkat, atau perbandingan antar pengguna. Data historis tidak dihapus saat modul berubah menjadi draft, tetapi modul draft tidak muncul di `/api/progress` dan endpoint riwayat modul tersebut menghasilkan `404`.

**Error umum:** `401` token tidak ada/tidak valid/dicabut; `403` role bukan Learner atau consent belum diberikan (`code: "consent_required"`); `404` modul tidak ditemukan atau tidak tersedia; `429` terlalu banyak permintaan.

### Forum Learner

**Auth:** Bearer token Sanctum Learner + consent. Admin/Superadmin tidak dapat memakai endpoint Learner.
Path parameter: `{module}` adalah ID modul, `{post}` adalah ID topik atau postingan yang dilaporkan. Daftar topik dan daftar balasan menerima query `page` (default 1) dan `per_page` (default 15, maksimum 50); respons pagination memakai `data`, `links`, dan `meta`. Waktu dikirim dalam format ISO-8601.

| Method | URL | Tujuan | FR/AC |
|---|---|---|---|
| `GET` | `/api/modules/{module}/forum` | Daftar topik modul, terbaru lebih dahulu | FR-L31, FR-L34; AC-32 |
| `GET` | `/api/forum/posts/{post}` | Satu topik beserta balasan berdasarkan waktu naik | FR-L34; AC-33 |
| `POST` | `/api/modules/{module}/forum/topics` | Membuat topik, opsional terkait unit dalam modul yang sama | FR-L32; AC-33 |
| `POST` | `/api/forum/posts/{post}/replies` | Membalas topik (bukan balasan) | FR-L33; AC-33 |
| `POST` | `/api/forum/posts/{post}/report` | Melaporkan topik atau balasan | FR-L35; AC-34 |

Daftar topik memuat `id`, `module_id`, `author`, `content_preview` (maksimum 160 karakter), `unit` atau `null`, `reply_count`, dan `created_at`. Detail topik memuat `id`, `parent_id` (`null`), `content`, `author`, `unit`, `reply_count`, `created_at`, serta `replies` yang dipaginasi dan diurutkan waktu naik. Respons pembuatan balasan memuat `parent_id` berisi ID topik. Setiap response posting memuat `author.name`, `author.is_instructor`, dan alias kompatibilitas `author.is_teacher`. `is_instructor` bernilai `true` untuk penulis Admin. Response tidak menyertakan skor, email, atau data pribadi lain. Akun yang telah dihapus ditampilkan sebagai `Pengguna dihapus`, tidak pernah memakai identitas lama.

Contoh respons daftar (`200 OK`):

```json
{
  "data": [
    {
      "id": 41,
      "module_id": 7,
      "author": {"name": "Rani", "is_instructor": false, "is_teacher": false},
      "content_preview": "Bagaimana cara mencatat pemasukan harian?",
      "unit": {"id": 12, "title": "Catatan Usaha"},
      "reply_count": 2,
      "created_at": "2026-12-03T09:00:00Z"
    }
  ],
  "links": {"first": "...", "last": "...", "prev": null, "next": null},
  "meta": {"current_page": 1, "from": 1, "last_page": 1, "path": "...", "per_page": 15, "to": 1, "total": 1}
}
```

Contoh respons detail topik (`200 OK`), termasuk bentuk balasan:

```json
{
  "data": {
    "id": 41,
    "parent_id": null,
    "content": "Bagaimana cara mencatat pemasukan harian?",
    "author": {"name": "Rani", "is_instructor": false, "is_teacher": false},
    "unit": {"id": 12, "title": "Catatan Usaha"},
    "reply_count": 1,
    "created_at": "2026-12-03T09:00:00Z",
    "replies": {
      "data": [
        {
          "id": 42,
          "parent_id": 41,
          "content": "Catat transaksi pada hari yang sama.",
          "author": {"name": "Admin Sinau", "is_instructor": true, "is_teacher": true},
          "unit": null,
          "reply_count": 0,
          "created_at": "2026-12-03T09:05:00Z"
        }
      ],
      "links": {"first": "...", "last": "...", "prev": null, "next": null},
      "meta": {"current_page": 1, "from": 1, "last_page": 1, "path": "...", "per_page": 15, "to": 1, "total": 1}
    }
  }
}
```

Body penulisan:

```json
{"content": "Teks topik atau balasan (wajib, 1–1000 karakter)"}
{"content": "Teks topik", "unit_id": 12}
{"reason": "Alasan laporan (wajib, teks tidak kosong, maksimal 1000 karakter)"}
```

`content` dipangkas di awal/akhir, tag HTML dibuang, wajib berisi selain spasi, dibatasi 1000 karakter, dan diperlakukan sebagai teks biasa (bukan HTML). `unit_id` opsional hanya untuk topik dan harus merujuk unit dalam modul pada URL. Balasan selalu langsung menempel pada topik (`parent_id` topik); target balasan yang merupakan balasan lain ditolak. Penulis tidak boleh melaporkan posting miliknya sendiri. Satu Learner hanya dapat melaporkan setiap posting sekali; laporan duplikat ditolak `422` dengan pesan ramah bahwa laporan sudah tercatat.

Topik dan balasan berhasil dibuat dengan `201 Created` dan resource berbentuk `{"data":{...}}`, dengan field `id`, `parent_id`, `content`, `author`, `unit`, `reply_count`, dan `created_at`. Pada topik `parent_id` bernilai `null`; pada balasan berisi ID topik. `author` hanya berisi `name`, `is_instructor`, dan alias kompatibilitas `is_teacher`.

Pembuatan topik, balasan, dan laporan masing-masing dibatasi 5 permintaan per menit per pengguna. Laporan baru disimpan dengan status `pending`; laporan tidak menyembunyikan atau mengubah konten. Laporan tersedia pada daftar Forum & Laporan Admin yang sudah ada. Learner tidak memiliki endpoint untuk mengubah atau menghapus konten: tidak ada route `PUT`, `PATCH`, atau `DELETE` forum; permintaan metode tersebut ditolak `404` atau `405`.

| Kondisi | HTTP | Respons penting |
|---|---:|---|
| Pre-test modul belum selesai | `403` | `code: "forum_locked"`, pesan `Kerjakan pre-test dulu untuk membuka forum modul.` |
| Modul archived dan request menulis/melapor setelah pre-test | `403` | `code: "forum_read_only"`; GET tetap tersedia bagi Learner yang sudah menyelesaikan pre-test |
| Consent belum diberikan | `403` | `code: "consent_required"` |
| Modul draft/submitted/revision_required/approved/tidak aktif, atau posting target bukan topik untuk detail/balasan | `404` | `code: "forum_unavailable"` untuk modul yang tidak tersedia |
| Isi tidak valid, unit bukan milik modul, laporan sendiri/duplikat | `422` | Pesan validasi berbahasa Indonesia |
| Melebihi throttle tulis | `429` | Pesan ramah untuk mencoba lagi |

Query pagination tidak menerima `per_page` di atas 50 atau `page` di bawah 1; validasi mengembalikan `422` dengan field `per_page` atau `page`. Seluruh route baca, termasuk untuk modul archived, tetap memerlukan pre-test selesai. Modul archived hanya memberi akses baca, sedangkan semua write dan laporan ditolak.

#### Contoh response laporan dan error duplikat

`POST /api/forum/posts/41/report` dengan `{"reason":"Mohon ditinjau."}` mengembalikan `201 Created`:

```json
{
  "data": {
    "id": 8,
    "post_id": 41,
    "reason": "Mohon ditinjau.",
    "status": "pending",
    "created_at": "2026-12-09T10:00:00.000000Z"
  }
}
```

Laporan yang sama untuk kedua kalinya mengembalikan `422 Unprocessable Entity`:

```json
{
  "message": "Laporan Anda untuk posting ini sudah tercatat.",
  "errors": {
    "post": ["Laporan Anda untuk posting ini sudah tercatat."]
  }
}
```

### Unduhan Bacaan PDF

Kedua route memerlukan Bearer token Sanctum Learner dan consent. Modul harus berstatus `published` serta berada dalam periode aktif, dan Learner harus memiliki pre-test modul yang selesai (`completed_at` terisi). Endpoint unit juga mewajibkan unit tersebut aktif. Endpoint gabungan memilih unit aktif saja dan mengurutkannya berdasarkan `sequence_order`.

| Method | URL | Parameter | Response sukses |
|---|---|---|---|
| `GET` | `/api/units/{unit}/reading.pdf` | `unit` = ID unit aktif; tidak ada query/body | `200`, `application/pdf`, attachment bernama `sinau-{slug-modul}-unit-{slug-unit}.pdf` |
| `GET` | `/api/modules/{module}/reading.pdf` | `module` = ID modul aktif; tidak ada query/body | `200`, `application/pdf`, attachment bernama `sinau-{slug-modul}-semua-unit.pdf` |

Contoh header sukses untuk endpoint unit:

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="sinau-manajemen-rantai-pasok-unit-pemetaan-pemasok.pdf"
Cache-Control: private, no-store
X-Content-Type-Options: nosniff
```

Body sukses adalah byte PDF, bukan JSON. PDF satu unit memuat judul modul dan unit, lalu bacaan unit. PDF gabungan memuat sampul (judul modul, jumlah unit, tanggal unduh), daftar isi, lalu setiap bacaan unit aktif dimulai pada halaman baru. Footer menampilkan nomor halaman. Kedua format memakai renderer konten unit yang sama; HTML dibersihkan server dan Dompdf remote resources, PHP, serta JavaScript dinonaktifkan. Video atau sumber eksternal tidak dimuat.

Detail `GET /api/modules/{module}` menyertakan `units[].can_download` (`true` bila pre-test selesai; unit dalam respons selalu aktif) dan `can_download_all` (`true` bila pre-test selesai dan ada unit aktif), serta `content_updated_at` (timestamp ISO 8601 terbaru untuk bacaan unit dalam modul atau `null` jika belum diketahui/tidak pernah diperbarui). Timestamp konten lama tidak ditebak; migration menambah kolom nullable.

Throttle ada di konfigurasi `config/reading_downloads.php`: PDF satu unit maksimal 5 permintaan per menit per Learner, PDF gabungan maksimal 2 permintaan per menit per Learner. Default batas rendering: 20 detik, 50 unit gabungan, 250.000 karakter bacaan, dan total 20 MiB gambar privat tersemat. Batas tersebut ditolak secara eksplisit, tidak dibiarkan menjadi proses tanpa batas.

| Kondisi | HTTP | Body JSON |
|---|---:|---|
| Token tidak ada/tidak valid | `401` | `{"message":"Sesi login Anda sudah berakhir. Silakan login kembali."}` |
| Role bukan Learner | `403` | `code: "role_not_allowed"`, pesan `Akses tidak diizinkan untuk akun ini.` |
| Consent belum diberikan | `403` | `code: "consent_required"` |
| Modul tidak published/di luar periode aktif | `403` | `code: "module_unavailable"`, pesan `Unduhan hanya tersedia untuk modul terbit dalam periode aktif.` |
| Pre-test belum selesai | `403` | `code: "pretest_required"`, pesan `Selesaikan pre-test modul terlebih dahulu untuk mengunduh bacaan.` |
| Unit tidak aktif | `403` | `code: "unit_inactive"`, pesan `Unduhan hanya tersedia untuk unit yang aktif di modul.` |
| Bacaan tidak tersedia | `422` | `code: "reading_unavailable"`, pesan `Belum ada bacaan unit yang tersedia untuk diunduh.` |
| Dokumen melewati batas ukuran/kuota gambar | `413` | `code: "pdf_too_large"`, pesan `Materi terlalu besar untuk dibuat menjadi PDF. Kurangi ukuran bacaan atau jumlah unit.` |
| Throttle endpoint unit terlampaui | `429` | `Terlalu banyak mengunduh bacaan unit. Silakan coba lagi beberapa saat.` |
| Throttle endpoint gabungan terlampaui | `429` | `Terlalu banyak mengunduh bacaan modul. Silakan coba lagi beberapa saat.` |
| Render melebihi batas waktu | `503` | `code: "pdf_generation_timeout"`, pesan `Pembuatan PDF terlalu lama. Kurangi ukuran materi atau coba lagi.` |
| Render gagal | `503` | `code: "pdf_generation_failed"`, pesan `PDF bacaan gagal dibuat. Silakan coba lagi.` |
| Batas waktu render tidak tersedia | `503` | `code: "pdf_generation_unavailable"`, pesan `Unduhan PDF sedang tidak tersedia. Silakan coba lagi.` |

---

## Perilaku Error Umum pada Endpoint B–D

- `401`: token tidak ada, tidak valid, atau dicabut.
- `403`: role bukan Learner, consent belum disetujui, atau pengguna mencoba akses di luar wewenangnya. Untuk consent belum disetujui, gunakan `code: "consent_required"`.
- `404`: modul, unit, attempt, kuis, atau posting tidak tersedia, bukan milik Learner, atau tidak boleh diakses pada state saat ini.
- `422`: state alur tidak valid, soal kosong, kuis belum memenuhi batas, atau validasi body gagal.
- `413`: dokumen PDF melewati batas ukuran/kuota yang dikonfigurasi.
- `429`: untuk endpoint submit, update posisi, posting forum, balasan, atau pelaporan yang diberi throttle.
- `503`: rendering PDF tidak tersedia, gagal, atau melewati batas waktu yang dikonfigurasi.

Contoh `404` ramah:

```json
{
  "message": "Data yang diminta tidak ditemukan atau belum dapat diakses."
}
```

Contoh `422` state bisnis:

```json
{
  "message": "Data yang dikirim belum lengkap atau belum valid.",
  "errors": {
    "post_test": [
      "Post-test baru dapat dibuka setelah semua unit selesai."
    ]
  }
}
```

---

## Asumsi

1. Format token adalah Bearer token Laravel Sanctum.
2. Nama field respons utama memakai struktur `data` dan pesan sukses terpisah pada akun.
3. Rincian URL dan payload Bagian B–C masih mengikuti kontrak fase terkait; endpoint forum Bagian D sudah diperinci pada kontrak forum Learner di atas.
4. Batas konten forum maksimum 1000 karakter, teks biasa, larangan melaporkan posting sendiri, balasan satu tingkat, dan throttle 5 permintaan per menit per endpoint per pengguna telah diputuskan pada bagian "Forum Learner" di `DECISIONS.md`.
5. Tautan reset password mengarah ke halaman web reset yang sudah ada untuk akun panel; halaman tersebut tetap menampilkan pesan yang diarahkan kembali ke aplikasi Sinau.
6. Hapus akun bersifat soft delete, dengan anonimisasi identitas dan isi forum dalam satu transaksi; data riwayat belajar dipertahankan tanpa identitas personal menurut keputusan 6.

## Pertanyaan Terbuka

1. Konfirmasi apakah akun Admin atau Superadmin yang memanggil login API harus mendapat `401` dengan pesan umum, atau boleh `403` terpisah. Kontrak ini memakai `401` agar sama dengan kredensial salah.
2. Konfirmasi lamanya throttle untuk login, forgot-password, dan ubah password.
3. Konfirmasi format payload `PUT /api/profile/password` untuk respons token saat ini: apakah token aktif dipertahankan atau juga dicabut.
4. Konfirmasi apakah reset password Learner memakai route web yang sama dengan Admin tetapi dibatasi berdasarkan role dan tetap menampilkan pesan sukses khusus aplikasi.
