/*
 * arConfig.js — SEMUA konten AR InsideLab (route /ar) ada di sini.
 * Menambah postcard baru = tambah 1 objek di `markers`, tanpa mengubah arEngine.js.
 *
 * Letak aset (folder public):
 * - Gambar          : public/assets/images/ar/
 * - Model 3D & .mind: public/models/ar/
 * Folder /models dan /assets di-cache 1 tahun (lihat next.config.js), jadi setiap kali
 * file model / targets.mind diganti, NAIKKAN `ASET_VERSI` supaya HP tidak memakai file lama.
 *
 * Catatan:
 * - targetIndex = urutan gambar saat compile di MindAR Image Target Compiler (0, 1, 2, ...).
 * - model.src boleh kosong / file belum ada: arEngine.js otomatis memakai model placeholder.
 * - Teks bertanda [CEK AHLI] masih draft dan perlu diperiksa oleh analis/ahli lab.
 */
const ASET_VERSI = "2026-12-27";
const GAMBAR = "/assets/images/ar";
const MODEL = "/models/ar";

const arConfig = {
  app: {
    judul: "InsideLab",
    subjudul: "BBPOM di MATARAM",
    // targets.mind berisi 6 gambar (urutan = targetIndex):
    //   0 = mkr_002_uhplc-postcard.png (postcard UHPLC desain Nurul, versi contoh)
    //   1 = mkr_003_gcms-postcard.png  (postcard GC-MS FINAL desain Nurul, 21 Des 2026)
    //   2 = mkr_004_icpms-postcard.png (postcard ICP-MS desain Nurul, 22 Des 2026)
    //   3 = mkr_005_aas-postcard.png   (postcard AAS desain Nurul, 27 Des 2026, SEMENTARA sampai versi cetak final)
    //   4 = mkr_006_tlc-postcard.png   (postcard TLC, idem)
    //   5 = mkr_007_lcmsms-postcard.png (postcard LC-MS/MS, idem)
    // Kalau desain postcard yang dicetak berubah, compile ulang targets.mind dari file finalnya.
    targetSrc: `${MODEL}/targets.mind?v=${ASET_VERSI}`,
    maxTrack: 1,
    // Detik tanpa deteksi sebelum tips scan muncul
    tipsSetelahDetik: 8,

    // Saat Alur proses diputar / langkah dipilih: model otomatis zoom ke modul yang sedang aktif
    zoomAlur: true,
    // Bagian lain yang TIDAK disorot: 1 = tetap utuh berwarna, 0 = hilang. Nilai tinggi = warna tetap kelihatan.
    redupAlur: 0.8,        // saat Alur proses
    redupFokus: 0.65,      // saat bagian alat diketuk (fokus)
    zoomAlurMaks: 1.6,     // zoom maksimal. Lebih besar = modul lebih jelas, tapi badan alat makin banyak terpotong
    zoomKecepatan: 2.5,    // makin besar makin cepat pindah fokus
    // Saat bagian alat diketuk: bagian itu diperbesar maksimal sekian kali (bagian kecil seperti kuadrupol jadi jelas)
    fokusMaks: 3,
    // Lama tiap langkah saat "Putar alur" (detik)
    detikPerLangkah: 3.5,

    // ---- Stabilitas & letak model (dipakai arEngine.js bagian 10) ----
    // Tanpa panel, model ikut postcard tapi dijaga tetap di dalam layar. Saat panel terbuka,
    // model diam di tengah area yang tidak tertutup panel dan tidak terpengaruh goyangan HP.
    stabil: {
      // Filter bawaan MindAR sengaja dilewati (nilai besar = tanpa filter). Filter itu menghaluskan posisi dan
      // kemiringan dengan kecepatan berbeda, akibatnya model terlempar ke samping. Penghalusnya angka di bawah.
      filterMinCF: 1000000,
      filterBeta: 0,
      warmupTolerance: 5,   // frame berturut-turut sebelum dianggap "ketemu"
      missTolerance: 10,    // frame berturut-turut sebelum dianggap "hilang" (biar tidak kedip)
      responsif: 7,         // kecepatan mengejar posisi postcard. Terasa telat = naikkan
      responsifSudut: 3,    // kecepatan mengejar kemiringan postcard
      zonaDiam: 0.012,      // geseran < 1,2% lebar postcard diabaikan. Masih tremor = naikkan
      zonaDiamSudut: 2,     // putaran < 2 derajat diabaikan
      ikutMiring: 0.5,      // 0 = selalu tegak menghadap kamera, 1 = miring penuh mengikuti postcard
      lompatPosisi: 0.2,    // bacaan yang melompat > 20% lebar postcard dicurigai salah baca
      lompatSudut: 15,      // begitu juga kemiringan yang melompat > 15 derajat
      lompatFrame: 3,       // baru dipercaya setelah sekian bacaan berturut-turut sepakat
      tahanHilangMs: 1500,  // model tetap tampil sebentar saat postcard sekilas hilang
    },

    // ---- Gerakan jari ----
    gerak: {
      putarPerPx: 0.007,    // kecepatan putar saat digeser 1 jari (radian per piksel)
      miringMaks: 35,       // batas putar ke atas / bawah (derajat)
      zoomMin: 0.5,
      zoomMaks: 3,
    },
  },

  markers: [
    {
      id: "002",
      targetIndex: 0,
      nama: "UHPLC",
      namaPanjang: "Ultra-High Performance Liquid Chromatography",
      kategori: "Instrumen analisis kimia",
      lokasi: "Laboratorium Kimia [CEK AHLI: nama ruang]",
      gambar: `${GAMBAR}/img_008_hplc-diagram.webp`,
      ringkas:
        "UHPLC (kromatografi cair kinerja ultra tinggi) adalah teknik pemisahan kimia yang mengembangkan HPLC dengan tekanan jauh lebih tinggi, sehingga senyawa bisa dipisahkan, dikenali, dan diukur lebih cepat serta lebih tajam.",
      fungsi:
        "Memisahkan, mengidentifikasi, dan mengukur kadar senyawa di dalam sampel cair. Contohnya kadar bahan aktif obat, pengawet atau pemanis pada pangan, dan bahan kimia obat yang dilarang pada obat tradisional atau kosmetik. [CEK AHLI]",

      model: {
        src: `${MODEL}/mdl_002_uhplc.glb?v=${ASET_VERSI}`,
        // Lebar postcard = 1 unit. Model asli kira-kira 1 m lebar; skala 1,1 = sedikit lebih lebar dari postcard.
        // Pengguna juga bisa cubit 2 jari (pinch) untuk perbesar/perkecil.
        scale: 1.1,
        position: "0 -0.36 0.1",
        rotation: "0 0 0",
        // Klip animasi dari Blender (mdl_002_uhplc.py). Diputar otomatis saat postcard terdeteksi.
        animasi: { klip: "LC_Animasi", autoplay: true, kecepatan: 1 },
      },

      info: [
        {
          judul: "Contoh pengujian",
          isi: "Penetapan kadar zat aktif obat, analisis pengawet/pemanis pada pangan, dan deteksi bahan kimia obat pada jamu. [CONTOH, CEK AHLI]",
        },
      ],

      // `part` = awalan nama objek di model Blender (LC_...). Saat langkah dipilih, bagian itu disorot.
      diagram: {
        judul: "Alur proses di dalam UHPLC",
        langkah: [
          { id: "botol", label: "Botol pelarut", part: "LC_Bottle", tahap: "Fase gerak",
            isi: "Pelarut (fase gerak), misalnya air dan asetonitril atau metanol, disedot dari botol lewat selang. [CEK AHLI]" },
          { id: "degasser", label: "Degasser", part: "LC_Degasser", tahap: "Persiapan",
            isi: "Gelembung udara di pelarut dibuang lewat membran bervakum supaya aliran dan sinyal stabil. [CEK AHLI]" },
          { id: "pompa", label: "Pompa", part: "LC_Pump", tahap: "Tekanan tinggi",
            isi: "Piston pompa mendorong pelarut dengan laju tetap dan tekanan sangat tinggi. Pada UHPLC tekanannya bisa ratusan sampai lebih dari seribu bar. [CEK AHLI]" },
          { id: "autosampler", label: "Autosampler", part: "LC_Autosampler", tahap: "Injeksi",
            isi: "Jarum otomatis mengambil beberapa mikroliter sampel dari vial lalu menyuntikkannya ke aliran pelarut. [CEK AHLI]" },
          { id: "kolom", label: "Kolom & oven", part: "LC_ColumnOven_1", tahap: "Pemisahan",
            isi: "Kolom berisi partikel sangat halus. Tiap senyawa tertahan berbeda-beda sehingga keluar di waktu berbeda (waktu retensi). Oven menjaga suhu kolom tetap. [CEK AHLI]" },
          { id: "detektor", label: "Detektor PDA", part: "LC_Detector_PDA", tahap: "Deteksi",
            isi: "Cahaya UV-Vis melewati sel alir. Senyawa yang lewat menyerap cahaya dan terbaca sebagai sinyal. PDA merekam banyak panjang gelombang sekaligus. [CEK AHLI]" },
          { id: "data", label: "Kromatogram", part: "LC_Chromatogram", tahap: "Data",
            isi: "Sinyal digambar jadi kromatogram. Posisi puncak membantu mengenali senyawa, luas puncak menunjukkan kadarnya. Sisa cairan masuk wadah limbah. [CEK AHLI]" },
        ],
      },
      // Bagian yang bisa DIKETUK di model 3D (mode fokus).
      // `part` = awalan nama objek Blender. Urutan dicek dari atas, yang pertama cocok dipakai.
      // `langkah` = id langkah di diagram (opsional), supaya panel bisa bilang "langkah ke-n".
      modul: [
        { part: "LC_Bottle", nama: "Botol pelarut (reservoir)", langkah: "botol",
          isi: "Wadah fase gerak, misalnya air, asetonitril, atau metanol. Selang di tiap botol menyalurkan pelarut ke degasser. [CEK AHLI]" },
        { part: "LC_Degasser", nama: "Degasser", langkah: "degasser",
          isi: "Membuang gelembung udara dari pelarut lewat membran bervakum, supaya tekanan dan sinyal detektor stabil. [CEK AHLI]" },
        { part: "LC_Pump", nama: "Pompa", langkah: "pompa",
          isi: "Dua piston bergantian mendorong pelarut dengan laju tetap dan tekanan sangat tinggi. Dua pompa (A dan B) bisa mencampur pelarut (gradien). [CEK AHLI]" },
        { part: "LC_Autosampler", nama: "Autosampler (injektor)", langkah: "autosampler",
          isi: "Rak vial sampel dan jarum otomatis. Jarum mengambil beberapa mikroliter sampel lalu menyuntikkannya ke aliran pelarut. [CEK AHLI]" },
        { part: "LC_ColumnOven", nama: "Oven kolom & kolom", langkah: "kolom",
          isi: "Kolom berisi partikel sangat halus tempat senyawa dipisahkan. Oven menjaga suhu kolom tetap supaya hasil konsisten. [CEK AHLI]" },
        { part: "LC_Detector_PDA", nama: "Detektor PDA", langkah: "detektor",
          isi: "Membaca senyawa yang keluar dari kolom dengan cahaya UV-Vis di banyak panjang gelombang sekaligus. [CEK AHLI]" },
        { part: "LC_Detector_UV", nama: "Detektor UV-Vis",
          isi: "Detektor tambahan yang membaca serapan cahaya UV-Vis pada panjang gelombang tertentu. [CEK AHLI]" },
        { part: "LC_Detector_FL", nama: "Detektor fluoresensi",
          isi: "Detektor untuk senyawa yang bisa berpendar (fluoresensi). Sangat peka untuk kadar sangat kecil. [CEK AHLI]" },
        { part: "LC_Controller", nama: "Pengendali sistem",
          isi: "Panel kendali untuk mengatur dan memantau semua modul (laju alir, suhu, status). [CEK AHLI]" },
        { part: "LC_Chromatogram", nama: "Kromatogram (data)", langkah: "data",
          isi: "Hasil akhir berupa grafik puncak. Waktu munculnya puncak membantu mengenali senyawa, luas puncak menunjukkan kadarnya. [CEK AHLI]" },
        { part: "LC_Waste", nama: "Wadah limbah",
          isi: "Menampung cairan sisa yang sudah melewati detektor. [CEK AHLI]" },
      ],

      fitur: { bongkar: false },
    },

    {
      id: "001",
      targetIndex: 1,
      nama: "GC-MS",
      namaPanjang: "Gas Chromatography – Mass Spectrometry",
      kategori: "Instrumen analisis kimia",
      lokasi: "Laboratorium [CEK AHLI: nama ruang]",
      gambar: `${GAMBAR}/img_022_gcms-diagram.webp`,
      // Diagram berlisensi CC BY 4.0: `sumberGambar` WAJIB tetap tampil di bawah gambar (syarat lisensi).
      sumberGambar: {
        teks: "Sumber: Kim dkk. (2016), Exp Mol Med 48:e203, Gambar 4 (CC BY 4.0), dipotong dan diubah ke WebP",
        url: "https://doi.org/10.1038/emm.2015.97",
        lisensi: "https://creativecommons.org/licenses/by/4.0/",
      },
      ringkas:
        "GC-MS (Kromatografi Gas – Spektrometri Massa) menggabungkan dua alat: GC memisahkan campuran senyawa satu per satu, lalu MS mengenali tiap senyawa dari pola pecahan massanya, seperti sidik jari.",
      fungsi:
        "Mengenali dan mengukur kadar senyawa yang mudah menguap dan tahan panas, misalnya cemaran pada pangan, residu pestisida, atau bahan terlarang pada kosmetik. [CEK AHLI]",

      model: {
        src: `${MODEL}/mdl_001_gcms.glb?v=${ASET_VERSI}`,
        placeholder: "gcms",
        // Lebar postcard = 1 unit. Model asli kira-kira 1 m lebar x 1,16 m tinggi (dengan autosampler).
        // Skala 1,05 = kira-kira selebar postcard. Pengguna juga bisa cubit 2 jari untuk zoom.
        scale: 1.05,
        position: "0.04 -0.42 0.1",
        rotation: "0 0 0",
        // Klip animasi dari Blender (mdl_001_gcms.py). Diputar otomatis saat postcard terdeteksi.
        animasi: { klip: "GCMS_Animasi", autoplay: true, kecepatan: 1 },
      },

      info: [
        {
          judul: "Cara kerja singkat",
          isi: "Bayangkan lomba lari: semua senyawa start bareng di kolom panjang, tapi sampai finish di waktu berbeda. Di garis finish, tiap senyawa dipecah jadi kepingan kecil dan polanya dicocokkan dengan pustaka sidik jari senyawa.",
        },
        {
          judul: "Contoh pengujian",
          isi: "Cemaran 3-MCPD pada kecap, residu pestisida, minyak mineral pada air minum kemasan, 1,4-dioksan pada kosmetik, serta identifikasi bahan obat (mikonazol, metronidazol) yang tidak boleh ada di kosmetik. [CONTOH, CEK AHLI]",
        },
        {
          judul: "Kenapa harus hampa udara?",
          isi: "Bagian MS dijaga hampa udara oleh pompa vakum, supaya ion bisa terbang ke detektor tanpa menabrak molekul udara. [CEK AHLI]",
        },
      ],

      // `part` = nama/awalan objek di model Blender (anak langsung "GCMS"). Saat langkah dipilih, bagian itu disorot.
      diagram: {
        judul: "Alur proses di dalam GC-MS",
        langkah: [
          { id: "gas", label: "Gas pembawa", part: "GAS_Supply", tahap: "Persiapan",
            isi: "Gas inert, umumnya helium, mengalir terus dari tabung lewat regulator ke GC. Gas ini yang nanti mendorong sampel melewati kolom. [CEK AHLI]" },
          { id: "sampel", label: "Autosampler", part: "AS_Autosampler", tahap: "Persiapan",
            isi: "Lengan robot bergerak ke vial, jarum suntik mengambil sekitar 1 µL sampel. Pada metode headspace, vial dipanaskan dulu dan yang diambil uapnya. [CEK AHLI]" },
          { id: "injektor", label: "Injektor", part: "GC_Injector", tahap: "GC",
            isi: "Sampel disuntik ke injektor yang sangat panas (bisa sampai 400 °C) sehingga langsung menguap dan terbawa gas pembawa. [CEK AHLI]" },
          { id: "kolom", label: "Kolom dalam oven", part: "GC_Oven", tahap: "GC",
            isi: "Kolom tipis sepanjang puluhan meter digulung di dalam oven. Suhu oven dinaikkan bertahap sehingga senyawa keluar satu per satu (waktu retensi). [CEK AHLI]" },
          { id: "transfer", label: "Transfer line", part: "MS_TransferLine", tahap: "GC → MS",
            isi: "Pipa berpemanas membawa senyawa dari kolom GC ke MS supaya tidak mengembun di jalan. [CEK AHLI]" },
          { id: "ionisasi", label: "Sumber ion", part: "MS_IonSource", tahap: "MS",
            isi: "Di ruang hampa udara, senyawa ditembak elektron (standar 70 eV) sehingga pecah jadi ion-ion dengan pola yang khas. [CEK AHLI]" },
          { id: "analisator", label: "Quadrupole", part: "MS_Quadrupole", tahap: "MS",
            isi: "Empat batang logam bertegangan listrik menyaring ion berdasarkan massa per muatan (m/z), hanya ion tertentu yang lolos tiap saat. [CEK AHLI]" },
          { id: "detektor", label: "Detektor", part: "MS_Detector", tahap: "MS",
            isi: "Ion yang lolos dihitung oleh pengganda elektron (electron multiplier) dan diubah jadi sinyal listrik. [CEK AHLI]" },
          { id: "data", label: "Data", part: "DATA_Chromatogram", tahap: "Data",
            isi: "Hasilnya kromatogram dan spektrum massa. Spektrum dicocokkan dengan pustaka (mis. NIST) untuk mengenali senyawa, luas puncak untuk menghitung kadar. [CEK AHLI]" },
        ],
      },

      // Bagian yang bisa DIKETUK di model 3D (mode fokus). Dicek dari atas, yang pertama cocok dipakai.
      modul: [
        { part: "GAS_Supply", nama: "Tabung gas pembawa", langkah: "gas",
          isi: "Sumber gas inert (umumnya helium) yang mengalir terus selama alat bekerja. Regulator menurunkan tekanan gas dari tabung. [CEK AHLI: jenis gas di BBPOM Mataram]" },
        { part: "AS_Autosampler", nama: "Autosampler (robot sampel)", langkah: "sampel",
          isi: "Robot yang bergerak di rel dengan jarum suntik, rak vial, dan stasiun cuci jarum. Bisa menyuntik cairan, uap headspace, atau memakai serat SPME secara otomatis. [CEK AHLI]" },
        { part: "GC_Injector", nama: "Injektor", langkah: "injektor",
          isi: "Port suntik berpemanas di atas GC. Sampel cair langsung menguap di sini lalu didorong gas pembawa ke kolom. [CEK AHLI]" },
        { part: "GC_Oven", nama: "Oven & kolom kapiler", langkah: "kolom",
          isi: "Kolom kapiler tipis yang digulung, dipanaskan oven berkipas sampai sekitar 450 °C. Di sinilah campuran senyawa dipisahkan. [CEK AHLI]" },
        { part: "GC_Unit", nama: "Kromatografi gas (GC)", langkah: "kolom",
          isi: "Badan GC dengan pintu oven dan layar sentuh untuk mengatur suhu dan aliran gas. [CEK AHLI]" },
        { part: "MS_TransferLine", nama: "Transfer line", langkah: "transfer",
          isi: "Pipa berpemanas yang menghubungkan ujung kolom GC ke sumber ion MS. [CEK AHLI]" },
        { part: "MS_IonSource", nama: "Sumber ion", langkah: "ionisasi",
          isi: "Filamen panas menembakkan elektron ke senyawa sehingga pecah jadi ion bermuatan. [CEK AHLI]" },
        { part: "MS_Quadrupole", nama: "Quadrupole (penyaring massa)", langkah: "analisator",
          isi: "Empat batang logam sejajar dengan tegangan listrik yang berubah cepat. Hanya ion dengan m/z tertentu yang bisa lolos sampai ujung. [CEK AHLI]" },
        { part: "MS_Detector", nama: "Detektor ion", langkah: "detektor",
          isi: "Pengganda elektron yang mengubah tiap ion yang datang menjadi sinyal listrik yang bisa dihitung. [CEK AHLI]" },
        { part: "MS_Vacuum", nama: "Ruang vakum & pompa turbo",
          isi: "Pompa turbo berputar sangat cepat untuk menjaga ruang MS hampa udara, supaya ion tidak menabrak molekul udara. [CEK AHLI]" },
        { part: "MS_Unit", nama: "Spektrometer massa (MS)", langkah: "ionisasi",
          isi: "Badan MS berisi ruang hampa udara dengan sumber ion, quadrupole, dan detektor. [CEK AHLI]" },
        { part: "DATA_Chromatogram", nama: "Kromatogram & spektrum massa", langkah: "data",
          isi: "Kiri: kromatogram (tiap puncak = satu senyawa). Kanan: spektrum massa senyawa itu, pola batangnya seperti sidik jari. Contoh grafik ilustratif. [CEK AHLI]" },
      ],

      fitur: { bongkar: false },
    },

    {
      id: "003",
      targetIndex: 2,
      nama: "ICP-MS",
      namaPanjang: "Inductively Coupled Plasma – Mass Spectrometry",
      kategori: "Instrumen analisis kimia",
      lokasi: "Laboratorium [CEK AHLI: nama ruang]",
      // Ilustrasi buatan sendiri (postcard-ar/design/source/icpms_alur_gen.py), jadi tidak perlu `sumberGambar`.
      // Nomor 1-11 di gambar = urutan `diagram.langkah` di bawah. Kalau langkah berubah, gambarnya ikut diubah.
      gambar: `${GAMBAR}/img_028_icpms-alur.webp`,
      // Sumber isi (yang tidak bertanda [CEK AHLI] sudah dicocokkan ke sumber ini):
      // - Wilschefski & Baxter 2019, Clin Biochem Rev (PMC6719745): bagian alat & cara kerja
      // - Clases & Gonzalez de Vega 2022, doi 10.1007/s00216-022-04259-1: plasma, sel tumbukan, quadrupole
      // - FDA Elemental Analysis Manual 4.7: pelarutan sampel pangan dengan asam, mode helium, kurva kalibrasi
      // - Peraturan BPOM No. 9 Tahun 2022: logam berat yang dibatasi pada pangan olahan
      // Rincian per kalimat: postcard-ar/docs/info_icpms.md
      ringkas:
        "ICP-MS (Spektrometri Massa Plasma Gandeng Induktif) adalah alat untuk mengukur unsur kimia, termasuk logam, dalam kadar yang sangat kecil. Sampel diubah jadi ion oleh plasma yang sangat panas, lalu ion-ionnya disaring berdasarkan massa dan dihitung.",
      fungsi:
        "Mengukur banyak unsur sekaligus dalam satu kali analisis, misalnya arsen, kadmium, merkuri, dan timbal pada pangan. Pemakaian sehari-hari di BBPOM di Mataram: [CEK AHLI].",

      model: {
        src: `${MODEL}/mdl_003_icpms.glb?v=${ASET_VERSI}`,
        // Lebar postcard = 1 unit. Model asli kira-kira 1,4 m lebar x 1,1 m tinggi (unit utama + autosampler).
        // Skala 0,74 = kira-kira selebar postcard. Pengguna juga bisa cubit 2 jari untuk zoom.
        scale: 0.74,
        position: "0 -0.4 0.1",
        rotation: "0 0 0",
        // Klip animasi dari Blender (mdl_003_icpms.py). Diputar otomatis saat postcard terdeteksi.
        animasi: { klip: "ICPMS_Animasi", autoplay: true, kecepatan: 1 },
      },

      info: [
        {
          judul: "Cara kerja singkat",
          isi: "Bayangkan sampel disemprot jadi kabut, lalu dilewatkan ke \"api\" gas argon yang suhunya bisa sampai 10.000 Kelvin. Senyawa terurai jadi atom, atom berubah jadi ion, lalu tiap ion disaring menurut massanya dan dihitung satu per satu.",
        },
        {
          judul: "Persiapan sampel",
          isi: "Sampel padat seperti makanan harus dilarutkan dulu. Pada metode FDA untuk pangan, sampel dipanaskan bersama asam nitrat di wadah tertutup dengan microwave sampai jadi larutan. Metode yang dipakai di BBPOM di Mataram: [CEK AHLI].",
        },
        {
          judul: "Kenapa penting untuk pangan?",
          isi: "Peraturan BPOM No. 9 Tahun 2022 membatasi cemaran arsen, timbal, kadmium, merkuri, dan timah dalam pangan olahan. Kadarnya bisa sangat kecil, jadi dibutuhkan alat yang peka. ICP-MS adalah salah satunya.",
        },
      ],

      // `part` = nama/awalan objek di model Blender (anak langsung "ICPMS"). Saat langkah dipilih, bagian itu disorot.
      diagram: {
        judul: "Alur proses di dalam ICP-MS",
        langkah: [
          { id: "sampel", label: "Autosampler", part: "AS_Autosampler", tahap: "Persiapan",
            isi: "Lengan otomatis mencelupkan jarum ke tabung berisi sampel yang sudah jadi larutan, satu per satu sesuai antrean." },
          { id: "pompa", label: "Pompa peristaltik", part: "SI_PeriPump_Rotor", tahap: "Sampel masuk",
            isi: "Rol berputar menekan selang sehingga larutan sampel terdorong ke nebulizer." },
          { id: "nebulizer", label: "Nebulizer", part: "SI_Nebulizer", tahap: "Sampel masuk",
            isi: "Aliran gas memecah cairan jadi kabut halus (aerosol)." },
          { id: "kabut", label: "Spray chamber", part: "SI_SprayChamber", tahap: "Sampel masuk",
            isi: "Tetesan besar disaring dan dibuang karena sulit diurai plasma. Biasanya hanya sekitar 1–2% sampel yang lanjut ke plasma." },
          { id: "plasma", label: "Torch & plasma", part: "ICP_Torch", tahap: "Ionisasi",
            isi: "Gas argon dipanaskan oleh kumparan listrik sampai jadi plasma bersuhu hingga 10.000 Kelvin. Senyawa terurai jadi atom, lalu atomnya jadi ion bermuatan." },
          { id: "cone", label: "Cone", part: "MS_Cones", tahap: "Masuk ke MS",
            isi: "Dua kerucut logam berlubang sangat kecil melewatkan ion dari plasma ke ruang hampa udara." },
          { id: "lensa", label: "Lensa ion", part: "MS_IonLens", tahap: "MS",
            isi: "Lensa bertegangan listrik mengarahkan ion ke jalurnya, sementara cahaya dari plasma ditahan supaya tidak mengganggu detektor. [CEK AHLI: arah belokan ion di model 3D]" },
          { id: "sel", label: "Sel tumbukan", part: "MS_CollisionCell", tahap: "MS",
            isi: "Ion menabrak gas helium. Ion gabungan yang mengganggu kehilangan lebih banyak energi, sehingga bisa ditahan dan hasil lebih akurat." },
          { id: "analisator", label: "Quadrupole", part: "MS_Quadrupole", tahap: "MS",
            isi: "Empat batang bertegangan listrik menyaring ion menurut massa per muatan (m/z). Tiap saat hanya satu massa yang lolos, lalu bergantian ke unsur berikutnya." },
          { id: "detektor", label: "Detektor", part: "MS_Detector", tahap: "MS",
            isi: "Ion yang lolos mengenai pengganda elektron (electron multiplier) dan diubah jadi sinyal listrik yang bisa dihitung." },
          { id: "data", label: "Hasil", part: "DATA_Spectrum", tahap: "Data",
            isi: "Jumlah ion tiap unsur dibandingkan dengan larutan standar yang kadarnya sudah diketahui, sehingga kadar unsur di sampel bisa dihitung." },
        ],
      },

      // Bagian yang bisa DIKETUK di model 3D (mode fokus). Dicek dari atas, yang pertama cocok dipakai.
      modul: [
        { part: "AS_Autosampler", nama: "Autosampler (robot sampel)", langkah: "sampel",
          isi: "Lengan dengan jarum, rak tabung sampel, dan wadah bilas. Setelah mengambil sampel, jarum dibilas dulu supaya sampel berikutnya tidak tercemar. [CEK AHLI]" },
        { part: "SI_PeriPump", nama: "Pompa peristaltik", langkah: "pompa",
          isi: "Pompa dengan rol berputar yang menekan selang lentur, sehingga larutan sampel mengalir ke nebulizer." },
        { part: "SI_Nebulizer", nama: "Nebulizer (pembuat kabut)", langkah: "nebulizer",
          isi: "Mengubah larutan sampel jadi kabut halus. Jenis yang paling umum memakai aliran gas (nebulizer pneumatik)." },
        { part: "SI_SprayChamber", nama: "Spray chamber (penyaring kabut)", langkah: "kabut",
          isi: "Hanya kabut paling halus yang boleh lewat. Tetesan lebih besar dari sekitar 10 mikrometer sulit diurai plasma, jadi dialirkan ke botol buangan." },
        { part: "ICP_Torch", nama: "Torch & plasma", langkah: "plasma",
          isi: "Tiga tabung kuarsa bersusun yang dialiri gas argon, dengan kumparan tembaga di ujungnya. Di sinilah plasma menyala dan unsur berubah jadi ion." },
        { part: "ICP_Unit", nama: "Unit utama ICP-MS",
          isi: "Badan alat yang melindungi ruang plasma dan spektrometer massa di dalamnya. Pintunya terbuka di animasi supaya isi alat kelihatan. [CEK AHLI: susunan bagian dalam disederhanakan]" },
        { part: "MS_Cones", nama: "Sampler cone & skimmer cone", langkah: "cone",
          isi: "Sepasang kerucut nikel atau platina yang memisahkan plasma dari ruang hampa udara. Lubangnya hanya sekitar 1 mm dan 0,5 mm." },
        { part: "MS_IonLens", nama: "Lensa ion", langkah: "lensa",
          isi: "Sekumpulan lensa elektrostatis di belakang cone. Tugasnya mengarahkan ion dan menahan cahaya plasma supaya tidak sampai ke detektor." },
        { part: "MS_CollisionCell", nama: "Sel tumbukan", langkah: "sel",
          isi: "Ruang kecil berisi gas helium untuk mengurangi gangguan dari ion gabungan yang massanya mirip dengan unsur yang dicari." },
        { part: "MS_Quadrupole", nama: "Quadrupole (penyaring massa)", langkah: "analisator",
          isi: "Empat batang sejajar dengan tegangan listrik yang diatur-atur. Hanya ion dengan m/z tertentu yang bisa lolos sampai ujung." },
        { part: "MS_Detector", nama: "Detektor ion", langkah: "detektor",
          isi: "Pengganda elektron yang mengubah ion yang datang menjadi sinyal listrik. Makin banyak ion, makin tinggi kadar unsurnya." },
        { part: "MS_Vacuum", nama: "Ruang vakum & pompa turbo",
          isi: "Pompa turbo menjaga ruang spektrometer massa hampa udara, supaya ion bisa bergerak tanpa menabrak molekul udara." },
        { part: "DATA_Spectrum", nama: "Grafik hasil", langkah: "data",
          isi: "Contoh hasil untuk arsen (As), kadmium (Cd), merkuri (Hg), dan timbal (Pb). Tinggi batang hanya ilustrasi, bukan data asli." },
      ],

      fitur: { bongkar: false },
    },

    {
      id: "004",
      targetIndex: 3,
      nama: "AAS",
      namaPanjang: "Atomic Absorption Spectrometry",
      kategori: "Instrumen analisis kimia",
      lokasi: "Laboratorium [CEK AHLI: nama ruang]",
      // Ilustrasi buatan sendiri (postcard-ar/design/source/aas_tlc_lcmsms_alur_gen.py), jadi tidak perlu `sumberGambar`.
      // Nomor di gambar = urutan `diagram.langkah` di bawah. Kalau langkah berubah, gambarnya ikut diubah.
      gambar: `${GAMBAR}/img_037_aas-alur.webp`,
      keteranganGambar: "Skema sederhana. Nomor di gambar sama dengan nomor penjelasan di Mekanisme Alat.",
      // Sumber isi (rincian per kalimat: postcard-ar/docs/info_aas_tlc_lcmsms.md):
      // - Univ. Toronto, Flame AAS; LibreTexts, Analytical Chemistry 2.1 bab 10.4; Whitman College, FAAS bab 3
      // - PPPOMN BPOM, artikel edukasi laboratorium pangan 6; Laporan Tahunan BBPOM di Mataram 2019
      ringkas:
        "AAS (Spektrometri Serapan Atom) adalah alat untuk mengukur kadar unsur logam dalam sampel. Sampel dipanaskan sampai terurai jadi atom bebas, lalu dilihat seberapa banyak atom itu menyerap cahaya dari lampu khusus.",
      fungsi:
        "Mengukur logam seperti timbal, kadmium, atau tembaga pada pangan. Di BBPOM di Mataram, AAS tercatat dipakai untuk menguji kosmetik, obat tradisional, dan suplemen kesehatan (Laporan Tahunan 2019).",

      model: {
        src: `${MODEL}/mdl_004_aas.glb?v=${ASET_VERSI}`,
        // Lebar postcard = 1 unit. Pengguna juga bisa cubit 2 jari untuk zoom.
        scale: 0.72,
        position: "0 -0.38 0.1",
        rotation: "0 0 0",
        // Klip animasi dari Blender (mdl_004_aas.py). Diputar otomatis saat postcard terdeteksi.
        animasi: { klip: "AAS_Animasi", autoplay: true, kecepatan: 1 },
      },

      info: [
        {
          judul: "Cara kerja singkat",
          isi: "Bayangkan atom logam seperti kacamata hitam yang hanya menahan satu warna cahaya. Lampu khusus memancarkan warna itu melewati nyala api berisi atom sampel. Makin banyak cahaya yang hilang, makin banyak logamnya.",
        },
        {
          judul: "Kenapa lampunya khusus?",
          isi: "Tiap unsur hanya menyerap cahaya dengan panjang gelombang tertentu. Karena itu katoda lampunya dibuat dari unsur yang mau diukur, misalnya lampu timbal untuk mengukur timbal.",
        },
        {
          judul: "Ada versi tanpa api",
          isi: "Model 3D ini menunjukkan versi nyala api. Ada juga versi tungku grafit: sampel dipanaskan listrik di tabung kecil, sehingga lebih peka untuk kadar yang sangat rendah. [CEK AHLI: versi yang dipakai di BBPOM di Mataram]",
        },
      ],

      // `part` = nama/awalan objek di model Blender (anak langsung "AAS"). Saat langkah dipilih, bagian itu disorot.
      diagram: {
        judul: "Alur proses di dalam AAS",
        langkah: [
          { id: "sampel", label: "Autosampler", part: "AS_Autosampler", tahap: "Persiapan",
            isi: "Piringan berputar membawa botol sampel ke bawah jarum, lalu jarum mengambil sampel yang sudah jadi larutan. [CEK AHLI]" },
          { id: "nebulizer", label: "Nebulizer", part: "AA_Nebulizer", tahap: "Sampel masuk",
            isi: "Aliran gas menyedot larutan sampel dan mengubahnya jadi kabut halus (aerosol)." },
          { id: "kabut", label: "Ruang kabut", part: "AA_SprayChamber", tahap: "Sampel masuk",
            isi: "Tetesan besar tertahan dan dibuang lewat saluran pembuangan. Sampai 95% sampel tidak ikut ke nyala api, hanya kabut paling halus yang lanjut." },
          { id: "nyala", label: "Pembakar & nyala api", part: "AA_Burner", tahap: "Atomisasi",
            isi: "Kabut masuk ke nyala api udara-asetilena bersuhu sekitar 2.100–2.400 °C. Pelarutnya menguap, lalu senyawanya terurai jadi atom bebas." },
          { id: "lampu", label: "Lampu katoda", part: "AA_Lamp", tahap: "Penyerapan",
            isi: "Lampu memancarkan cahaya khas unsur yang diukur, menembus nyala api. Atom unsur itu menyerap sebagian cahayanya." },
          { id: "monokromator", label: "Monokromator", part: "AA_Monochromator", tahap: "Pembacaan",
            isi: "Cahaya dipisahkan menurut panjang gelombangnya, lalu hanya yang dibutuhkan yang diteruskan. Cahaya lain yang mengganggu ditahan." },
          { id: "detektor", label: "Detektor", part: "AA_Detector", tahap: "Pembacaan",
            isi: "Sisa cahaya diubah jadi sinyal listrik dan diperkuat. Makin redup cahayanya, makin banyak yang diserap atom." },
          { id: "data", label: "Hasil", part: "DATA_Calibration", tahap: "Data",
            isi: "Serapan sampel dicocokkan ke kurva kalibrasi, yaitu grafik dari larutan standar yang kadarnya sudah diketahui. Dari situ kadar logam bisa dihitung." },
        ],
      },

      // Bagian yang bisa DIKETUK di model 3D (mode fokus). Dicek dari atas, yang pertama cocok dipakai.
      modul: [
        { part: "AS_Autosampler", nama: "Autosampler", langkah: "sampel",
          isi: "Piringan berisi botol sampel dan jarum pengambil. Banyak sampel bisa diukur bergantian secara otomatis. [CEK AHLI: ada atau tidaknya di BBPOM di Mataram]" },
        { part: "GAS_Supply", nama: "Selang gas", langkah: "nyala",
          isi: "Menyalurkan udara dan asetilena untuk nyala api. Perbandingan dan laju kedua gas diatur karena ikut memengaruhi hasil pengukuran." },
        { part: "AA_Nebulizer", nama: "Nebulizer (pembuat kabut)", langkah: "nebulizer",
          isi: "Aliran gas menurunkan tekanan di ujung pipa kecil, sehingga larutan sampel tersedot lalu keluar sebagai kabut halus." },
        { part: "AA_SprayChamber", nama: "Ruang kabut", langkah: "kabut",
          isi: "Menahan tetesan yang terlalu besar dan mengalirkannya ke pembuangan, sehingga yang sampai ke pembakar hanya kabut halus." },
        { part: "AA_Burner", nama: "Pembakar & nyala api", langkah: "nyala",
          isi: "Kepala pembakar punya celah panjang, sehingga nyalanya melebar dan cahaya lampu melewati lebih banyak atom. Pengukuran jadi lebih peka." },
        { part: "AA_Chimney", nama: "Cerobong gas buang",
          isi: "Jalan keluar asap dan uap logam dari nyala api. Di laboratorium, gas ini harus disedot keluar ruangan." },
        { part: "AA_Lamp", nama: "Lampu katoda berongga", langkah: "lampu",
          isi: "Tabung kaca berisi gas neon atau argon bertekanan rendah. Katodanya dibuat dari unsur yang diukur, jadi biasanya satu lampu untuk satu unsur." },
        { part: "AA_Lens", nama: "Lensa",
          isi: "Mengarahkan cahaya yang sudah melewati nyala api ke bagian pembaca. [CEK AHLI]" },
        { part: "AA_Monochromator", nama: "Monokromator", langkah: "monokromator",
          isi: "Kisi memecah cahaya menurut panjang gelombang, lalu celah sempit meloloskan yang dibutuhkan saja. [CEK AHLI: susunan cermin di model 3D]" },
        { part: "AA_Detector", nama: "Detektor cahaya", langkah: "detektor",
          isi: "Tabung pengganda foton (photomultiplier) memperkuat cahaya yang sangat lemah jadi sinyal listrik. [CEK AHLI: jenis detektor di alat BBPOM]" },
        { part: "AA_Housing", nama: "Badan alat AAS",
          isi: "Melindungi lampu, nyala api, dan bagian optik. Di animasi pintunya terbuka supaya isinya kelihatan, sedangkan saat dipakai pelindung nyala harus tertutup. [CEK AHLI]" },
        { part: "DATA_Calibration", nama: "Kurva kalibrasi", langkah: "data",
          isi: "Contoh hasil untuk timbal (Pb). Garis dibuat dari beberapa larutan standar, titik oranye adalah sampel. Angkanya hanya ilustrasi, bukan data asli." },
      ],

      fitur: { bongkar: false },
    },

    {
      id: "005",
      targetIndex: 4,
      nama: "TLC",
      namaPanjang: "Thin Layer Chromatography (Kromatografi Lapis Tipis)",
      kategori: "Instrumen analisis kimia",
      lokasi: "Laboratorium [CEK AHLI: nama ruang]",
      // Ilustrasi buatan sendiri (postcard-ar/design/source/aas_tlc_lcmsms_alur_gen.py). Nomor = `diagram.langkah`.
      gambar: `${GAMBAR}/img_038_tlc-alur.webp`,
      keteranganGambar: "Skema sederhana. Nomor di gambar sama dengan nomor penjelasan di Mekanisme Alat.",
      // Sumber isi (rincian per kalimat: postcard-ar/docs/info_aas_tlc_lcmsms.md):
      // - LibreTexts, Thin Layer Chromatography; Processes 2025, 13(11), 3497 (review TLC/HPTLC)
      // - Halaman produk alat penotol, visualizer, dan scanner TLC; Laporan Tahunan BBPOM di Mataram 2019
      ringkas:
        "TLC atau Kromatografi Lapis Tipis (KLT) adalah teknik untuk memisahkan senyawa dalam campuran. Sampel ditaruh di pelat berlapis tipis, lalu pelarut yang merambat naik membawa tiap senyawa dengan kecepatan berbeda.",
      fungsi:
        "Mengenali senyawa di dalam sampel dan mengukur kadarnya, dengan membandingkannya ke zat standar di pelat yang sama. Di BBPOM di Mataram, KLT tercatat dipakai untuk menguji kosmetik, obat tradisional, dan suplemen kesehatan (Laporan Tahunan 2019).",

      model: {
        src: `${MODEL}/mdl_005_tlc.glb?v=${ASET_VERSI}`,
        // Lebar postcard = 1 unit. Pengguna juga bisa cubit 2 jari untuk zoom.
        scale: 0.78,
        position: "0 -0.5 0.1",
        rotation: "0 0 0",
        // Klip animasi dari Blender (mdl_005_tlc.py). Diputar otomatis saat postcard terdeteksi.
        animasi: { klip: "TLC_Animasi", autoplay: true, kecepatan: 1 },
      },

      info: [
        {
          judul: "Cara kerja singkat",
          isi: "Pernah lihat tinta spidol di tisu basah yang melebar jadi beberapa warna? Prinsipnya mirip. Senyawa yang lebih suka ikut pelarut naik lebih jauh, yang lebih suka menempel di pelat tertinggal di bawah.",
        },
        {
          judul: "Apa itu nilai Rf?",
          isi: "Rf adalah jarak tempuh senyawa dibagi jarak tempuh pelarut, nilainya antara 0 dan 1. Di kondisi yang sama, senyawa yang sama punya Rf yang sama, jadi bisa dibandingkan dengan zat standar.",
        },
        {
          judul: "Satu sistem, beberapa alat",
          isi: "TLC di sini terdiri dari alat penotol sampel, bejana pengembang, alat foto, dan pemindai. Pelatnya berpindah dari satu alat ke alat berikutnya. [CEK AHLI: susunan alat di BBPOM di Mataram]",
        },
      ],

      // `part` = nama/awalan objek di model Blender (anak langsung "TLC"). Saat langkah dipilih, bagian itu disorot.
      diagram: {
        judul: "Alur proses TLC",
        langkah: [
          { id: "sampel", label: "Rak sampel", part: "TS_VialRack", tahap: "Persiapan",
            isi: "Sampel cair dan zat standar disiapkan di botol kecil (vial), lalu diambil jarum suntik secara otomatis." },
          { id: "totol", label: "Penotolan", part: "TS_Syringe", tahap: "Penotolan",
            isi: "Jarum menyemprotkan sampel jadi pita-pita tipis di dekat tepi bawah pelat." },
          { id: "bejana", label: "Bejana pengembang", part: "DC_Chamber", tahap: "Pemisahan",
            isi: "Pelat berdiri di bejana tertutup berisi sedikit pelarut. Pelarut merambat naik lewat celah-celah halus di lapisan pelat dan membawa senyawa dengan kecepatan berbeda." },
          { id: "lampu", label: "Cahaya putih & UV", part: "VZ_Cabinet", tahap: "Pemotretan",
            isi: "Pelat kering disinari cahaya putih, UV 254 nm, atau UV 366 nm. Banyak senyawa tidak berwarna, tapi kelihatan di bawah UV." },
          { id: "foto", label: "Kamera", part: "VZ_Camera", tahap: "Pemotretan",
            isi: "Kamera memotret seluruh pelat, sehingga sampel dan standar bisa dibandingkan berdampingan." },
          { id: "pindai", label: "Pemindai", part: "SC_Optics", tahap: "Pengukuran",
            isi: "Berkas cahaya menyusuri tiap jalur di pelat. Alat mengukur cahaya yang dipantulkan untuk tahu di mana senyawa berada dan seberapa banyak." },
          { id: "data", label: "Densitogram", part: "DATA_Densitogram", tahap: "Data",
            isi: "Hasilnya grafik puncak. Letak puncak (Rf) membantu mengenali senyawa, tinggi atau luas puncak dibandingkan dengan standar untuk menghitung kadar." },
        ],
      },

      // Bagian yang bisa DIKETUK di model 3D (mode fokus). Dicek dari atas, yang pertama cocok dipakai.
      modul: [
        { part: "TS_VialRack", nama: "Rak vial", langkah: "sampel",
          isi: "Tempat botol kecil berisi sampel dan zat standar yang menunggu giliran diambil." },
        { part: "TS_Syringe", nama: "Jarum penotol", langkah: "totol",
          isi: "Jarum suntik yang bergeser di atas pelat dan menyemprotkan sampel jadi pita atau titik. Jarum dibilas saat berganti sampel." },
        { part: "TS_PlateTable", nama: "Meja pelat", langkah: "totol",
          isi: "Tempat pelat saat ditotol. Pelatnya dari kaca, aluminium, atau plastik yang dilapisi silika gel tipis. Di model 3D mejanya dimiringkan supaya pelat kelihatan." },
        { part: "TS_Solvent", nama: "Botol pembilas", langkah: "totol",
          isi: "Pelarut untuk membilas jarum supaya sampel sebelumnya tidak terbawa. [CEK AHLI: isi tiap botol]" },
        { part: "TS_Sampler", nama: "Alat penotol otomatis", langkah: "totol",
          isi: "Menaruh sampel di pelat dengan letak dan jumlah yang diatur, sehingga lebih seragam daripada ditotol dengan tangan. [CEK AHLI]" },
        { part: "DC_Chamber", nama: "Bejana pengembang", langkah: "bejana",
          isi: "Bejana kaca bertutup. Letak sampel harus di atas permukaan pelarut supaya tidak larut ke dalam bejana. Tutupnya mengurangi penguapan." },
        { part: "VZ_Lamp", nama: "Lampu putih & UV", langkah: "lampu",
          isi: "UV 254 nm membuat senyawa penyerap UV tampak gelap di pelat berpendar. UV 366 nm menampilkan senyawa yang bisa berpendar sendiri." },
        { part: "VZ_Camera", nama: "Kamera", langkah: "foto",
          isi: "Merekam gambar seluruh pelat sebagai dokumentasi hasil pengujian." },
        { part: "VZ_Cabinet", nama: "Lemari foto (visualizer)", langkah: "lampu",
          isi: "Kotak tertutup tempat pelat disinari dan difoto, supaya cahaya ruangan tidak mengganggu. [CEK AHLI]" },
        { part: "SC_Optics", nama: "Kepala optik", langkah: "pindai",
          isi: "Mengirim berkas cahaya dengan panjang gelombang yang dipilih ke pelat, lalu membaca pantulan atau pendarannya." },
        { part: "SC_Stage", nama: "Meja pemindai", langkah: "pindai",
          isi: "Digerakkan motor supaya pelat bergeser dengan sangat teliti di bawah berkas cahaya." },
        { part: "SC_Scanner", nama: "Pemindai (densitometer)", langkah: "pindai",
          isi: "Alat yang mengubah pita-pita di pelat jadi grafik puncak, sehingga kadar senyawa bisa dihitung." },
        { part: "DATA_Densitogram", nama: "Foto pelat & densitogram", langkah: "data",
          isi: "Kiri: foto pelat setelah pemisahan. Kanan: densitogram satu jalur. Jarak pita dan tinggi puncak hanya ilustrasi, bukan data asli." },
      ],

      fitur: { bongkar: false },
    },

    {
      id: "006",
      targetIndex: 5,
      nama: "LC-MS/MS",
      namaPanjang: "Liquid Chromatography – Tandem Mass Spectrometry",
      kategori: "Instrumen analisis kimia",
      lokasi: "Laboratorium [CEK AHLI: nama ruang]",
      // Ilustrasi buatan sendiri (postcard-ar/design/source/aas_tlc_lcmsms_alur_gen.py). Nomor = `diagram.langkah`.
      gambar: `${GAMBAR}/img_039_lcmsms-alur.webp`,
      keteranganGambar: "Skema sederhana. Nomor di gambar sama dengan nomor penjelasan di Mekanisme Alat.",
      // Sumber isi (rincian per kalimat: postcard-ar/docs/info_aas_tlc_lcmsms.md):
      // - Thomas dkk. 2022, Nat Rev Methods Primers (PMC9735147): ESI, triple quadrupole, SRM, kurva kalibrasi
      // - LibreTexts, Analytical Chemistry 2.1 bab 12.5: pelarut, degasser, pompa, autosampler, kolom
      // - PPPOMN BPOM, artikel edukasi laboratorium pangan 6; Laporan Tahunan BBPOM di Mataram 2019
      ringkas:
        "LC-MS/MS (Kromatografi Cair – Spektrometri Massa Tandem) adalah alat untuk mengenali dan mengukur senyawa dalam campuran, walau kadarnya sangat kecil. Senyawa dipisahkan dulu, lalu ditimbang massanya dua kali.",
      fungsi:
        "Mendeteksi residu pestisida, racun jamur (mikotoksin), residu obat hewan, dan cemaran kimia lain pada pangan. Di BBPOM di Mataram, LC-MS/MS tercatat dipakai untuk menguji kosmetik (Laporan Tahunan 2019).",

      model: {
        src: `${MODEL}/mdl_006_lcmsms.glb?v=${ASET_VERSI}`,
        // Lebar postcard = 1 unit. Pengguna juga bisa cubit 2 jari untuk zoom.
        scale: 0.74,
        position: "0 -0.38 0.1",
        rotation: "0 0 0",
        // Klip animasi dari Blender (mdl_006_lcmsms.py). Diputar otomatis saat postcard terdeteksi.
        animasi: { klip: "LCMSMS_Animasi", autoplay: true, kecepatan: 1 },
      },

      info: [
        {
          judul: "Cara kerja singkat",
          isi: "Bayangkan dua petugas pemeriksa. Petugas pertama hanya meloloskan senyawa dengan massa yang dicari. Senyawa itu dipecah, lalu petugas kedua mencocokkan pecahannya. Kalau dua-duanya cocok, hasilnya jauh lebih meyakinkan.",
        },
        {
          judul: "Kenapa ada dua \"MS\"?",
          isi: "MS yang pertama memilih ion utuh (ion induk), MS yang kedua memilih pecahannya (ion produk). Pasangan ion induk dan produk ini khas untuk tiap senyawa.",
        },
        {
          judul: "Bedanya dengan GC-MS",
          isi: "GC-MS memakai gas dan cocok untuk senyawa yang mudah menguap. LC-MS/MS memakai cairan, jadi bisa untuk senyawa yang sulit menguap atau tidak tahan panas. [CEK AHLI]",
        },
      ],

      // `part` = nama/awalan objek di model Blender (anak langsung "LCMSMS"). Saat langkah dipilih, bagian itu disorot.
      diagram: {
        judul: "Alur proses di dalam LC-MS/MS",
        langkah: [
          { id: "botol", label: "Botol pelarut", part: "LC_Bottle", tahap: "Persiapan",
            isi: "Pelarut (fase gerak) disedot dari botol, lalu gelembung udaranya dibuang dulu supaya pembacaan tidak terganggu." },
          { id: "pompa", label: "Pompa", part: "LC_Pump", tahap: "LC",
            isi: "Piston bergantian mendorong pelarut dengan aliran yang stabil dan tekanan sampai ratusan atmosfer." },
          { id: "autosampler", label: "Autosampler", part: "LC_Autosampler", tahap: "LC",
            isi: "Jarum otomatis mengambil sampel dari vial lalu memasukkannya ke aliran pelarut." },
          { id: "kolom", label: "Kolom", part: "LC_Column", tahap: "LC",
            isi: "Tabung baja berisi butiran silika sangat halus. Tiap senyawa tertahan berbeda-beda, sehingga keluar satu per satu di waktu yang berbeda." },
          { id: "ion", label: "Sumber ion", part: "MS_IonSource", tahap: "Ionisasi",
            isi: "Cairan disemprotkan dari jarum bertegangan tinggi jadi tetesan bermuatan. Gas panas menguapkan pelarutnya, sehingga tersisa ion senyawa (elektrospray)." },
          { id: "q1", label: "Quadrupole 1 (Q1)", part: "MS_Q1", tahap: "MS pertama",
            isi: "Batang bertegangan listrik menyaring ion menurut massa per muatan (m/z). Hanya ion induk yang dicari yang lolos." },
          { id: "sel", label: "Sel tumbukan", part: "MS_CollisionCell", tahap: "Pemecahan",
            isi: "Ion induk menabrak gas inert, misalnya argon atau nitrogen, sampai pecah jadi ion produk." },
          { id: "q3", label: "Quadrupole 3 (Q3)", part: "MS_Q3", tahap: "MS kedua",
            isi: "Pecahan ion disaring sekali lagi. Hanya ion produk yang khas untuk senyawa itu yang diteruskan." },
          { id: "detektor", label: "Detektor", part: "MS_Detector", tahap: "Deteksi",
            isi: "Ion yang lolos mengenai detektor dan diubah jadi sinyal listrik. Makin banyak ion, makin kuat sinyalnya." },
          { id: "data", label: "Hasil", part: "DATA_Chromatogram", tahap: "Data",
            isi: "Sinyal digambar jadi puncak. Waktu munculnya membantu mengenali senyawa, luas puncaknya dibandingkan dengan standar untuk menghitung kadar." },
        ],
      },

      // Bagian yang bisa DIKETUK di model 3D (mode fokus). Dicek dari atas, yang pertama cocok dipakai.
      modul: [
        { part: "LC_Bottle", nama: "Botol pelarut", langkah: "botol",
          isi: "Berisi pelarut yang membawa sampel melewati kolom. Beberapa pelarut bisa dicampur dengan perbandingan yang diatur." },
        { part: "LC_Degasser", nama: "Degasser", langkah: "botol",
          isi: "Membuang gas yang terlarut di pelarut. Kalau tidak dibuang, gas bisa jadi gelembung dan mengganggu pembacaan." },
        { part: "LC_Pump", nama: "Pompa", langkah: "pompa",
          isi: "Saat satu piston mendorong, piston lain mengisi ulang. Hasilnya aliran pelarut tetap rata tanpa denyut." },
        { part: "LC_Autosampler", nama: "Autosampler", langkah: "autosampler",
          isi: "Rak vial sampel dan jarum otomatis yang memasukkan sampel ke aliran pelarut bertekanan tinggi." },
        { part: "LC_Column", nama: "Kolom kromatografi", langkah: "kolom",
          isi: "Tempat campuran dipisahkan. Pita oranye, kuning, dan ungu di animasi mewakili tiga senyawa yang bergerak dengan kecepatan berbeda. [CEK AHLI: arah aliran di model 3D]" },
        { part: "LC_Oven", nama: "Oven kolom", langkah: "kolom",
          isi: "Menjaga suhu kolom tetap, supaya waktu keluar tiap senyawa konsisten. [CEK AHLI]" },
        { part: "MS_IonSource", nama: "Sumber ion (elektrospray)", langkah: "ion",
          isi: "Penghubung bagian LC dan MS. Di sini cairan berubah jadi kabut bermuatan, lalu jadi ion berbentuk gas yang bisa dibaca MS." },
        { part: "MS_Inlet", nama: "Lubang masuk ion", langkah: "ion",
          isi: "Celah kecil yang melewatkan ion dari ruang semprot ke ruang hampa udara. [CEK AHLI]" },
        { part: "MS_Q1", nama: "Quadrupole 1 (Q1)", langkah: "q1",
          isi: "Penyaring massa pertama. Tegangan listrik di batangnya diatur supaya hanya ion dengan m/z tertentu yang bisa lewat." },
        { part: "MS_CollisionCell", nama: "Sel tumbukan (Q2)", langkah: "sel",
          isi: "Ruang berisi gas tempat ion induk dipecah. Pola pecahannya khas, seperti sidik jari senyawa." },
        { part: "MS_Q3", nama: "Quadrupole 3 (Q3)", langkah: "q3",
          isi: "Penyaring massa kedua, khusus memilih pecahan ion. Penyaringan dua kali inilah yang membuat LC-MS/MS sangat selektif." },
        { part: "MS_Detector", nama: "Detektor ion", langkah: "detektor",
          isi: "Menghitung ion yang lolos dari Q3 dan mengubahnya jadi sinyal listrik. [CEK AHLI: jenis detektor]" },
        { part: "MS_Vacuum", nama: "Pompa vakum",
          isi: "Menjaga ruang MS hampa udara, supaya ion bisa bergerak sampai ke detektor tanpa menabrak molekul udara." },
        { part: "MS_Unit", nama: "Spektrometer massa",
          isi: "Badan MS berisi Q1, sel tumbukan, Q3, dan detektor. Jendelanya terbuka di animasi supaya isinya kelihatan. [CEK AHLI: susunan bagian dalam disederhanakan]" },
        { part: "DATA_Chromatogram", nama: "Kromatogram", langkah: "data",
          isi: "Tiga puncak untuk senyawa A, B, dan C sesuai urutan keluarnya dari kolom. Tinggi puncak hanya ilustrasi, bukan data asli." },
      ],

      fitur: { bongkar: false },
    },
  ],
};

export default arConfig;
