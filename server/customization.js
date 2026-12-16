// Konfigurasi & perhitungan harga produk prefabrikasi yang dapat dikustomisasi.
// Seluruh angka, rumus, opsi, dan catatan mengikuti Catalog Product & Services CV. Sumber Berkat Abadi.

function dimensionConfig({
  title, subtitle, length, width, height,
  basePrice, defaultArea, areaRate, baseFormula,
  areaPrecision = 3, areaMode = 'round',
  minLength = 1, maxLength = 20, minWidth = 1, maxWidth = 20,
  options = {}, notes = [],
}) {
  return {
    enabled: true,
    type: 'dimensions',
    title,
    subtitle: subtitle || 'Atur ukuran dan opsi produk. Harga dihitung otomatis mengikuti rumus katalog.',
    defaults: {
      length,
      width,
      height,
      ...Object.fromEntries(Object.entries(options).map(([key, opt]) => [key, opt.defaultId || opt.choices?.[0]?.id])),
    },
    dimensions: {
      length: { label: 'Panjang (P)', unit: 'm', min: minLength, max: maxLength, step: 0.001 },
      width: { label: 'Lebar (L)', unit: 'm', min: minWidth, max: maxWidth, step: 0.001 },
      fixedHeight: height,
      heightLabel: 'Tinggi (T)',
    },
    pricing: {
      basePrice,
      defaultArea,
      areaRate,
      areaPrecision,
      areaMode,
      baseFormula,
      areaFormula: 'Luas = Panjang × Lebar',
    },
    options,
    notes,
  }
}

export const APPLE_CABIN_CUSTOM = dimensionConfig({
  title: 'Kustomisasi Apple Cabin',
  length: 2.5,
  width: 4.8,
  height: 2.5,
  basePrice: 165000000,
  defaultArea: 12,
  areaRate: 6140000,
  baseFormula: 'Harga dasar = 165.000.000 + 6.140.000 × (Luas − 12)',
  options: {
    insulation: {
      label: 'Insulasi',
      choices: [
        { id: 'styrofoam', label: 'Styrofoam', note: 'Default, sudah termasuk harga dasar', pricePerM2: 0 },
        { id: 'rockwool', label: 'Rockwool', note: 'Insulasi termal & suara lebih baik', pricePerM2: 65000 },
      ],
    },
    finishing: {
      label: 'Finishing',
      choices: [
        { id: 'cement', label: 'Cement board + wall paint', note: 'Default, sudah termasuk harga dasar', pricePerM2: 0 },
        { id: 'vinyl', label: 'Vinyl', note: 'Finishing lantai vinyl', pricePerM2: 100000 },
      ],
    },
  },
  notes: [
    'Rumus katalog: harga dasar = 165.000.000 + 6.140.000 × (Luas − 12); add charge = Luas × (65.000 × Rockwool + 100.000 × Vinyl).',
    'Warna eksterior dapat dipersonalisasi; harga belum termasuk ongkos kirim, pondasi, dan sambungan utilitas di lokasi.',
    'Estimasi ini bukan penawaran resmi; konfirmasi ke vendor sebelum kontrak.',
  ],
})

export const GABLE_CUBE_CUSTOM = dimensionConfig({
  title: 'Kustomisasi Gable Cube Cabin',
  length: 2.5,
  width: 4.8,
  height: 3.1,
  basePrice: 144000000,
  defaultArea: 12,
  areaRate: 6140000,
  baseFormula: 'Harga dasar = 144.000.000 + 6.140.000 × (Luas − 12)',
  options: {
    insulation: {
      label: 'Insulasi',
      choices: [
        { id: 'styrofoam', label: 'Styrofoam', note: 'Default, sudah termasuk harga dasar', pricePerM2: 0 },
        { id: 'rockwool', label: 'Rockwool', note: 'Insulasi termal & suara lebih baik', pricePerM2: 65000 },
      ],
    },
    finishing: {
      label: 'Finishing',
      choices: [
        { id: 'cement', label: 'Cement board + wall paint', note: 'Default, sudah termasuk harga dasar', pricePerM2: 0 },
        { id: 'vinyl', label: 'Vinyl', note: 'Finishing lantai vinyl', pricePerM2: 100000 },
      ],
    },
  },
  notes: [
    'Rumus katalog: harga dasar = 144.000.000 + 6.140.000 × (Luas − 12); add charge = Luas × (65.000 × Rockwool + 100.000 × Vinyl).',
    'Perubahan tinggi atap pelana di luar 3,1 m dianggap desain khusus dan perlu konfirmasi vendor.',
    'Warna eksterior dapat dipersonalisasi; harga belum termasuk ongkos kirim, pondasi, dan sambungan utilitas.',
  ],
})

