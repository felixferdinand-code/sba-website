import { db, pool } from './db.js'
import { hashPassword } from './security.js'
import { CUSTOM_CONFIGS } from './customization.js'

const IMG = {
  hero: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1600&q=80',
  building: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
  house: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  site: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80',
  engineer: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1200&q=80',
  architecture: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
  interior: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
  crane: 'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1200&q=80',
  warehouse: 'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=1200&q=80',
  steel: 'https://images.unsplash.com/photo-1531834685032-c34bf0d84c77?auto=format&fit=crop&w=1200&q=80',
  appleCabin: '/images/products/apple-cabin.jpg',
  appleCabinExterior: '/images/products/apple-cabin-exterior.jpg',
  meetingPod: '/images/products/meeting-pod.jpg',
  sleepingPod: '/images/products/sleeping-pod.jpg',
  bathroomPod: '/images/products/bathroom-pod.jpg',
  toiletPod: '/images/products/toilet-pod.jpg',
}

const BOM = {
  'PRF-RSH-36': [
    { name: 'Struktur baja ringan galvanis', qty: 12, unit: 'm²', unitPrice: 450000 },
    { name: 'Panel dinding ACP + insulasi', qty: 46, unit: 'm²', unitPrice: 385000 },
    { name: 'Atap metal + insulasi', qty: 16, unit: 'm²', unitPrice: 420000 },
    { name: 'Kaca tempered 8 mm + kusen aluminium', qty: 10, unit: 'm²', unitPrice: 1250000 },
    { name: 'Pintu aluminium + hardware', qty: 1, unit: 'unit', unitPrice: 4500000 },
    { name: 'Lantai vinyl SPC', qty: 12, unit: 'm²', unitPrice: 285000 },
    { name: 'Plafon + insulasi', qty: 12, unit: 'm²', unitPrice: 165000 },
    { name: 'Instalasi listrik & lighting', qty: 1, unit: 'set', unitPrice: 6500000 },
    { name: 'Instalasi plumbing & sanitair', qty: 1, unit: 'set', unitPrice: 8200000 },
    { name: 'Furniture & kitchen set', qty: 1, unit: 'set', unitPrice: 8000000 },
    { name: 'Finishing & pengecatan', qty: 12, unit: 'm²', unitPrice: 175000 },
    { name: 'Upah produksi pabrik + QC', qty: 1, unit: 'lot', unitPrice: 18000000 },
  ],
  'PRF-GDG-500': [
    { name: 'Struktur baja WF + erection', qty: 18, unit: 'ton', unitPrice: 16500000 },
    { name: 'Atap metal deck + insulasi', qty: 1000, unit: 'm²', unitPrice: 265000 },
    { name: 'Dinding panel sandwich 50 mm', qty: 720, unit: 'm²', unitPrice: 235000 },
    { name: 'Pondasi & sloof beton', qty: 1, unit: 'lot', unitPrice: 185000000 },
    { name: 'Lantai beton hardener', qty: 1000, unit: 'm²', unitPrice: 295000 },
    { name: 'Pintu & jendela industrial', qty: 1, unit: 'set', unitPrice: 42000000 },
    { name: 'Kelistrikan & penerangan', qty: 1, unit: 'set', unitPrice: 78000000 },
    { name: 'Drainase & utilitas', qty: 1, unit: 'set', unitPrice: 38000000 },
    { name: 'Mobilisasi & upah erection', qty: 1, unit: 'lot', unitPrice: 105000000 },
  ],
  'PRF-MSK-20': [
    { name: 'Struktur rangka baja', qty: 1, unit: 'set', unitPrice: 6000000 },
    { name: 'Panel akustik dinding', qty: 20, unit: 'm²', unitPrice: 385000 },
    { name: 'Atap + insulasi', qty: 4, unit: 'm²', unitPrice: 420000 },
    { name: 'Kaca tempered + kusen aluminium', qty: 4, unit: 'm²', unitPrice: 1350000 },
    { name: 'Pintu kaca aluminium', qty: 1, unit: 'unit', unitPrice: 3500000 },
    { name: 'Lantai vinyl', qty: 3.68, unit: 'm²', unitPrice: 285000 },
    { name: 'Plafon akustik', qty: 3.68, unit: 'm²', unitPrice: 220000 },
    { name: 'Ventilasi & AC', qty: 1, unit: 'set', unitPrice: 3500000 },
    { name: 'Kelistrikan & lighting', qty: 1, unit: 'set', unitPrice: 2200000 },
    { name: 'Furniture meja & bench', qty: 1, unit: 'set', unitPrice: 3500000 },
    { name: 'Upah produksi & finishing', qty: 1, unit: 'lot', unitPrice: 6000000 },
  ],
  'PRF-PNL-100': [
    { name: 'Steel sheet 0,4 mm', qty: 2.1, unit: 'm²', unitPrice: 68000 },
    { name: 'Polyurethane resin', qty: 1.1, unit: 'kg', unitPrice: 52000 },
    { name: 'Adhesive & sealant', qty: 0.15, unit: 'kg', unitPrice: 85000 },
    { name: 'Protective film', qty: 2.1, unit: 'm²', unitPrice: 6000 },
    { name: 'Upah produksi & packing', qty: 1, unit: 'm²', unitPrice: 48000 },
  ],
  'PRF-TRS-30': [
    { name: 'Baja galvanis G550', qty: 4.2, unit: 'kg', unitPrice: 18000 },
    { name: 'Sekrup & aksesoris', qty: 1, unit: 'set', unitPrice: 8000 },
    { name: 'Cutting & forming', qty: 1, unit: 'm²', unitPrice: 12000 },
    { name: 'Galvanis coating', qty: 1, unit: 'm²', unitPrice: 7000 },
    { name: 'Packing & QC', qty: 1, unit: 'm²', unitPrice: 4000 },
  ],
  'PRF-TOI-06': [
    { name: 'Shell komposit FRP', qty: 1, unit: 'set', unitPrice: 8000000 },
    { name: 'Panel ribbed exterior', qty: 16, unit: 'm²', unitPrice: 650000 },
    { name: 'Lantai composite + waterproofing', qty: 2.57, unit: 'm²', unitPrice: 1200000 },
    { name: 'Wastafel + cermin + kabinet', qty: 1, unit: 'set', unitPrice: 6000000 },
    { name: 'Shower + toilet + kran', qty: 1, unit: 'set', unitPrice: 7500000 },
    { name: 'Instalasi listrik, exhaust, lampu', qty: 1, unit: 'set', unitPrice: 3200000 },
    { name: 'Pintu & hardware', qty: 1, unit: 'unit', unitPrice: 2500000 },
    { name: 'Upah produksi & QC', qty: 1, unit: 'lot', unitPrice: 4300000 },
  ],
  'PRF-TOI-01': [
    { name: 'Shell komposit FRP', qty: 1, unit: 'set', unitPrice: 6000000 },
    { name: 'Panel ribbed exterior', qty: 13, unit: 'm²', unitPrice: 650000 },
    { name: 'Lantai composite + waterproofing', qty: 2.06, unit: 'm²', unitPrice: 1200000 },
    { name: 'Wastafel + kabinet', qty: 1, unit: 'set', unitPrice: 4000000 },
    { name: 'Toilet + jetspray', qty: 1, unit: 'set', unitPrice: 3500000 },
    { name: 'Instalasi listrik, exhaust, lampu', qty: 1, unit: 'set', unitPrice: 2200000 },
    { name: 'Pintu & hardware', qty: 1, unit: 'unit', unitPrice: 2000000 },
    { name: 'Upah produksi & QC', qty: 1, unit: 'lot', unitPrice: 2500000 },
  ],
  'PRF-SLP-01': [
    { name: 'Shell komposit FRP', qty: 1, unit: 'set', unitPrice: 7000000 },
    { name: 'Panel akustik interior', qty: 6, unit: 'm²', unitPrice: 385000 },
    { name: 'Kasur 3 segmen + busa', qty: 1, unit: 'set', unitPrice: 3500000 },
    { name: 'Lantai vinyl', qty: 2.4, unit: 'm²', unitPrice: 285000 },
    { name: 'Kaca tempered + kusen', qty: 1.5, unit: 'm²', unitPrice: 1350000 },
    { name: 'Pintu & hardware', qty: 1, unit: 'set', unitPrice: 1200000 },
    { name: 'Lighting & soket', qty: 1, unit: 'set', unitPrice: 1500000 },
    { name: 'Ventilasi & exhaust', qty: 1, unit: 'set', unitPrice: 900000 },
    { name: 'Upah produksi & finishing', qty: 1, unit: 'lot', unitPrice: 5000000 },
  ],
}

