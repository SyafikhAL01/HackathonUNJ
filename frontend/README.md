# MedTwin-AR — Frontend

Panduan alat kesehatan dengan dokter virtual 3D di kamera HP dan web desktop (AR berbasis Web).

## Prasyarat

- Node.js ≥ 18
- File `BahanWeb.glb` sudah ada di `public/models/`

## Menjalankan di Laptop / Desktop

```bash
cd frontend
npm run dev
```

Buka `http://localhost:3000` di browser. Laptop otomatis memakai webcam (tampilan video di-mirror, sedangkan model 3D dan teks tetap normal). Jika terdapat lebih dari 1 kamera, tombol 🔄 di kiri atas akan muncul untuk mengganti kamera.

### Kontrol Mouse & Keyboard (Desktop)
- **Drag kiri**: putar dokter
- **Drag kanan**: pindah posisi dokter
- **Scroll**: zoom sesuai mode aktif (`Karakter` / `Kamera`)
- **Tahan Spasi**: tombol mic
- **1 / 2 / 3**: pilih step langsung
- **Panah Kanan / Kiri**: lanjut / step sebelumnya
- **R**: reset zoom, posisi, dan rotasi

## Membuka dari HP (Wi-Fi sama)

Kamera di HP membutuhkan HTTPS. Jalankan:

```bash
npm run dev:phone
```

Lalu di HP:
1. Pastikan HP dan laptop terhubung ke Wi-Fi yang **sama**
2. Cari IP laptop (`ipconfig` di Windows, `ifconfig` di Mac/Linux)
3. Buka `https://<IP-laptop>:3000` di Chrome atau Safari di HP
4. Lewati peringatan sertifikat self-signed ("Advanced" → "Proceed anyway")
5. Izinkan akses kamera saat diminta browser

> ⚠️ **Browser di dalam WhatsApp/Instagram tidak mendukung kamera**. Gunakan Chrome atau Safari langsung.

### Gestur Sentuh (HP)
- **Geser 1 jari**: putar dokter
- **Geser 2 jari**: pindah posisi dokter
- **Cubit 2 jari**: zoom sesuai mode aktif (`Karakter` / `Kamera`)

## Alternatif: Tunnel HTTPS

```bash
npx ngrok http 3000
```

## Build Produksi

```bash
npm run lint
npm run build
npm start
```

> ⛔ Jangan deploy ke server publik tanpa izin pemilik proyek.
