# 📚 English Learning for Students

Aplikasi web interaktif yang dirancang untuk membantu siswa belajar bahasa Inggris dengan cara yang lebih menarik dan modern.

> **Status Proyek:** Sedang dalam tahap pengembangan aktif (*Work in Progress*). **Kontributor sangat dibutuhkan!** 🚀

---

## ✨ Fitur Utama
*(Sesuaikan bagian ini dengan fitur spesifik di aplikasi kamu)*
- **Interactive Learning UI:** Antarmuka modern dengan efek visual interaktif (`galaxy.js` & `ui-enhance.js`).
- **Materi & Latihan:** Akses data pembelajaran terstruktur untuk meningkatkan kemampuan bahasa Inggris.
- **API Integration:** Mendukung integrasi backend/API untuk pemrosesan data dinamis.

---

## 🛠️ Teknologi yang Digunakan

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`app.js`, `ui-enhance.js`, `galaxy.js`)
- **Backend / Dev Server:** Node.js (`dev-server.js`, `/api`)
- **Deployment:** Vercel (`vercel.json`)

---

## 📁 Struktur Proyek

```text
English-Learning-Students/
├── api/              # Endpoint API backend
├── data/             # Dataset atau materi pembelajaran
├── .env.example      # Contoh konfigurasi environment variables
├── app.js            # Logika utama aplikasi
├── dev-server.js     # Server lokal untuk pengembangan
├── galaxy.js         # Modul animasi / latar belakang visual
├── index.html        # Halaman utama aplikasi
├── package.json      # Dependensi dan skrip proyek
├── style.css         # Styling utama
├── ui-enhance.js     # Peningkatan interaktivitas UI
└── vercel.json       # Konfigurasi deployment Vercel
```

---

## 🚀 Cara Menjalankan di Lokal

1. **Clone repositori ini**
   ```bash
   git clone https://github.com
   cd English-Learning-Students
   ```

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variables**
   Salin file `.env.example` menjadi `.env`, lalu isi nilai konfigurasi yang diperlukan:
   ```bash
   cp .env.example .env
   ```
   Untuk chat, konfigurasi minimal satu provider (`GEMINI_API_KEY`, `GROQ_API_KEY`, atau `OPENAI_API_KEY`). Ranked Tryout memakai Gemini dan Groq bersama-sama jika kedua key tersedia; satu provider dapat digunakan sebagai fallback. Model default Groq adalah `openai/gpt-oss-20b`; ubah `GROQ_MODEL` hanya jika ingin memakai model lain. Untuk deployment Vercel, atur key yang sama di **Project Settings → Environment Variables**. Jangan masukkan API key ke kode frontend atau commit file `.env`.

   Pemilih **Voice AI** berada di samping **Model AI**. ElevenLabs menampilkan tutor Liam beserta avatarnya, sedangkan Cartesia (`CARTESIA_API_KEY`) menampilkan Milo beserta avatarnya. Mode otomatis memprioritaskan ElevenLabs, lalu Cartesia; pilihan Browser voice memakai suara perangkat. Jika permintaan TTS gagal, aplikasi menggunakan suara browser sebagai cadangan.

   Verifikasi Google Search Console tersedia melalui meta tag di `index.html` atau file `google1a203c961d8e3f57.html` di root situs. Deploy perubahan ini ke domain yang didaftarkan sebelum menekan **Verify** di Search Console.

   Untuk akun dan leaderboard global, isi konfigurasi Firebase Web App pada `FIREBASE_CONFIG` di `app.js`, aktifkan **Google** serta **Email/Password** di Firebase Authentication, dan tambahkan domain lokal/deployment ke daftar Authorized domains. Buat Firestore lalu terapkan aturan dari `firestore.rules` melalui tab **Rules** di Firebase Console, atau jalankan `firebase login` lalu `firebase deploy --only firestore:rules`. File Firebase CLI di root hanya mengonfigurasi deploy aturan Firestore, bukan Firebase Hosting. Leaderboard mensyaratkan login dan menyimpan satu skor terbaik per Firebase UID; tanpa Firebase, leaderboard hanya menampilkan data lokal lama dan tidak menerima skor baru. Key konfigurasi web Firebase memang digunakan di frontend; key model AI tetap hanya di environment server.

4. **Jalankan server pengembangan**
   ```bash
   node dev-server.js
   ```
   *(Atau gunakan `npm start` / `npm run dev` sesuai skrip di `package.json`)*

   Jalankan tes alur chat dan Ranked Tryout dengan `npm test`.

---

## 🤝 Cara Berkontribusi

Proyek ini sangat terbuka untuk kontribusi! Jika kamu ingin membantu mengembangkan fitur, memperbaiki bug, atau meningkatkan UI:

1. **Fork** repositori ini.
2. Buat branch fitur baru (`git checkout -b fitur-keren`).
3. **Commit** perubahan kamu (`git commit -m 'Menambahkan fitur keren'`).
4. **Push** ke branch tersebut (`git push origin fitur-keren`).
5. Buat **Pull Request** di repositori ini.

---

## 📝 Lisensi

Proyek ini bersifat *open-source*. Silakan gunakan dan kembangkan lebih lanjut.