const products = [
  // MATERIAL
  {
    sku: 'MAT-SMN-50', slug: 'semen-portland-composite-50kg', name: 'Semen Portland Composite 50 kg',
    category: 'material', subcategory: 'Semen & Mortar', price: 68000, unit: 'sak', min_order: 10,
    short_desc: 'Semen PPC berkualitas untuk struktur beton dan pasangan bata.',
    description: 'Semen Portland Composite (PPC) kemasan 50 kg dengan kekuatan tekan tinggi dan ketahanan sulfat yang baik. Cocok untuk pekerjaan struktur, pasangan dinding, plesteran, dan acian pada proyek residensial maupun komersial.',
    specs: [['Berat', '50 kg'], ['Tipe', 'PPC (Portland Composite)'], ['Kekuatan tekan', '≥ 42,5 MPa (28 hari)'], ['Warna', 'Abu-abu']],
    image_url: IMG.warehouse, featured: 1,
  },
  {
    sku: 'MAT-BSI-10', slug: 'besi-beton-ulir-10mm', name: 'Besi Beton Ulir 10 mm SNI',
    category: 'material', subcategory: 'Baja Tulangan', price: 92000, unit: 'batang', min_order: 20,
    short_desc: 'Baja tulangan ulir bersertifikat SNI untuk struktur beton bertulang.',
    description: 'Besi beton ulir diameter 10 mm panjang 12 meter, diproduksi sesuai SNI 2052:2017. Memiliki daya lekat optimal dengan beton dan cocok untuk kolom, balok, serta pelat lantai.',
    specs: [['Diameter', '10 mm'], ['Panjang', '12 m'], ['Standar', 'SNI 2052:2017'], ['BjTS', '420 MPa']],
    image_url: IMG.steel, featured: 1,
  },
  {
    sku: 'MAT-BTK-60', slug: 'bata-ringan-hebel-60x20x10', name: 'Bata Ringan Hebel 60x20x10 cm',
    category: 'material', subcategory: 'Dinding', price: 7800, unit: 'pcs', min_order: 100,
    short_desc: 'Bata ringan AAC presisi, ringan, dan cepat pemasangannya.',
    description: 'Bata ringan AAC dengan dimensi 60 x 20 x 10 cm. Bobot ringan, isolasi termal baik, permukaan presisi sehingga mengurangi kebutuhan plester. Ideal untuk dinding eksterior dan interior.',
    specs: [['Dimensi', '60 x 20 x 10 cm'], ['Berat', '± 8,5 kg'], ['Densitas', '600 kg/m³'], ['Isi per m³', '83 pcs']],
    image_url: IMG.architecture, featured: 0,
  },
  {
    sku: 'MAT-KRM-40', slug: 'keramik-porcelain-60x60', name: 'Keramik Porcelain 60x60 cm Matte',
    category: 'material', subcategory: 'Finishing', price: 128000, unit: 'm²', min_order: 5,
    short_desc: 'Keramik porcelain premium motif marmer, anti gores.',
    description: 'Keramik porcelain ukuran 60 x 60 cm dengan finishing matte dan motif marmer elegan. Tingkat penyerapan air rendah, tahan gores, dan mudah dibersihkan untuk area komersial maupun hunian.',
    specs: [['Ukuran', '60 x 60 cm'], ['Finishing', 'Matte'], ['Penyerapan air', '< 0,5%'], ['Isi per dus', '4 pcs (1,44 m²)']],
    image_url: IMG.interior, featured: 0,
  },
  {
    sku: 'MAT-CAT-25', slug: 'cat-eksterior-premium-25kg', name: 'Cat Eksterior Premium 25 kg',
    category: 'material', subcategory: 'Finishing', price: 745000, unit: 'pail', min_order: 1,
    short_desc: 'Cat eksterior tahan cuaca dengan perlindungan anti jamur.',
    description: 'Cat eksterior premium berbasis akrilik dengan teknologi anti jamur dan tahan UV. Daya sebar tinggi hingga 10–12 m²/liter per lapis, cocok untuk iklim tropis.',
    specs: [['Berat', '25 kg'], ['Daya sebar', '10–12 m²/L'], ['Lapisan', '2–3 lapis'], ['Garansi', '5 tahun']],
    image_url: IMG.house, featured: 0,
  },
  {
    sku: 'MAT-PPA-15', slug: 'pipa-pvc-4-inch', name: 'Pipa PVC 4 inch AW',
    category: 'material', subcategory: 'MEP', price: 168000, unit: 'batang', min_order: 5,
    short_desc: 'Pipa PVC kelas AW untuk saluran air bertekanan.',
    description: 'Pipa PVC 4 inch kelas AW panjang 4 meter untuk instalasi air bersih bertekanan. Material unplasticized PVC dengan sambungan menggunakan lem PVC.',
    specs: [['Diameter', '4 inch'], ['Panjang', '4 m'], ['Kelas', 'AW'], ['Tekanan', '10 kg/cm²']],
    image_url: IMG.site, featured: 0,
  },
  {
    sku: 'MAT-BJA-WF', slug: 'baja-wf-200x100', name: 'Baja H-Beam WF 200x100x5,5x8',
    category: 'material', subcategory: 'Baja Struktur', price: 4650000, unit: 'batang', min_order: 1,
    short_desc: 'Wide flange struktural untuk gudang dan bentang lebar.',
    description: 'Baja profil WF 200x100x5,5x8 panjang 12 meter dengan sertifikat mill. Digunakan untuk kolom, balok, dan rangka struktur gudang maupun bangunan bentang lebar.',
    specs: [['Dimensi', '200 x 100 x 5,5 x 8 mm'], ['Panjang', '12 m'], ['Berat', '256 kg'], ['Material', 'SS400']],
    image_url: IMG.steel, featured: 1,
  },
  {
    sku: 'MAT-PLS-12', slug: 'plester-siap-pakai-40kg', name: 'Mortar Plester Siap Pakai 40 kg',
    category: 'material', subcategory: 'Semen & Mortar', price: 72000, unit: 'sak', min_order: 10,
    short_desc: 'Mortar instan untuk plesteran dinding yang presisi.',
    description: 'Mortar plester siap pakai berbahan dasar semen, pasir silika, dan aditif polimer. Cukup tambahkan air sesuai petunjuk, menghasilkan permukaan rata dan kuat.',
    specs: [['Berat', '40 kg'], ['Konsumsi air', '± 8–9 L'], ['Tebal aplikasi', '10–15 mm'], ['Daya sebar', '± 1,8 m²/sak']],
    image_url: IMG.site, featured: 0,
  },

  // PREFABRIKASI
  {
    sku: 'PRF-RSH-36', slug: 'rumah-prefab-type-36', name: 'Apple Cabin',
    category: 'prefabrikasi', subcategory: 'Kabin Prefab', price: 165000000, unit: 'unit', min_order: 1,
    short_desc: 'Kabin prefab 12 m² dengan kamar mandi lengkap, siap huni.',
    description: 'Apple Cabin adalah kabin prefabrikasi berdesain rounded dengan panel kayu aksen dan jendela kaca lebar. Ukuran default 2,5 × 4,8 × 2,5 m dengan luas 12 m², terdiri dari area kamar 3,7 m dan kamar mandi 1,2 m. Sudah termasuk kamar mandi lengkap (shower, toilet, sink, water heater, exhaust fan), finishing interior-eksterior, lampu, saklar, pintu, jendela, serta instalasi listrik dan plumbing. Struktur menggunakan ACP, galvanized steel, insulasi, galvalume light steel, dan cement board; tahan rayap serta dirancang untuk iklim tropis.',
    specs: [['Ukuran', '2,5 × 4,8 × 2,5 m'], ['Luas', '12 m²'], ['Layout', 'Kamar 3,7 m + KM 1,2 m'], ['Struktur', 'ACP, galvanized steel, insulasi'], ['Lantai', 'Vinyl flooring + cement board'], ['Included', 'Kamar mandi lengkap + water heater'], ['Opsi', 'Rockwool +Rp65.000/m² · Vinyl +Rp100.000/m²']],
    custom_config: CUSTOM_CONFIGS['PRF-RSH-36'],
    image_url: IMG.appleCabin, featured: 1,
  },
  {
    sku: 'PRF-GBL-36', slug: 'gable-cube-cabin', name: 'Gable Cube Cabin',
    category: 'prefabrikasi', subcategory: 'Kabin Prefab', price: 144000000, unit: 'unit', min_order: 1,
    short_desc: 'Kabin prefab beratap pelana (gable) tinggi 3,1 m dengan kamar mandi lengkap, siap huni.',
    description: 'Gable Cube Cabin adalah kabin prefabrikasi beratap pelana (gable) dengan tinggi 3,1 m. Ukuran default 2,5 × 4,8 × 3,1 m dengan luas 12 m², terdiri dari area kamar 3,6 m dan kamar mandi 1,2 m. Sudah termasuk kamar mandi lengkap (shower, toilet, sink, water heater, exhaust fan), finishing interior-eksterior, lampu, saklar, pintu, jendela, serta instalasi listrik dan plumbing. Material dinding ACP, galvanized steel, insulasi, galvalume light steel, cement board; atap metal roofing, styrofoam insulation, galvalume light steel, cement board, galvanized steel, ACP; lantai vinyl flooring, cement board, galvanized steel, ACP. Tahan rayap, insulasi termal dan suara, dirancang untuk iklim tropis, warna eksterior dapat dipersonalisasi.',
    specs: [['Ukuran', '2,5 × 4,8 × 3,1 m'], ['Luas', '12 m²'], ['Layout', 'Kamar 3,6 m + KM 1,2 m'], ['Struktur', 'ACP, galvanized steel, insulasi'], ['Atap', 'Metal roofing + insulasi styrofoam'], ['Lantai', 'Vinyl flooring + cement board'], ['Included', 'Kamar mandi lengkap + water heater'], ['Opsi', 'Rockwool +Rp65.000/m² · Vinyl +Rp100.000/m²']],
    custom_config: CUSTOM_CONFIGS['PRF-GBL-36'],
    image_url: IMG.appleCabin, featured: 1,
  },
  {
    sku: 'PRF-BAR-09', slug: 'bare-cabin', name: 'Bare Cabin',
    category: 'prefabrikasi', subcategory: 'Kabin Prefab', price: 89000000, unit: 'unit', min_order: 1,
    short_desc: 'Kabin dasar tanpa kamar mandi dengan add-on pantry, toilet, atau bathroom terpisah.',
    description: 'Bare Cabin adalah kabin dasar tanpa kamar mandi yang dapat ditambah add-on terpisah sesuai kebutuhan. Ukuran default 2,5 × 3,7 × 2,5 m dengan luas 9,2 m². Sudah termasuk finishing interior dan eksterior, lampu, saklar, pintu, jendela, serta instalasi listrik. Material dinding ACP, galvanized steel, insulasi, galvalume light steel, cement board; atap metal roofing, styrofoam insulation, galvalume light steel, cement board, galvanized steel, ACP; lantai vinyl flooring, cement board, galvanized steel, ACP. Tahan rayap, insulasi termal dan suara, dirancang untuk iklim tropis, warna eksterior dapat dipersonalisasi. Add-on tersedia: Pantry Rp19.000.000, Toilet Rp38.000.000, atau Bathroom Rp53.000.000 (toilet dan bathroom saling menggantikan).',
    specs: [['Ukuran', '2,5 × 3,7 × 2,5 m'], ['Luas', '9,2 m²'], ['Struktur', 'ACP, galvanized steel, insulasi'], ['Atap', 'Metal roofing + insulasi styrofoam'], ['Lantai', 'Vinyl flooring + cement board'], ['Included', 'Finishing, lampu, saklar, pintu, jendela, instalasi listrik'], ['Add-on', 'Pantry Rp19 jt · Toilet Rp38 jt · Bathroom Rp53 jt']],
    custom_config: CUSTOM_CONFIGS['PRF-BAR-09'],
    image_url: IMG.appleCabinExterior, featured: 0,
  },
  {
    sku: 'PRF-GDG-500', slug: 'gudang-prefab-bentang-24m', name: 'Gudang Prefab Bentang 24 m',
    category: 'prefabrikasi', subcategory: 'Bangunan Industri', price: 1650000000, unit: 'unit', min_order: 1,
    short_desc: 'Gudang baja prefabrikasi bentang lebar tanpa kolom tengah.',
    description: 'Bangunan gudang prefabrikasi dengan struktur portal baja bentang 24 meter, bebas kolom di area utama. Dilengkapi dinding panel sandwich dan atap metal. Dapat dikustomisasi sesuai kebutuhan operasional.',
    specs: [['Bentang', '24 m'], ['Tinggi', '8 m'], ['Luas standar', '1.000 m²'], ['Atap', 'Metal deck + insulasi'], ['Dinding', 'Panel sandwich 50 mm']],
    image_url: IMG.warehouse, featured: 1,
  },
  {
    sku: 'PRF-MSK-20', slug: 'modul-ksi-portable-20ft', name: 'Meeting Pod',
    category: 'prefabrikasi', subcategory: 'Ruang Akustik', price: 56000000, unit: 'unit', min_order: 1,
    short_desc: 'Booth meeting akustik plug & play untuk sekitar 4 orang.',
    description: 'Meeting Pod adalah booth meeting akustik plug & play untuk sekitar 4 orang. Ukuran default 1,6 × 2,3 × 2,2 m dengan luas 3,68 m². Dinding akustik double drywall dengan insulasi rockwool dan foam, plywood, laminate, serta panel peredam suara interior; redaman kebisingan 20–25 dB. Dilengkapi LED lighting, stop kontak 220 V dengan outlet USB, ventilasi senyap, meja kerja ergonomis, dan level adjuster. Tersedia 10 pilihan warna.',
    specs: [['Ukuran', '1,6 × 2,3 × 2,2 m'], ['Luas', '3,68 m²'], ['Kapasitas', '4 orang'], ['Ventilasi', '3 kipas senyap, 360 m³/jam'], ['Redaman', '20–25 dB'], ['Kelistrikan', 'LED + stop kontak 220 V + USB'], ['Warna', '10 pilihan']],
    custom_config: CUSTOM_CONFIGS['PRF-MSK-20'],
    image_url: IMG.meetingPod, featured: 1,
  },
  {
    sku: 'PRF-PNL-100', slug: 'panel-sandwich-dinding-100mm', name: 'Panel Sandwich Dinding 100 mm',
    category: 'prefabrikasi', subcategory: 'Material Prefab', price: 385000, unit: 'm²', min_order: 20,
    short_desc: 'Panel insulasi PU untuk dinding bangunan prefab.',
    description: 'Panel sandwich dengan inti polyurethane density 40 kg/m³ dan pelapis steel sheet. Ringan, kedap air, dan memiliki performa insulasi termal tinggi.',
    specs: [['Tebal', '100 mm'], ['Inti', 'Polyurethane'], ['Pelapis', 'Steel sheet 0,4 mm'], ['Lebar', '1.000 mm'], ['Fire rating', 'Class B']],
    image_url: IMG.warehouse, featured: 0,
  },
  {
    sku: 'PRF-TRS-30', slug: 'rangka-atap-baja-ringan', name: 'Rangka Atap Baja Ringan C75',
    category: 'prefabrikasi', subcategory: 'Struktur Prefab', price: 145000, unit: 'm²', min_order: 50,
    short_desc: 'Rangka atap baja ringan galvanis, anti rayap dan presisi.',
    description: 'Sistem rangka atap baja ringan profil C75 tebal 0,75 mm dengan lapisan galvanis. Dipabrikasi presisi sesuai desain, cepat dipasang, dan bebas perawatan.',
    specs: [['Profil', 'C75'], ['Tebal', '0,75 mm'], ['Material', 'G550 galvanis'], ['Jarak kuda-kuda', '1,2 m'], ['Garansi', '10 tahun']],
    image_url: IMG.architecture, featured: 0,
  },
  {
    sku: 'PRF-TOI-06', slug: 'toilet-portable-premium', name: 'Bathroom Pod',
    category: 'prefabrikasi', subcategory: 'Pod Sanitasi', price: 65000000, unit: 'unit', min_order: 1,
    short_desc: 'Pod sanitasi prefab dengan shower, toilet, wastafel, dan skat kaca.',
    description: 'Bathroom Pod adalah pod sanitary prefab berbahan rangka galvanis dengan shower dan toilet. Ukuran default 2,063 × 1,247 × 2,57 m (luas 2,57 m²). Material utama: rangka galvanis steel, atap spandek, dan insulasi styrofoam. Finishing panel cement board, cat eksterior, ACP indoor, ceramic flooring, skat bathroom aluminium + kaca, sanitary shower + toilet, serta exhaust fan.',
    specs: [['Ukuran', '2,063 × 1,247 × 2,57 m'], ['Luas', '2,57 m²'], ['Sanitary', 'Shower + toilet'], ['Skat', 'Aluminium + kaca'], ['Material', 'Rangka galvanis, atap spandek, styrofoam'], ['Finishing', 'Cement board, cat, ACP, ceramic']],
    custom_config: CUSTOM_CONFIGS['PRF-TOI-06'],
    image_url: IMG.bathroomPod, featured: 1,
  },
  {
    sku: 'PRF-TOI-01', slug: 'toilet-pod', name: 'Toilet Pod',
    category: 'prefabrikasi', subcategory: 'Pod Sanitasi', price: 45000000, unit: 'unit', min_order: 1,
    short_desc: 'Pod toilet prefab kompak tanpa shower, siap pasang di lokasi.',
    description: 'Toilet Pod adalah pod sanitary prefab berbahan rangka galvanis dengan toilet tanpa shower. Ukuran default 1,655 × 1,247 × 2,57 m (luas 2,06 m²). Material utama: rangka galvanis steel, atap spandek, dan insulasi styrofoam. Finishing panel cement board, cat eksterior, ACP indoor, ceramic flooring, sanitary toilet, dan exhaust fan.',
    specs: [['Ukuran', '1,655 × 1,247 × 2,57 m'], ['Luas', '2,06 m²'], ['Sanitary', 'Toilet'], ['Skat', 'Tidak ada'], ['Material', 'Rangka galvanis, atap spandek, styrofoam'], ['Finishing', 'Cement board, cat, ACP, ceramic']],
    custom_config: CUSTOM_CONFIGS['PRF-TOI-01'],
    image_url: IMG.toiletPod, featured: 0,
  },
  {
    sku: 'PRF-SLP-01', slug: 'sleeping-pod-modular', name: 'Sleeping Pod',
    category: 'prefabrikasi', subcategory: 'Pod Tidur', price: 38000000, unit: 'unit', min_order: 1,
    short_desc: 'Pod tidur kapsul 2,4 m² dengan kasur 3 segmen dan storage.',
    description: 'Sleeping Pod adalah pod tidur berbentuk kapsul dengan penutup atas yang terbuka ke atas (didukung gas strut), kasur tiga segmen, dan laci penyimpanan di bawah kasur. Ukuran default 2,0 × 1,2 × 1,0 m dengan luas 2,4 m². Material multiplex, HMR, busa, dan HPL dengan lining interior empuk. Dilengkapi exhaust fan dan stop kontak.',
    specs: [['Ukuran', '2,0 × 1,2 × 1,0 m'], ['Luas', '2,4 m²'], ['Fitur', 'Penutup gas strut + kasur 3 segmen'], ['Storage', 'Laci bawah kasur'], ['Material', 'Multiplex, HMR, busa, HPL'], ['Included', 'Exhaust fan + stop kontak']],
    custom_config: CUSTOM_CONFIGS['PRF-SLP-01'],
    image_url: IMG.sleepingPod, featured: 1,
  },

  // JASA
  {
    sku: 'JSA-DES-01', slug: 'jasa-desain-arsitektur', name: 'Jasa Desain Arsitektur & Engineering',
    category: 'jasa', subcategory: 'Desain', price: 185000, unit: 'm²', min_order: 50,
    short_desc: 'Desain arsitektur, struktur, dan MEP terintegrasi (BIM).',
    description: 'Layanan desain terintegrasi mencakup konsep arsitektur, gambar kerja, perhitungan struktur, dan MEP. Menggunakan proses BIM untuk meminimalkan konflik desain dan efisiensi biaya.',
    specs: [['Deliverable', 'Konsep, DED, gambar kerja'], ['Software', 'Revit / AutoCAD'], ['Revisi', '3 kali'], ['Durasi', '3–6 minggu']],
    image_url: IMG.architecture, featured: 1,
  },
  {
    sku: 'JSA-KON-01', slug: 'jasa-konstruksi-bangunan-komersial', name: 'Jasa Konstruksi Bangunan Komersial',
    category: 'jasa', subcategory: 'Konstruksi', price: 4800000, unit: 'm²', min_order: 100,
    short_desc: 'Bangun dari nol dengan jaminan mutu dan timeline.',
    description: 'Layanan konstruksi bangunan komersial mulai dari pekerjaan struktur, arsitektur, hingga finishing. Dilengkapi manajemen proyek, quality control, dan laporan progres mingguan.',
    specs: [['Lingkup', 'Struktur, arsitektur, finishing'], ['Mutual', 'Sertifikasi ISO 9001'], ['Garansi', '12 bulan'], ['Laporan', 'Mingguan + foto drone']],
    image_url: IMG.crane, featured: 1,
  },
  {
    sku: 'JSA-RNV-01', slug: 'jasa-renovasi-bangunan', name: 'Jasa Renovasi & Retrofit Bangunan',
    category: 'jasa', subcategory: 'Renovasi', price: 2950000, unit: 'm²', min_order: 30,
    short_desc: 'Renovasi rumah, kantor, dan fasilitas komersial.',
    description: 'Renovasi menyeluruh maupun parsial untuk hunian dan bangunan komersial. Kami melakukan assessment struktur terlebih dahulu untuk memastikan keamanan pekerjaan.',
    specs: [['Lingkup', 'Interior, eksterior, struktur'], ['Assessment', 'Gratis survey awal'], ['Durasi', '4–12 minggu'], ['Garansi', '12 bulan']],
    image_url: IMG.interior, featured: 0,
  },
  {
    sku: 'JSA-INT-01', slug: 'jasa-interior-fit-out', name: 'Jasa Interior Fit-Out Kantor',
    category: 'jasa', subcategory: 'Interior', price: 2450000, unit: 'm²', min_order: 50,
    short_desc: 'Fit-out kantor modern, on-time dan on-budget.',
    description: 'Layanan desain dan pelaksanaan interior kantor termasuk partisi, plafon, lantai, furniture, dan MEP. Kami mengelola vendor dan jadwal agar kantor siap digunakan tepat waktu.',
    specs: [['Lingkup', 'Partisi, plafon, lantai, furniture'], ['Durasi', '4–8 minggu'], ['Manajemen', 'Single point of contact'], ['Garansi', '6 bulan']],
    image_url: IMG.interior, featured: 0,
  },
  {
    sku: 'JSA-PMA-01', slug: 'jasa-manajemen-proyek', name: 'Jasa Manajemen Proyek & Pengawasan',
    category: 'jasa', subcategory: 'Konsultasi', price: 12500000, unit: 'bulan', min_order: 1,
    short_desc: 'Pengawasan independen untuk kontrol biaya dan mutu.',
    description: 'Layanan project management dan supervisi independen. Tim kami mengawal perencanaan, pengadaan, pelaksanaan, hingga serah terima dengan laporan biaya dan jadwal yang transparan.',
    specs: [['Tim', 'Project manager + 2 supervisor'], ['Laporan', 'Mingguan'], ['Kontrol', 'Cost, schedule, quality'], ['Durasi minimum', '1 bulan']],
    image_url: IMG.engineer, featured: 0,
  },
  {
    sku: 'JSA-SRV-01', slug: 'jasa-survey-lokasi-studi-kelayakan', name: 'Survey Lokasi & Studi Kelayakan',
    category: 'jasa', subcategory: 'Konsultasi', price: 4500000, unit: 'paket', min_order: 1,
    short_desc: 'Analisis lokasi, struktur, dan kelayakan investasi.',
    description: 'Paket survey lokasi mencakup pengukuran topografi sederhana, pengecekan daya dukung tanah (sondir), dan analisis kelayakan awal. Hasil berupa laporan rekomendasi teknis.',
    specs: [['Cakupan', 'Topografi, sondir, akses'], ['Deliverable', 'Laporan PDF + rekomendasi'], ['Durasi', '5–7 hari kerja'], ['Area', 'Jabodetabek & sekitarnya']],
    image_url: IMG.engineer, featured: 0,
  },
]

