# Draf Bab III dan Bab IV Laporan Magang

**Pelaksana:** Quartha Yudha — 242410101084  
**Posisi:** Front End Developer  
**Mitra:** CV. Sinergi Spasial Indonesia  
**Proyek:** JANGKAR (Jember Antisipasi dan Mitigasi Kekeringan Berbasis Geospasial Portal)

> Draf ini disusun dengan mengikuti struktur laporan Quartha, RKM Quartha, contoh laporan Intan, dan fitur yang terlihat pada kode proyek di folder kerja. Bagian yang menandai `[isi ...]` perlu dilengkapi dengan bukti dan informasi yang hanya diketahui pelaksana. Pakai draf ini sebagai isi Bab III dan Bab IV pada dokumen utama, karena Bab I dan II di PDF utama sudah berisi materi RKM.

## Pencocokan RKM dengan progres yang terlihat di proyek

| Kompetensi RKM | Progres yang terlihat dari folder proyek | Yang perlu dilengkapi pelaksana |
|---|---|---|
| Critical Thinking and Problem Solving | Ada implementasi beberapa alur laporan, status, pemuatan data API, dan pembaruan data pada antarmuka. | Ceritakan masalah spesifik yang dihadapi dan solusi yang benar-benar dikerjakan. Source code tidak menunjukkan riwayat diskusi atau evaluasi alternatif. |
| Pemrograman Front-End | Banyak halaman untuk beranda, peta, warga, petugas, admin, dan superadmin, serta komponen formulir dan peta. | Pilih fitur yang memang menjadi tanggung jawab pribadi dan tambahkan bukti tampilan serta kontribusinya. |
| Pengolahan data dan antarmuka SIG | Ada peta interaktif, endpoint peta/laporan, katalog data, serta halaman potensi dan mitigasi kekeringan. | Tambahkan contoh data/layer yang sudah diperiksa beserta bukti ketepatan lokasi dan atributnya. |
| Data Visualization | Beranda merangkum jumlah kategori, dan aplikasi menyajikan laporan serta informasi mitigasi pada peta. | Tunjukkan visualisasi yang benar-benar selesai; jangan menyebut grafik atau time-series slider jika tidak ada bukti. |
| Software Validation | Ada halaman dan alur untuk validasi admin dan penanganan laporan, sehingga skenario pemeriksaan antarmuka bisa disusun. | Tidak ditemukan bukti STP/STR atau hasil uji formal di folder. Tambahkan dokumen, tanggal, hasil, dan status uji jika memang sudah dilaksanakan. |
| Publikasi Produk SDS | Ada halaman publik dan katalog yang menampilkan detail serta menyediakan unduhan untuk dataset tertentu. | Tidak ditemukan bukti Manual Book, materi Expo, atau berkas HKI di folder. Cantumkan hanya jika sudah dikerjakan dan ada bukti. |
| PKL | Folder proyek menunjukkan aplikasi JANGKAR sebagai konteks kegiatan pengembangan. | Tambahkan periode, aktivitas rutin, pola koordinasi, dan dokumentasi berdasarkan catatan pribadi. |

## BAB III — CAPAIAN DAN KENDALA PELAKSANAAN MAGANG

Selama kegiatan magang di CV. Sinergi Spasial Indonesia, saya berperan sebagai Front End Developer pada pengembangan JANGKAR, yaitu aplikasi WebGIS yang membantu menyajikan informasi kekeringan dan kegiatan mitigasinya di wilayah Kabupaten Jember. Pekerjaan saya mengacu pada Rencana Kegiatan Magang (RKM), mulai dari memahami kebutuhan fitur, membangun antarmuka, menampilkan data spasial, sampai memeriksa kembali alur penggunaan aplikasi. Karena beberapa kegiatan dalam RKM masih memerlukan bukti di luar source code, capaian pada bab ini dijelaskan sesuai pekerjaan yang bisa ditunjukkan dari proyek dan perlu disesuaikan lagi dengan catatan pekerjaan pribadi.

### 3.1 Critical Thinking and Problem Solving

Dalam pengerjaan frontend, saya perlu memahami alur data dan hak akses pengguna terlebih dahulu, karena fitur yang terlihat di halaman tidak berdiri sendiri dan harus menyesuaikan respons API serta proses yang berjalan di belakangnya. Pada JANGKAR terdapat alur laporan kekeringan, pengajuan dropping air, survei geolistrik, penugasan petugas, dan validasi admin, sehingga antarmuka perlu menampilkan informasi dan status sesuai konteks masing-masing.

