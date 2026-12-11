// Kandungan panduan "?" bagi setiap tab. Kemas kini bersama rates.js setiap tahun.
export const HELP = {
  resit: {
    title: 'Cara guna: Resit',
    steps: [
      'Tekan "Tambah resit", ambil gambar dengan kamera atau pilih dari galeri.',
      'Pilih kategori pelepasan, masukkan tarikh dan jumlah. Resit disimpan dalam folder kategori itu.',
      'Jumlah resit bagi tahun dipilih terus masuk ke tab Cukai LHDN dan menggantikan nilai yang ditaip sendiri.',
      'Tekan "PDF A4" untuk jana semua resit (atau satu folder) sebagai PDF, 4 resit setiap halaman, dengan ringkasan di halaman pertama.',
    ],
    notes: [
      'Gambar disimpan dalam telefon anda sahaja dan tidak dimuat naik. Jika app dipadam, resit juga hilang, jadi simpan PDF di Google Drive atau e-mel.',
      'Had pelepasan dikenakan automatik. Folder yang melebihi had ditanda.',
      'LHDN boleh meminta resit asal sehingga 7 tahun selepas tahun taksiran.',
      'Pelan percuma: 10 resit setahun dan 1 PDF setahun selepas iklan. Plus dan Pro membuka had ini; Pro menambah profil pasangan dan eksport Excel.',
    ],
  },
  cukai: {
    title: 'Cara guna: Cukai tahunan',
    steps: [
      'Masukkan gaji kasar bulanan (rujuk Borang EA atau slip gaji) dan bonus setahun.',
      'Pilih "60 tahun ke atas" jika berkenaan; pelepasan KWSP diubah secara automatik.',
      'Isi pelepasan yang anda ada resit atau bukti sahaja. Kategori yang ada resit dalam tab Resit diisi automatik.',
      'Masukkan zakat yang sudah dibayar. Ia ditolak terus daripada cukai (rebat), bukan daripada pendapatan.',
      'Masukkan jumlah PCB yang sudah dipotong tahun ini. Semak di Borang EA atau e-Data PCB dalam MyTax.',
      'App akan tunjuk sama ada anda dijangka dapat bayaran balik atau perlu bayar lagi.',
    ],
    notes: [
      'Majikan wajib beri Borang EA sebelum 28 Februari.',
      'e-Filing Borang BE dibuka sehingga 15 Mei. Lewat memfail boleh dikenakan penalti sehingga 45%.',
      'Simpan resit pelepasan sekurang-kurangnya 7 tahun.',
    ],
  },
};