const projects = [
  {
    slug: 'focus-pod-project', title: 'Focus Pod Project', client: 'Private Client',
    location: 'Badung, Bali', year: 2026, category: 'Prefabrikasi',
    description: 'Instalasi Focus Pod untuk ruang kerja fokus di area perkantoran. Pod dilengkapi dinding akustik, pencahayaan LED, stop kontak, dan kaca tempered untuk kenyamanan bekerja.',
    scope: ['Desain & fabrikasi Focus Pod', 'Instalasi listrik & pencahayaan', 'Panel akustik', 'Finishing & testing'],
    image_url: '/images/portfolio/focus-pod-project.jpg', featured: 1,
  },
  {
    slug: 'front-office-project', title: 'Front Office Project', client: 'SMK PGRI 3 Denpasar',
    location: 'Denpasar, Bali', year: 2026, category: 'Interior Fit-Out',
    description: 'Penataan front office dengan meja resepsionis marmer, dinding panel kayu, backlit signage, dan pencahayaan hangat untuk menciptakan kesan profesional dan nyaman.',
    scope: ['Desain interior front office', 'Meja resepsionis marmer', 'Dinding panel kayu & backlit', 'Pencahayaan & elektrikal'],
    image_url: '/images/portfolio/front-office-project.jpg', featured: 1,
  },
  {
    slug: 'meeting-pod-project', title: 'Meeting Pod Project', client: 'Private Client',
    location: 'Jakarta', year: 2026, category: 'Prefabrikasi',
    description: 'Pemasangan Meeting Pod berwarna cerah untuk ruang meeting akustik di kantor. Pod dilengkapi meja, kursi, pencahayaan LED, ventilasi senyap, dan stop kontak.',
    scope: ['Fabrikasi Meeting Pod', 'Instalasi listrik & lighting', 'Ventilasi senyap', 'Finishing & serah terima'],
    image_url: '/images/portfolio/meeting-pod-project.jpg', featured: 0,
  },
  {
    slug: 'pojok-literasi-project', title: 'Pojok Literasi Project', client: 'Instansi Pendidikan',
    location: 'Bali', year: 2026, category: 'Interior Fit-Out',
    description: 'Pembuatan pojok literasi dengan rak buku geometris, meja baca, dinding panel kayu, dan neon signage untuk ruang baca yang hangat dan menarik.',
    scope: ['Rak buku custom geometris', 'Dinding panel kayu', 'Meja & bangku baca', 'Neon signage & pencahayaan'],
    image_url: '/images/portfolio/pojok-literasi-project.jpeg', featured: 1,
  },
  {
    slug: 'prefabrikasi-project', title: 'Prefabrikasi_Project', client: 'Private Client',
    location: 'Bali', year: 2026, category: 'Prefabrikasi',
    description: 'Pembangunan unit hunian prefabrikasi dengan konstruksi ringan, eksterior metal, dan bukaan kaca lebar yang menyatu dengan area taman.',
    scope: ['Struktur prefabrikasi', 'Eksterior metal & kaca', 'Interior finishing', 'Instalasi listrik'],
    image_url: '/images/portfolio/prefabrikasi-project.jpg', featured: 1,
  },
  {
    slug: 'prefabrikasi-jakarta-project', title: 'Prefabrikasi_Jakarta Project', client: 'Private Client',
    location: 'Jakarta', year: 2026, category: 'Prefabrikasi',
    description: 'Instalasi dua unit kabin prefabrikasi dengan fasad gelap, jendela kaca besar, dan kanopi baja di area taman. Kabin digunakan sebagai ruang serbaguna dengan akses langsung ke area terbuka.',
    scope: ['Dua unit kabin prefabrikasi', 'Fasad gelap & jendela kaca', 'Kanopi baja', 'Lansekap & area terbuka'],
    image_url: '/images/portfolio/prefabrikasi-jakarta-project.jpg', featured: 1,
  },
  {
    slug: 'teras-literasi-project', title: 'Teras Literasi Project', client: 'Instansi Pendidikan',
    location: 'Bali', year: 2026, category: 'Interior Fit-Out',
    description: 'Renovasi teras menjadi ruang literasi dengan dinding panel kayu, backdrop roster beton, lampu gantung anyaman, dan neon signage Teras Literasi.',
    scope: ['Renovasi teras literasi', 'Dinding panel kayu & roster', 'Lampu gantung anyaman', 'Neon signage & pencahayaan'],
    image_url: '/images/portfolio/teras-literasi-project.jpg', featured: 1,
  },
]