Saya juga meninjau kondisi ketika data belum berhasil dimuat, respons API memiliki susunan yang berbeda, atau status laporan perlu diterjemahkan menjadi keterangan yang mudah dipahami. Pada beberapa halaman, data diambil dari endpoint aplikasi dan ditampilkan kembali setelah perubahan, sementara pada peta publik informasi diperbarui berkala dan ketika halaman kembali aktif. Penyesuaian seperti ini membantu pengguna melihat informasi yang lebih sesuai dengan kondisi data terbaru.

> Contoh yang dapat dicantumkan sebagai kendala nyata: `[isi kendala yang benar-benar dialami, penyebabnya, langkah yang dicoba, dan hasil akhirnya]`. Jangan menuliskan contoh ini sebagai pengalaman pribadi sebelum cocok dengan catatan pengerjaan.

**Bukti yang dapat dilampirkan:** tangkapan layar sebelum dan sesudah perbaikan, potongan riwayat perubahan kode yang relevan, atau catatan isu dan penyelesaiannya.

### 3.2 Pemrograman Front-End

Pada kompetensi pemrograman frontend, saya mengembangkan antarmuka JANGKAR dengan komponen halaman yang mendukung kebutuhan beberapa jenis pengguna. Halaman beranda memperkenalkan fungsi sistem dan menampilkan ringkasan informasi, sedangkan halaman peta menyediakan tampilan lokasi laporan dan informasi geospasial. Selain itu, tersedia halaman yang mendukung warga untuk mengirim laporan atau mengajukan kebutuhan, serta halaman petugas dan admin untuk menindaklanjuti data yang masuk.

Antarmuka disusun menggunakan komponen yang dapat digunakan kembali agar tampilan dan interaksi lebih konsisten. Data halaman dihubungkan dengan endpoint melalui permintaan API, kemudian hasilnya ditampilkan sesuai kebutuhan fitur. Pada proses unggah, formulir juga menyediakan komponen untuk berkas dan foto. Pekerjaan berikutnya adalah memastikan kembali tampilan pada ukuran layar yang berbeda dan menyelesaikan penyesuaian berdasarkan masukan tim.

**Bukti yang dapat dilampirkan:** halaman beranda, halaman peta, halaman formulir warga, serta halaman petugas atau admin yang memang pernah dikerjakan.

### 3.3 Pengolahan Data dan Antarmuka dengan Pendekatan Sistem Informasi Geografi

JANGKAR menggunakan pendekatan WebGIS agar informasi tidak hanya ditampilkan sebagai daftar, tetapi juga dapat dilihat berdasarkan lokasi. Pada antarmuka peta, data laporan dan kegiatan mitigasi dihubungkan dengan koordinat serta jenis informasinya. Jenis yang ditangani pada aplikasi meliputi laporan kekeringan, dropping air, dan survei geolistrik. Pengguna dapat membuka tampilan peta dan melihat sebaran informasi yang tersedia.

Selain peta, aplikasi juga menyediakan fitur yang berkaitan dengan data spasial, seperti katalog data dan halaman peta potensi maupun mitigasi kekeringan. Kesesuaian posisi, atribut, dan isi layer perlu diperiksa bersama data sumber, karena tampilan frontend hanya dapat menyajikan data seakurat respons yang diterima. Pada laporan akhir, bagian ini sebaiknya disertai contoh layer yang sudah benar-benar tersedia dan sudah diperiksa.

**Bukti yang dapat dilampirkan:** tangkapan layar peta dengan layer aktif, panel informasi titik/lokasi, serta contoh halaman potensi atau mitigasi kekeringan. Pastikan data dan nama lokasi pada gambar tidak menampilkan informasi pribadi warga.

### 3.4 Data Visualization

Visualisasi pada JANGKAR membantu pengguna memahami kondisi dan lokasi informasi secara lebih cepat. Beranda menyajikan ringkasan jumlah informasi berdasarkan kategori, sementara peta interaktif memberikan gambaran persebaran laporan kekeringan, dropping air, dan geolistrik. Dengan demikian, pengguna dapat berpindah dari ringkasan ke tampilan berbasis lokasi sesuai kebutuhan.

Penyajian informasi perlu tetap jelas ketika jumlah data berubah atau ketika sebagian data belum tersedia. Oleh karena itu, label, simbol, keterangan, dan interaksi pada peta perlu dibuat konsisten dan mudah dibaca. Pada proyek yang terlihat di folder ini, visualisasi utama yang dapat dibuktikan adalah ringkasan informasi dan peta interaktif. Jangan menyebut grafik atau time-series slider sebagai capaian kecuali fitur tersebut memang sudah dibuat dan dapat ditunjukkan.

**Bukti yang dapat dilampirkan:** ringkasan pada beranda dan peta dengan beberapa kategori/layer yang berbeda.

### 3.5 Software Validation pada Antarmuka