export const BARE_CABIN_CUSTOM = dimensionConfig({
  title: 'Kustomisasi Bare Cabin',
  length: 2.5,
  width: 3.7,
  height: 2.5,
  basePrice: 89000000,
  defaultArea: 9.2,
  areaRate: 6140000,
  areaPrecision: 1,
  areaMode: 'floor',
  baseFormula: 'Harga dasar = 89.000.000 + 6.140.000 × (Luas − 9,2)',
  options: {
    pantry: {
      label: 'Add-on Pantry',
      choices: [
        { id: 'none', label: 'Tanpa pantry', note: 'Tidak menambah add-on', flatPrice: 0 },
        { id: 'pantry', label: 'Pantry', note: 'Kompor 2 tungku, top synthetic marble/granite, sink, splashback glasstone', flatPrice: 19000000 },
      ],
    },
    sanitary: {
      label: 'Add-on Sanitasi (pilih salah satu)',
      choices: [
        { id: 'none', label: 'Tanpa toilet / bathroom', note: 'Kabin dasar tanpa kamar mandi', flatPrice: 0 },
        { id: 'toilet', label: 'Toilet', note: 'Toilet + jetspray, sink, kabinet + cermin, exhaust fan', flatPrice: 38000000 },
        { id: 'bathroom', label: 'Bathroom', note: 'Shower cubicle, toilet + jetspray, sink, kabinet + cermin, water heater 15 L, exhaust fan', flatPrice: 53000000 },
      ],
    },
  },
  notes: [
    'Rumus katalog: harga dasar = 89.000.000 + 6.140.000 × (Luas − 9,2); total = harga dasar + add-on (Pantry 19.000.000 / Toilet 38.000.000 / Bathroom 53.000.000).',
    'Toilet dan Bathroom saling menggantikan (Bathroom sudah termasuk toilet) sehingga hanya dapat dipilih salah satu.',
    'Add-on Pantry, Toilet, dan Bathroom memerlukan instalasi plumbing. Harga belum termasuk ongkos kirim dan pondasi.',
  ],
})

export const MEETING_POD_CUSTOM = dimensionConfig({
  title: 'Kustomisasi Meeting Pod',
  length: 1.6,
  width: 2.3,
  height: 2.2,
  basePrice: 56000000,
  defaultArea: 3.68,
  areaRate: 8470000,
  baseFormula: 'Harga = 56.000.000 + 8.470.000 × (Luas − 3,68)',
  options: {
    color: {
      label: 'Pilihan warna (10 warna)',
      choices: [
        { id: 'putih', label: 'Putih', pricePerM2: 0 },
        { id: 'pink-muda', label: 'Pink muda', pricePerM2: 0 },
        { id: 'biru-navy', label: 'Biru navy', pricePerM2: 0 },
        { id: 'peach', label: 'Peach / krem salmon', pricePerM2: 0 },
        { id: 'oranye', label: 'Oranye', pricePerM2: 0 },
        { id: 'kuning-pastel', label: 'Kuning pastel', pricePerM2: 0 },
        { id: 'hijau-muda', label: 'Hijau muda', pricePerM2: 0 },
        { id: 'cokelat', label: 'Cokelat', pricePerM2: 0 },
        { id: 'biru-tosca', label: 'Biru tosca muda (teal pastel)', pricePerM2: 0 },
        { id: 'abu-abu-muda', label: 'Abu-abu muda', pricePerM2: 0 },
      ],
    },
  },
  notes: [
    'Rumus katalog: Harga = 56.000.000 + 8.470.000 × (Luas − 3,68).',
    'Ukuran jauh di bawah atau di atas rentang katalog (1,3–3,7 m) sebaiknya dikonfirmasi ke vendor.',
    'Kapasitas 4 orang; ventilasi 3 kipas senyap total output 360 m³/jam; tersedia 10 pilihan warna.',
  ],
})

export const BATHROOM_POD_CUSTOM = dimensionConfig({
  title: 'Kustomisasi Bathroom Pod',
  length: 2.063,
  width: 1.247,
  height: 2.57,
  basePrice: 65000000,
  defaultArea: 2.573,
  areaRate: 8470000,
  baseFormula: 'Harga = 65.000.000 + 8.470.000 × (Luas − 2,573)',
  notes: [
    'Rumus katalog: Harga = 65.000.000 + 8.470.000 × (Luas − 2,573).',
    'Termasuk shower + toilet dan skat bathroom (aluminium + kaca).',
    'Dimensi diambil dari gambar rangka; dimensi akhir setelah cladding dan finishing bisa sedikit berbeda. Harga belum termasuk ongkos kirim dan sambungan utilitas.',
  ],
})

export const TOILET_POD_CUSTOM = dimensionConfig({
  title: 'Kustomisasi Toilet Pod',
  length: 1.655,
  width: 1.247,
  height: 2.57,
  basePrice: 45000000,
  defaultArea: 2.064,
  areaRate: 8470000,
  baseFormula: 'Harga = 45.000.000 + 8.470.000 × (Luas − 2,064)',
  notes: [
    'Rumus katalog: Harga = 45.000.000 + 8.470.000 × (Luas − 2,064).',
    'Toilet Pod hanya mencakup toilet tanpa shower; skat bathroom tidak tersedia (konfirmasi ke vendor).',
    'Dimensi diambil dari gambar rangka; dimensi akhir setelah cladding dan finishing bisa sedikit berbeda. Harga belum termasuk ongkos kirim dan sambungan utilitas.',
  ],
})