const leads = [
  { name: 'Budi Santoso', email: 'budi.santoso@mail.com', phone: '081234567890', company: 'PT Bangun Jaya', message: 'Ingin konsultasi pembangunan gudang di Cikarang, luas ±2.000 m².', source: 'Kontak', status: 'New Lead', product_interest: 'Gudang Prefab Bentang 24 m', budget: 3200000000 },
  { name: 'Rina Wijaya', email: 'rina.w@mail.com', phone: '081298765432', company: '', message: 'Mohon penawaran rumah prefab tipe 36 untuk 2 unit di Bogor.', source: 'Estimator RAB', status: 'Quotation Sent', product_interest: 'Rumah Prefab Tipe 36', budget: 770000000 },
  { name: 'Andi Pratama', email: 'andi@pratamagroup.co.id', phone: '082112345678', company: 'Pratama Group', message: 'Renovasi kantor 3 lantai di Jakarta Pusat, butuh survei awal.', source: 'Konsultasi', status: 'Contacted', product_interest: 'Jasa Interior Fit-Out', budget: 900000000 },
  { name: 'Siti Rahma', email: 'siti.rahma@mail.com', phone: '085712345678', company: '', message: 'Tanya harga besi beton 10mm untuk 100 batang.', source: 'Katalog', status: 'Contacted', product_interest: 'Besi Beton Ulir 10 mm', budget: 9200000 },
  { name: 'Hendra Gunawan', email: 'hendra@gunawanproperty.com', phone: '081311223344', company: 'Gunawan Property', message: 'Butuh kontraktor untuk ruko 4 lantai di Surabaya.', source: 'Kontak', status: 'Deal', product_interest: 'Jasa Konstruksi Bangunan Komersial', budget: 4800000000 },
  { name: 'Maya Lestari', email: 'maya.lestari@mail.com', phone: '081399887766', company: 'CV Karya Mandiri', message: 'Pengadaan panel sandwich 400 m² untuk proyek cold storage.', source: 'Katalog', status: 'Quotation Sent', product_interest: 'Panel Sandwich Dinding 100 mm', budget: 154000000 },
  { name: 'Dimas Saputra', email: 'dimas@mail.com', phone: '087833445566', company: '', message: 'Konsultasi desain villa di Bali, mohon dihubungi.', source: 'Konsultasi', status: 'New Lead', product_interest: 'Jasa Desain Arsitektur', budget: 250000000 },
  { name: 'Fitri Handayani', email: 'fitri@handayanidesign.co.id', phone: '081211223355', company: 'Handayani Design', message: 'Butuh modul kantor portable 3 unit untuk site project.', source: 'Estimator RAB', status: 'Deal', product_interest: 'Modul Kantor Portable 20 ft', budget: 444000000 },
  { name: 'Rizky Akbar', email: 'rizky@mail.com', phone: '085611223344', company: '', message: 'Menanyakan ketersediaan semen 200 sak.', source: 'Katalog', status: 'Cancelled', product_interest: 'Semen Portland Composite 50 kg', budget: 13600000 },
  { name: 'Dewi Anggraini', email: 'dewi@anggraingroup.com', phone: '081377889900', company: 'Anggraini Group', message: 'Survey lokasi untuk pembangunan hotel boutique di Yogyakarta.', source: 'Kontak', status: 'Contacted', product_interest: 'Survey Lokasi & Studi Kelayakan', budget: 120000000 },
]

