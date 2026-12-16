function num(value, fallback) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function findChoice(option, id) {
  if (!option || !Array.isArray(option.choices)) return null
  return option.choices.find((c) => c.id === id) || null
}

export function computeCustomization(config, input = {}) {
  if (!config || !config.enabled || !config.pricing) return null
  const d = config.dimensions || {}
  const defaults = config.defaults || {}
  const length = num(input.length, num(defaults.length, 0))
  const width = num(input.width, num(defaults.width, 0))
  const height = num(d.fixedHeight, num(defaults.height, 0))
  const minL = num(d.length?.min, 0.5)
  const maxL = num(d.length?.max, 50)
  const minW = num(d.width?.min, 0.5)
  const maxW = num(d.width?.max, 50)
  const errors = []
  if (!(length >= minL && length <= maxL)) errors.push(`Panjang harus antara ${minL} dan ${maxL} m.`)
  if (!(width >= minW && width <= maxW)) errors.push(`Lebar harus antara ${minW} dan ${maxW} m.`)
  const pricing = config.pricing
  const areaPrecision = num(pricing.areaPrecision, 3)
  const areaFactor = 10 ** areaPrecision
  const rawArea = length * width
  const area = pricing.areaMode === 'floor'
    ? Math.floor(rawArea * areaFactor + 1e-9) / areaFactor
    : Math.round(rawArea * areaFactor) / areaFactor
  if (errors.length) return { errors, length, width, height, area, total: 0, basePrice: 0, addCharges: [], addOnTotal: 0, selected: {}, summary: '' }

  const basePrice = num(pricing.basePrice, 0) + num(pricing.areaRate, 0) * (area - num(pricing.defaultArea, 0))
  const selected = {}
  const addCharges = []
  for (const [key, option] of Object.entries(config.options || {})) {
    if (option.type === 'text') {
      const maxLength = num(option.maxLength, 120)
      const rawValue = input[key] ?? defaults[key] ?? option.defaultText ?? ''
      const label = String(rawValue).trim().slice(0, maxLength) || option.defaultText || 'Standar'
      selected[key] = { id: 'text', label, pricePerM2: 0, flatPrice: 0, addCharge: 0 }
      continue
    }
    const fallbackId = defaults[key] || option.choices?.[0]?.id
    const id = input[key] ?? fallbackId
    const choice = findChoice(option, id) || option.choices?.[0]
    if (!choice) continue
    const flatPrice = num(choice.flatPrice, 0)
    const pricePerM2 = num(choice.pricePerM2, 0)
    const addCharge = flatPrice > 0 ? Math.round(flatPrice) : Math.round(pricePerM2 * area)
    selected[key] = { id: choice.id, label: choice.label, pricePerM2, flatPrice, addCharge }
    if (addCharge > 0) addCharges.push({ key, label: choice.label, pricePerM2, flatPrice, addCharge })
  }
  const addOnTotal = addCharges.reduce((s, a) => s + a.addCharge, 0)
  const total = Math.round(basePrice + addOnTotal)
  const roundM = (v) => Math.round(v * 100) / 100
  const summaryParts = [`${roundM(length)} × ${roundM(width)} m (${area.toLocaleString('id-ID')} m²)`]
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
    pricePerM2Base: num(pricing.areaRate, 0),
    errors: [],
  }
}