Pemeriksaan antarmuka dilakukan untuk melihat apakah halaman dan interaksi yang dikembangkan sudah sesuai dengan alur pengguna. Pemeriksaan dapat mencakup pembukaan halaman, pengisian formulir, pengiriman data, pemuatan ulang informasi, tampilan status, interaksi pada peta, serta tampilan pada ukuran layar yang berbeda. Untuk fitur yang menggunakan data dari server, hasil yang terlihat juga perlu dibandingkan dengan respons atau catatan dari tim yang menangani backend.

Source code menunjukkan adanya beragam halaman dan alur frontend yang perlu diperiksa, tetapi source code saja belum membuktikan bahwa pengujian formal seperti Software Testing Planning (STP), Software Testing Report (STR), validasi wireframe, atau review bersama stakeholder sudah dilakukan. Jika kegiatan tersebut memang sudah dilakukan, masukkan tanggal, skenario, hasil, dan bukti dokumennya. Jika belum, tuliskan sebagai pekerjaan lanjutan dan jangan mengakuinya sebagai hasil yang sudah selesai.

**Bukti yang dapat dilampirkan:** tabel skenario pengujian yang benar-benar dijalankan, hasil aktual, status berhasil/perlu perbaikan, serta tangkapan layar hasil. Contoh kolom: fitur, langkah uji, hasil yang diharapkan, hasil aktual, status, tanggal.

### 3.6 Publikasi Produk Spatial Data Service

Pada sisi aplikasi yang dapat dilihat dari source code, JANGKAR memiliki halaman publik dan katalog data spasial yang menyediakan informasi dataset, pencarian, detail, serta pilihan unduh untuk data tertentu. Fitur tersebut membantu pengguna menemukan informasi dan mengakses data melalui antarmuka yang disediakan sistem.

RKM juga merencanakan penyusunan Manual Book, materi Expo, dan dokumen pendukung HKI. Namun, pekerjaan tersebut tidak dapat dipastikan hanya dari source code aplikasi. Jika saya sudah ikut mengerjakannya, saya perlu menambahkan uraian proses, peran saya, hasil yang dibuat, dan bukti dokumennya. Jika belum, bagian ini sebaiknya menjelaskan bahwa pekerjaan publikasi masih berjalan atau direncanakan, sesuai kondisi sebenarnya.

**Bukti yang dapat dilampirkan:** halaman katalog dan detail dataset, tautan/berkas panduan penggunaan apabila sudah tersedia, serta dokumentasi kegiatan Expo apabila benar-benar diikuti.

### 3.7 Praktik Kerja Lapangan

Melalui kegiatan magang di CV. Sinergi Spasial Indonesia, saya mendapatkan pengalaman menerapkan pengetahuan frontend dan Sistem Informasi Geografis ke dalam pengembangan aplikasi yang digunakan untuk mendukung penyampaian informasi kekeringan. Pekerjaan dilakukan dengan mengikuti kebutuhan proyek dan koordinasi bersama tim. Saya juga belajar memahami hubungan antara antarmuka, data, API, dan proses yang dijalankan oleh tiap jenis pengguna.

Kegiatan magang masih perlu disesuaikan dengan periode dan progres terakhir yang disetujui oleh mitra serta dosen pembimbing. Tambahkan kegiatan rutin, jadwal, pola koordinasi, dan tanggung jawab pribadi yang memang terjadi selama pelaksanaan.

**Bukti yang dapat dilampirkan:** foto onboarding, pertemuan/koordinasi, aktivitas pengerjaan, atau dokumentasi kegiatan magang yang memang dimiliki dan boleh digunakan.

### 3.8 Kendala dan Penyelesaian

Selama pengerjaan, kendala yang saya hadapi adalah `[isi kendala nyata, misalnya penyesuaian struktur respons API, ketepatan koordinat, atau perubahan alur fitur jika memang terjadi]`. Kendala tersebut berdampak pada `[jelaskan dampaknya]`. Untuk mengatasinya, saya `[jelaskan langkah yang benar-benar dilakukan]`, kemudian hasilnya `[jelaskan hasil atau status terakhir]`.

Selain itu, pekerjaan frontend bergantung pada kesesuaian data dan layanan yang tersedia, sehingga koordinasi dengan anggota tim diperlukan ketika perubahan kebutuhan atau format data memengaruhi tampilan. Bagian ini perlu diisi menggunakan pengalaman dan catatan pribadi, bukan asumsi dari source code.

## BAB IV — KESIMPULAN

Berdasarkan kegiatan magang di CV. Sinergi Spasial Indonesia, saya memperoleh pengalaman dalam mengembangkan antarmuka frontend pada JANGKAR, yaitu aplikasi WebGIS untuk mendukung penyajian informasi kekeringan dan mitigasinya di Kabupaten Jember. Pekerjaan yang terlihat pada proyek mencakup halaman publik, peta interaktif, pengelolaan laporan dan pengajuan, alur untuk petugas serta admin, dan katalog data spasial.