function buildInsert(table, columns, rows) {
  const values = []
  const groups = []
  let index = 1
  for (const row of rows) {
    groups.push('(' + columns.map(() => `$${index++}`).join(', ') + ')')
    values.push(...row)
  }
  return { text: `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${groups.join(', ')}`, values }
}

export async function seedIfEmpty() {
  const userCount = (await db.prepare('SELECT COUNT(*)::int AS n FROM users').get()).n
  if (userCount === 0) {
    await db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      'Administrator SBA', 'admin@sumberberkatabadi.co.id', hashPassword('SBA#2026'), 'admin'
    )
  }
  if (!(await db.prepare('SELECT 1 FROM users WHERE email = ?').get('demo@sumberberkatabadi.co.id'))) {
    await db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      'Demo SBA', 'demo@sumberberkatabadi.co.id', hashPassword('Demo#2026'), 'admin'
    )
  }
  if (!(await db.prepare('SELECT 1 FROM users WHERE email = ?').get('user@sumberberkatabadi.co.id'))) {
    await db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      'Demo User', 'user@sumberberkatabadi.co.id', hashPassword('User#2026'), 'customer'
    )
  }

  const productCount = (await db.prepare('SELECT COUNT(*)::int AS n FROM products').get()).n
  if (productCount === 0) {
    const rows = products.map((p) => [
      p.sku, p.slug, p.name, p.category, p.subcategory, p.short_desc, p.description,
      p.price, p.category === 'jasa' ? 0 : p.price, p.category === 'jasa' ? p.price : 0,
      p.unit, p.min_order, JSON.stringify(p.specs), JSON.stringify(BOM[p.sku] || []),
      JSON.stringify(p.custom_config || {}), p.image_url, p.featured,
    ])
    const q = buildInsert('products', ['sku', 'slug', 'name', 'category', 'subcategory', 'short_desc', 'description', 'price', 'product_price', 'service_price', 'unit', 'min_order', 'specs', 'bom', 'custom_config', 'image_url', 'featured'], rows)
    await pool.query(q.text, q.values)
  } else {
    // Sinkronkan konfigurasi kustomisasi seluruh produk prefabrikasi katalog.
    for (const [sku, cfg] of Object.entries(CUSTOM_CONFIGS)) {
      await db.prepare('UPDATE products SET custom_config = ? WHERE sku = ?').run(JSON.stringify(cfg), sku)
    }
    // Tambahkan produk katalog baru yang belum ada di database berjalan.
    for (const p of products) {
      const exists = await db.prepare('SELECT 1 FROM products WHERE sku = ?').get(p.sku)
      if (exists) continue
      await db.prepare(`INSERT INTO products
        (sku, slug, name, category, subcategory, short_desc, description, price, product_price, service_price, unit, min_order, specs, bom, custom_config, image_url, featured)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        p.sku, p.slug, p.name, p.category, p.subcategory, p.short_desc, p.description, p.price,
        p.category === 'jasa' ? 0 : p.price, p.category === 'jasa' ? p.price : 0,
        p.unit, p.min_order, JSON.stringify(p.specs), JSON.stringify(BOM[p.sku] || []),
        JSON.stringify(p.custom_config || {}), p.image_url, p.featured ? 1 : 0
      )
    }
  }

  const projectCount = (await db.prepare('SELECT COUNT(*)::int AS n FROM projects').get()).n
  if (projectCount === 0) {
    const rows = projects.map((p) => [
      p.slug, p.title, p.client, p.location, p.year, p.category, p.description,
      JSON.stringify(p.scope), p.image_url, p.featured,
    ])
    const q = buildInsert('projects', ['slug', 'title', 'client', 'location', 'year', 'category', 'description', 'scope', 'image_url', 'featured'], rows)
    await pool.query(q.text, q.values)
  }

  const leadCount = (await db.prepare('SELECT COUNT(*)::int AS n FROM leads').get()).n
  if (leadCount === 0) {
    const day = 86400000
    const adminNames = ['Administrator SBA', 'Administrator SBA', 'Sales SBA']
    const leadRows = leads.map((l, i) => [
      'LD-' + String(1001 + i), l.name, l.email, l.phone, l.company, l.message, l.source, l.status,
      l.product_interest, l.budget, i % 2 === 0 ? adminNames[0] : adminNames[2],
      new Date(Date.now() - (leads.length - i) * 2 * day),
    ])
    const leadInsert = buildInsert('leads', ['code', 'name', 'email', 'phone', 'company', 'message', 'source', 'status', 'product_interest', 'budget', 'assigned_to', 'created_at'], leadRows)
    const inserted = await pool.query(leadInsert.text + ' RETURNING id, code', leadInsert.values)
    const idByCode = new Map(inserted.rows.map((row) => [row.code, row.id]))

    const followRows = []
    leads.forEach((l, i) => {
      const code = 'LD-' + String(1001 + i)
      const leadId = idByCode.get(code)
      const base = Date.now() - (leads.length - i) * 2 * day
      followRows.push([leadId, 'Lead Masuk', `Lead masuk melalui ${l.source}. Kebutuhan: ${l.message}`, 'Sistem', new Date(base)])
      if (l.status !== 'New Lead') {
        followRows.push([leadId, 'Telepon', 'Menghubungi pelanggan untuk konfirmasi kebutuhan dan jadwal survei.', adminNames[i % 3], new Date(base + day)])
      }
      if (l.status === 'Quotation Sent' || l.status === 'Deal') {
        followRows.push([leadId, 'Quotation', 'Penawaran harga telah dikirim melalui email. Menunggu konfirmasi klien.', adminNames[i % 3], new Date(base + day)])
      }
      if (l.status === 'Deal') {
        followRows.push([leadId, 'Deal', 'Klien menyetujui penawaran. Lanjut ke proses kontrak dan jadwal pelaksanaan.', adminNames[i % 3], new Date(Date.now() - day)])
      }
    })
    const followInsert = buildInsert('followups', ['lead_id', 'type', 'note', 'created_by', 'created_at'], followRows)
    await pool.query(followInsert.text, followInsert.values)
  }

  const quoteCount = (await db.prepare('SELECT COUNT(*)::int AS n FROM quotations').get()).n
  if (quoteCount === 0) {
    const rina = await db.prepare("SELECT id FROM leads WHERE code = 'LD-1002'").get()
    const p1 = await db.prepare("SELECT * FROM products WHERE sku = 'PRF-RSH-36'").get()
    const p2 = await db.prepare("SELECT * FROM products WHERE sku = 'JSA-DES-01'").get()
    const items = [
      { p: p1, qty: 2 },
      { p: p2, qty: 72 },
    ]
    const subtotal = items.reduce((s, it) => s + it.p.price * it.qty, 0)
    const productSubtotal = items.reduce((s, it) => s + (it.p.category === 'jasa' ? 0 : it.p.price) * it.qty, 0)
    const serviceSubtotal = items.reduce((s, it) => s + (it.p.category === 'jasa' ? it.p.price : 0) * it.qty, 0)
    const taxRate = 11
    const taxAmount = Math.round(subtotal * taxRate / 100)
    const total = subtotal + taxAmount
    const validUntil = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
    const result = await db.prepare(`INSERT INTO quotations
      (number, token, lead_id, customer_name, customer_email, customer_phone, customer_company,
       project_name, project_location, notes, subtotal, product_subtotal, service_subtotal,
       default_product_subtotal, default_service_subtotal,
       discount, discount_percent, tax_rate, tax_amount, total, status, valid_until, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, 'Sent', ?, ?)`).run(
      'QUO-2026-0001', 'demo-quotation-token-rina', rina?.id ?? null, 'Rina Wijaya', 'rina.w@mail.com',
      '081298765432', '', 'Pembangunan 2 Unit Apple Cabin', 'Bogor, Jawa Barat',
      'Harga sudah termasuk instalasi dasar. Belum termasuk pekerjaan pondasi dan sertifikasi.',
      subtotal, productSubtotal, serviceSubtotal, productSubtotal, serviceSubtotal,
      taxRate, taxAmount, total, validUntil, new Date(Date.now() - 3 * 86400000)
    )
    const qid = Number(result.lastInsertRowid)
    const rowItems = items.map((it) => {
      const productPrice = it.p.category === 'jasa' ? 0 : it.p.price
      const servicePrice = it.p.category === 'jasa' ? it.p.price : 0
      return [qid, it.p.id, it.p.name, it.p.sku, it.p.category, it.p.unit, it.p.price, productPrice, servicePrice,
        it.qty, productPrice * it.qty, servicePrice * it.qty, it.p.price * it.qty]
    })
    const q = buildInsert('quotation_items', ['quotation_id', 'product_id', 'name', 'sku', 'category', 'unit', 'price', 'product_price', 'service_price', 'qty', 'product_total', 'service_total', 'line_total'], rowItems)
    await pool.query(q.text, q.values)
  }
}

export { IMG, BOM, projects }
