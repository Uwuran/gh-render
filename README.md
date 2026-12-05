# gh-render — Pilot Render Remotion via GitHub Actions

Pilot render video Remotion yang **dipecah per rentang frame (chunked
rendering)** dan dijalankan **paralel di runner GitHub Actions**, mengikuti
pola terdistribusi resmi yang didokumentasikan Remotion. Proyek ini adalah
salinan dari proyek produksi `~/workspace/demo-gaya-petani/` (komposisi
`DemoFinal`, `DemoPetani`, `DemoPetaniV2` — 1080×1920, 30fps), dengan versi
Remotion dipin persis ke versi produksi: **Remotion 4.0.547**.

Tujuannya satu: membuktikan dengan angka nyata apakah render di GitHub
Actions lebih cepat daripada render lokal, sebelum jalur ini dipakai untuk
produksi episode.

## Cara kerja workflow

File `.github/workflows/render.yml` punya tiga tahap:

1. **meta** — Menghitung `durationInFrames` komposisi target lewat
   `scripts/get-frames.mjs` (`@remotion/renderer` `getCompositions`, yang
   mengevaluasi metadata final termasuk `calculateMetadata`), lalu membaginya
   menjadi N rentang frame berurutan (bawaan 8, maks 20).
2. **render-chunk** — N job paralel (maks 20 bersamaan). Tiap job merender
   rentangnya saja:
   `npx remotion render … --codec=h264-ts --crf=18 --frames=<awal>-<akhir>`
   lalu mengunggah hasilnya sebagai artifact `chunk-<index>`.
3. **combine** — Mengunduh semua chunk, mengurutkannya berdasarkan indeks
   pada nama file (bukan urutan unduhan), memverifikasi indeksnya berurutan
   tanpa celah, lalu menggabungkannya dengan `scripts/combine.sh`.

### Metode penggabungan: ffmpeg concat + video copy

Dipakai **ffmpeg concat demuxer dengan video stream copy dan audio
di-encode ulang ke AAC 192k** (`scripts/combine.sh`), bukan
`combineChunks()` dari `@remotion/renderer`. Alasannya:

- Semua chunk memakai parameter encoder yang identik (resolusi, fps, CRF
  sama) dan format MPEG-TS memang dirancang untuk disambung — jadi video
  **tidak perlu di-encode ulang**: penggabungan berlangsung dalam hitungan
  detik dan tanpa kehilangan kualitas generasi kedua.
- Audio dari TS tidak selalu cocok langsung di kontainer MP4, jadi hanya
  audio yang di-encode ulang ke AAC.
- Skrip penggabungannya kecil, transparan, dan bisa diuji lokal tanpa
  dependensi tambahan.

## Cara memicu render

Setelah repo ini ada di GitHub (lihat langkah tersisa di bawah):

1. Buka repo → tab **Actions** → workflow **Render (chunked)** →
   **Run workflow**.
2. Isi input:
   - `composition` — ID komposisi (bawaan `DemoFinal`).
   - `chunk_count` — jumlah chunk/job paralel (bawaan 8, maks 20).
   - `crf` — kualitas H.264 (bawaan 18, sama dengan final produksi).
3. Hasil akhir `<<composition>>.mp4` tersedia sebagai artifact
   `<<composition>>-final` di halaman run tersebut (tersimpan 14 hari;
   chunk mentah 7 hari).

Dependensi di-cache (`actions/setup-node` dengan `cache: npm`), dan tidak
ada job yang boleh berjalan lebih dari 60 menit — jauh di bawah batas 6 jam
per job di GitHub Actions.

## Benchmark lokal (pembanding)

Di mesin lokal, render komposisi yang sama dengan spesifikasi yang sama:

```bash
./render-local-timed.sh --composition DemoFinal
```

Baseline yang sudah diketahui: komposisi ±60 detik 1080×1920 30fps ≈
**4 menit** di VM lokal ini (4 core, tanpa GPU).

## Konsekuensi repo publik — baca ini dulu

Agar menit runner GitHub Actions **gratis tanpa batas**, repo ini harus
**publik**. Artinya seluruh isi repo — kode sumber komposisi, aset di
`public/` (gambar latar, musik, berkas suara) — **dapat dilihat dan diunduh
siapa pun**. Jangan pernah memasukkan kredensial, kunci API, atau aset yang
tidak boleh tersebar ke repo ini. Paket berbayar/private repo hanya memberi
±2.000 menit Linux per bulan dengan runner yang lebih kecil, jadi jalur
gratis memang mensyaratkan publik.

Catatan ketentuan layanan: GitHub melarang memakai hosted runner untuk hal
yang tidak terkait dengan proyek perangkat lunak di repo tersebut. Workflow
ini merender **keluaran proyek yang memang tinggal di repo ini**, mengikuti
pola resmi yang didokumentasikan Remotion sendiri — bukan meminjam komputasi
untuk pekerjaan lain, dan bukan repo umpan (dummy) untuk farming komputasi.

Lisensi Remotion: gratis termasuk untuk pemakaian komersial bagi individu,
organisasi nirlaba, dan organisasi sampai 3 orang.

## Ekspektasi kecepatan — jujur

Perkiraan awal dari riset: **±1,5–2,5× lebih cepat** daripada render lokal
untuk komposisi ±60 detik (perkiraan kasar ±1,5–2,5 menit), karena 8 chunk
berjalan paralel di runner 4 vCPU. Angka ini **estimasi dari spesifikasi,
bukan hasil ukur** — waktu antre runner, install dependensi, dan unduh/unggah
artifact ikut memengaruhi hasil akhir. Angka yang berlaku hanyalah hasil
**run benchmark pertama**, dibandingkan berdampingan dengan
`render-local-timed.sh` untuk komposisi dan CRF yang sama.

## Langkah tersisa (butuh akun GitHub)

Pilot ini disiapkan sepenuhnya secara lokal. Yang belum bisa dilakukan tanpa
akun GitHub:

1. Buat akun GitHub (bila belum ada) dan repo **publik** baru.
2. Push isi direktori ini ke repo tersebut.
3. Jalankan workflow pertama kali (benchmark): komposisi `DemoFinal`,
   `chunk_count` 8, `crf` 18.
4. Jalankan `./render-local-timed.sh --composition DemoFinal` di lokal dan
   bandingkan total waktunya (waktu workflow keseluruhan vs waktu lokal).
5. **QC sambungan chunk**: tonton/periksa frame di sekitar tiap batas chunk
   pada MP4 final — tidak boleh ada frame hilang, ganda, atau audio
   tersendat di titik sambung.
6. Bila benchmark dan QC lolos, putuskan apakah pola ini diadopsi untuk
   proyek produksi lain (Beyond Unexplained, UMBRA).

## Isi direktori

- `.github/workflows/render.yml` — workflow tiga tahap (meta → render-chunk
  → combine).
- `scripts/get-frames.mjs` — pembaca metadata komposisi + pembagi rentang
  frame.
- `scripts/combine.sh` — penggabung chunk (.ts → MP4) via ffmpeg concat.
- `render-local-timed.sh` — benchmark render lokal dengan timer.
- `src/`, `public/` — salinan proyek pilot dari `demo-gaya-petani`
  (tanpa `node_modules/` dan `out/`; dependensi dipasang workflow dari
  `package.json` yang versinya sudah dipin).
