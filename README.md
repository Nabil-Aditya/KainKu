# KainKu

**Atur potongan, hemat kain.**

KainKu adalah aplikasi web untuk penjahit. Masukkan lebar kain, pilih motif, lalu pilih kemeja atau isi ukuran sendiri. KainKu menyusun pola potongan di atas kain, menunjukkan hasilnya dalam gambar, dan menghitung kain yang dibutuhkan.

## Fitur

- **Susunan potong hemat**: mencari susunan pola yang memakai kain paling sedikit, lengkap dengan persen kain terpakai.
- **Gambar hasil potongan**: tiap pola tampil di atas kain dengan garis potong (sudah termasuk kampuh), garis jahit, tanda bagian atas pola, dan posisinya dari tepi kain.
- **Tiga susunan sebagai pembanding**: susunan terhemat, susunan baris yang rapi, dan susunan biasa.
- **Kemeja atau custom ukuran**
  - Kemeja lengan panjang atau pendek, ukuran S sampai XXL, ukuran bisa diubah. Kerah, manset, dan kantong bisa dipilih.
  - Custom: isi sendiri daftar potongan (persegi panjang, trapesium, atau lingkaran) beserta ukuran dan jumlahnya.
- **Motif kain**: polos, garis tegak, garis melintang, kotak-kotak, motif besar, atau upload foto kain.
- **Potong ikuti motif**: untuk batik dan kain bermotif, pola utama dipasang pas di garis tengah dan titik utama motif. Garis tengah dan titik utama terdeteksi otomatis dari foto, dan bisa digeser manual.
- **Preview 3D kemeja**: gambaran kemeja jadi, dengan motif kain jatuh sesuai posisi pola di atas kain.
- **Perkiraan biaya**: kain yang dibeli, cadangan susut, biaya, dan selisih hemat dibanding susunan biasa.

## Cara menjalankan

Tidak perlu instalasi. Buka `index.html` di browser.

Preview 3D memuat [three.js](https://threejs.org) dari internet (jsDelivr), jadi butuh koneksi. Fitur lain tetap jalan tanpa koneksi.

## Cara pakai

1. **Kain**: isi lebar kain. Panjang kain yang ada dan harga per meter boleh dikosongkan.
2. **Motif**: pilih jenis motif, atau tekan **Upload foto kain** dan isi lebar asli foto dalam cm.
3. **Pakaian**: pilih kemeja atau custom ukuran, lalu isi ukurannya.
4. Hasil muncul otomatis di sebelah kanan. Tekan **Cari susunan yang lebih hemat lagi** untuk pencarian yang lebih lama.

### Tips foto motif

- Gunakan foto **satu ulangan motif saja**, dipotong rapi dan diambil dari atas dengan posisi lurus.
- Isi lebar asli foto (cm) dengan teliti, karena dari situ skala motif dihitung.
- Setelah upload, cek garis oranye di pratinjau foto. Geser kalau kurang pas dengan sumbu dan titik utama motif.

## Cara kerja singkat

- Tiap pola diubah menjadi bentuk berpiksel dengan tambahan kampuh dan jarak antar pola.
- Penyusunan mencoba banyak urutan dan posisi dengan cara *bottom-left* di atas kain, lalu memilih yang terpendek.
- Pola boleh dibalik atas-bawah pada kain polos dan garis tegak. Pada kain searah dan bermotif, semua pola menghadap satu arah.
- Mode ikuti motif membatasi posisi pola utama pada kelipatan ulangan motif.

## Struktur berkas

| Berkas | Isi |
| --- | --- |
| `index.html` | Halaman dan isian |
| `style.css` | Tampilan |
| `core.js` | Pola kemeja, penyusunan, dan gambar SVG |
| `app.js` | Antarmuka, perhitungan, dan analisis foto motif |
| `view3d.js` | Preview 3D (three.js) |

## Batasan

- Pola kemeja adalah **pola dasar perkiraan**, bukan pola resmi. Cek dan sesuaikan dengan pola dan ukuran asli sebelum menggunting kain.
- Kain yang dilipat dua belum didukung.
- Mode ikuti motif belum mengenali motif khusus seperti kepala kain atau tumpal di tepi kain.
- Preview 3D hanya gambaran kasar, bukan simulasi jatuhnya kain, dan hanya menampilkan baju pertama untuk kemeja.
- Foto kain tidak tersimpan. Kalau halaman dimuat ulang, upload lagi.
- Penyelarasan motif memiliki toleransi sekitar 0,5 cm. Cocokkan lagi dengan mata saat menggunting.

## Rencana

- Pola lain: celana, rok, dan dress.
- Kain dilipat dua.
- Simpan dan bagikan hasil.