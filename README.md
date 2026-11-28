# MedTwin-AR

Panduan alat kesehatan dengan dokter virtual 3D di kamera HP dan web desktop (AR berbasis Web).

## Struktur Proyek

```text
HackathonUNJ/
├── BahanWeb.glb             # Aset 3D asli karakter dokter
├── frontend/                # Aplikasi Next.js (App Router, TypeScript, Three.js / R3F)
│   └── public/models/
│       └── BahanWeb.glb     # Aset 3D yang dimuat aplikasi
└── README.md
```

## Cara Menjalankan (Lokal)

```bash
cd frontend
npm ci
npm run dev
```

Buka `http://localhost:3000` di browser desktop.

### Mode HP di Jaringan Lokal (HTTPS)

Kamera HP membutuhkan HTTPS. Jalankan:

```bash
cd frontend
npm run dev:phone
```

Buka `https://<IP-laptop>:3000` di Chrome atau Safari HP pada Wi-Fi yang sama, lalu izinkan akses kamera.

## Build Produksi & Deploy Vercel

```bash
cd frontend
npm run lint
npm run build
npm start
```

Untuk deploy ke **Vercel**:
- Set **Root Directory** ke `frontend`
- Framework Preset: **Next.js**
- Build Command: `npm run build`