Kegiatan tersebut membantu saya menerapkan pemrograman frontend, memahami integrasi antarmuka dengan data dan layanan API, serta menyajikan informasi berbasis lokasi. Selain itu, saya belajar bahwa pemeriksaan fungsi dan tampilan perlu dilakukan berulang kali, karena perubahan pada data atau alur pengguna dapat berpengaruh pada pengalaman pengguna.

Untuk menyelesaikan laporan akhir, saya perlu melengkapi bukti pengujian dan publikasi yang memang sudah dikerjakan, mencatat kendala berdasarkan pengalaman pribadi, serta memastikan uraian capaian sesuai RKM dan persetujuan pembimbing. Kesimpulan ini perlu diperbarui lagi ketika seluruh kegiatan magang selesai.

## Daftar gambar yang disarankan

Ambil gambar dari aplikasi yang berjalan pada kondisi representatif, lalu beri nomor sesuai urutan kemunculannya dalam Bab III. Gunakan gambar yang memang berasal dari aplikasi/aktivitas sendiri dan tutupi nama, nomor telepon, alamat detail, atau data pribadi lain.

| Urutan | Gambar yang disarankan | Contoh keterangan gambar |
|---|---|---|
| 1 | Halaman beranda JANGKAR yang memperlihatkan pengantar dan ringkasan informasi | **Gambar 1. Halaman Beranda JANGKAR** |
| 2 | Peta interaktif dengan layer laporan kekeringan aktif | **Gambar 2. Peta Sebaran Laporan Kekeringan** |
| 3 | Peta dengan layer dropping air atau geolistrik aktif | **Gambar 3. Peta Informasi Kegiatan Mitigasi Kekeringan** |
| 4 | Formulir laporan kekeringan dari sisi warga | **Gambar 4. Formulir Pelaporan Kekeringan** |
| 5 | Formulir pengajuan dropping air atau geolistrik (pilih yang benar-benar dikerjakan) | **Gambar 5. Formulir Pengajuan Layanan Mitigasi** |
| 6 | Daftar validasi laporan pada dashboard admin | **Gambar 6. Halaman Validasi Laporan oleh Admin** |
| 7 | Halaman tugas atau survei petugas | **Gambar 7. Halaman Tugas Survei Petugas Lapangan** |
| 8 | Katalog data beserta pilihan detail/unduh | **Gambar 8. Katalog Data Spasial JANGKAR** |
| 9 | Halaman potensi atau mitigasi kekeringan, jika layer dan datanya siap | **Gambar 9. Visualisasi Potensi/Mitigasi Kekeringan** |
| 10 | Bukti tabel pengujian yang telah dijalankan, jika tersedia | **Gambar 10. Dokumentasi Hasil Pengujian Antarmuka** |
| 11 | Foto koordinasi atau kegiatan magang yang benar-benar dilakukan | **Gambar 11. Dokumentasi Kegiatan Magang** |

Tidak semua gambar harus dimasukkan. Pilih gambar yang membuktikan uraian, beri sumber/caption sesuai format kampus, dan jangan menggunakan screenshot contoh laporan Intan sebagai bukti pekerjaan Quartha.

## Catatan penyesuaian sebelum dimasukkan ke laporan utama

- Ganti halaman kosong setelah judul **BAB III CAPAIAN DAN KENDALA PELAKSANAAN MAGANG** pada PDF utama dengan Bab III di atas, lalu tambahkan Bab IV.
- Pertahankan Bab I dan Bab II yang sudah disesuaikan dari RKM, tetapi seragamkan istilah proyek menjadi JANGKAR dan nama mitra menjadi **CV. Sinergi Spasial Indonesia**.
- Pada halaman pengesahan PDF utama masih tertulis **LAPORAN KEMAJUAN I**. Ubah menjadi jenis laporan akhir sesuai format kampus dan cek kembali tanggal serta nama/jabatan penandatangan.
- RKM menuliskan 720 jam dan estimasi 18 SKS/total 20 SKS pada lembar tersebut. Jangan mengubah angka konversi, tetapi cek ulang ketentuan dan pengesahan MBKM sebelum mencantumkannya sebagai capaian akhir.
- Perbarui daftar isi dan nomor halaman setelah dokumen final disusun.
- Nama file laporan utama dan contoh berisi kata “laporan akhir”, tetapi isi dokumen utama baru sampai pembuka Bab III. Karena itu, narasi capaian, kendala, gambar, dan data pelaksanaan perlu dilengkapi sebelum dokumen dinyatakan final.