export const SLEEPING_POD_CUSTOM = dimensionConfig({
  title: 'Kustomisasi Sleeping Pod',
  length: 2.0,
  width: 1.2,
  height: 1.0,
  basePrice: 38000000,
  defaultArea: 2.4,
  areaRate: 8470000,
  baseFormula: 'Harga = 38.000.000 + 8.470.000 × (Luas − 2,4)',
  notes: [
    'Rumus katalog: Harga = 38.000.000 + 8.470.000 × (Luas − 2,4).',
    'Tinggi 1,0 m dianggap tetap; hanya panjang dan lebar yang dapat diubah.',
    'Termasuk penutup atas gas strut, kasur 3 segmen, laci penyimpanan, lining interior empuk, exhaust fan, dan stop kontak.',
  ],
})

export const CUSTOM_CONFIGS = {
  'PRF-RSH-36': APPLE_CABIN_CUSTOM,
  'PRF-GBL-36': GABLE_CUBE_CUSTOM,
  'PRF-BAR-09': BARE_CABIN_CUSTOM,
  'PRF-MSK-20': MEETING_POD_CUSTOM,
  'PRF-TOI-06': BATHROOM_POD_CUSTOM,
  'PRF-TOI-01': TOILET_POD_CUSTOM,
  'PRF-SLP-01': SLEEPING_POD_CUSTOM,
}

function toNumber(value, fallback) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function findChoice(option, id) {
  if (!option || !Array.isArray(option.choices)) return null
  return option.choices.find((c) => c.id === id) || null
}

export function calcCustomization(config, input = {}) {
  if (!config || !config.enabled || !config.pricing) return null
  const d = config.dimensions || {}
  const defaults = config.defaults || {}
  const length = toNumber(input.length, toNumber(defaults.length, 0))
  const width = toNumber(input.width, toNumber(defaults.width, 0))
  const height = toNumber(d.fixedHeight, toNumber(defaults.height, 0))
  const minDim = toNumber(d.length?.min, 0.5)
  const maxDim = toNumber(d.length?.max, 50)
  const minW = toNumber(d.width?.min, 0.5)
  const maxW = toNumber(d.width?.max, 50)

  const errors = []
  if (!(length >= minDim && length <= maxDim)) errors.push(`Panjang harus antara ${minDim} dan ${maxDim} m.`)
  if (!(width >= minW && width <= maxW)) errors.push(`Lebar harus antara ${minW} dan ${maxW} m.`)
  if (errors.length) {
    const error = new Error(errors.join(' '))
    error.status = 422
    throw error
  }

  const pricing = config.pricing
  const areaPrecision = toNumber(pricing.areaPrecision, 3)
  const areaFactor = 10 ** areaPrecision
  const rawArea = length * width
  const area = pricing.areaMode === 'floor'
    ? Math.floor(rawArea * areaFactor + 1e-9) / areaFactor
    : Math.round(rawArea * areaFactor) / areaFactor
  const basePrice = toNumber(pricing.basePrice, 0) + toNumber(pricing.areaRate, 0) * (area - toNumber(pricing.defaultArea, 0))

  const selected = {}
  const addCharges = []
  for (const [key, option] of Object.entries(config.options || {})) {
    const fallbackId = defaults[key] || option.choices?.[0]?.id
    const id = input[key] ?? fallbackId
    const choice = findChoice(option, id)
    if (!choice) {
      const error = new Error(`Pilihan ${option.label || key} tidak valid.`)
      error.status = 422
      throw error
    }
    const flatPrice = toNumber(choice.flatPrice, 0)
    const pricePerM2 = toNumber(choice.pricePerM2, 0)
    const addCharge = flatPrice > 0 ? Math.round(flatPrice) : Math.round(pricePerM2 * area)
    selected[key] = {
      id: choice.id,
      label: choice.label,
      pricePerM2,
      flatPrice,
      addCharge,
    }
    if (addCharge > 0) addCharges.push({ key, label: choice.label, pricePerM2, flatPrice, addCharge })
  }

  const addOnTotal = addCharges.reduce((s, a) => s + a.addCharge, 0)
  const total = Math.round(basePrice + addOnTotal)
  const roundM = (v) => Math.round(v * 100) / 100
  const summaryParts = [
    `${roundM(length)} × ${roundM(width)} m (${area.toLocaleString('id-ID')} m²)`,
  ]
  for (const [key, option] of Object.entries(config.options || {})) {
    if (selected[key]) summaryParts.push(`${option.label || key}: ${selected[key].label}`)
  }
  return {
    type: 'dimensions',
    length: roundM(length),
    width: roundM(width),
    height: roundM(height),
    area,
    basePrice: Math.round(basePrice),
    addCharges,
    addOnTotal,
    total,
    selected,
    summary: summaryParts.join(' · '),
  }
}
