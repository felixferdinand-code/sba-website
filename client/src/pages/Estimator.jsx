import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import ProductCustomizer from '../components/ProductCustomizer'
import { ErrorState, Spinner } from '../components/States'
import {
  Alert, ArrowRight, Box, CheckCircle, FileText, Minus, Plus, Search, Shield, Sparkle, Trash,
} from '../components/Icons'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { idr, CATEGORY_LABEL } from '../lib/format'
import { computeCustomization } from '../lib/customization'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const CITIES = [
  'Jakarta Selatan', 'Jakarta Pusat', 'Jakarta Barat', 'Jakarta Timur', 'Jakarta Utara',
  'Bogor', 'Depok', 'Tangerang', 'Tangerang Selatan', 'Bekasi', 'Cikarang',
  'Bandung', 'Semarang', 'Yogyakarta', 'Solo', 'Surabaya', 'Sidoarjo', 'Malang',
  'Denpasar', 'Ubud', 'Mataram', 'Medan', 'Palembang', 'Batam', 'Pekanbaru',
  'Makassar', 'Balikpapan', 'Samarinda', 'Banjarmasin', 'Manado', 'Jayapura', 'Lainnya',
]

const PROJECT_TYPES = [
  'Rumah Tinggal', 'Gudang / Bangunan Industri', 'Kantor / Bangunan Komersial',
  'Renovasi Bangunan', 'Interior Fit-Out', 'Bangunan Prefabrikasi',
]

const EMPTY_FORM = {
  customerName: '',
  customerCompany: '',
  customerEmail: '',
  customerPhone: '',
  projectName: '',
  projectLocation: '',
  notes: '',
}

function fileToCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      reject(new Error('Format gambar harus JPG, PNG, atau WebP.'))
      return
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('Ukuran file gambar maksimal 12 MB.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'))
      img.onload = () => {
        const maxDim = 1600
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height)
          width = Math.max(1, Math.round(width * scale))
          height = Math.max(1, Math.round(height * scale))
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

function confidenceLabel(value) {
  if (value === null || value === undefined) return 'Tidak tersedia (simulasi)'
  const pct = Math.round(Number(value) * 100)
  if (pct >= 75) return `Tinggi (${pct}%)`
  if (pct >= 50) return `Sedang (${pct}%)`
  return `Rendah (${pct}%)`
}

export default function Estimator() {
  const { items, updateQty, removeItem, clear, addItem, setItemsBulk } = useCart()
  const { user } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerSearch, setPickerSearch] = useState('')
  const [pickerCat, setPickerCat] = useState('')

  const [customProduct, setCustomProduct] = useState(null)
  const [customService, setCustomService] = useState(null)

  const [aiProjectType, setAiProjectType] = useState(PROJECT_TYPES[0])
  const [aiArea, setAiArea] = useState('')
  const [aiImageName, setAiImageName] = useState('')
  const [aiImage, setAiImage] = useState('')
  const [aiAnalyzing, setAiAnalyzing] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiResult, setAiResult] = useState(null)
  const [aiApplied, setAiApplied] = useState(null)

  const [customizerProduct, setCustomizerProduct] = useState(null)
  const [customizerItem, setCustomizerItem] = useState(null)
  const [customizerDraft, setCustomizerDraft] = useState({})

  const products = useFetch(() => api('/public/products'), [])

  useEffect(() => {
    if (!user) return
    setForm((f) => ({
      ...f,
      customerName: f.customerName || user.name || '',
      customerEmail: f.customerEmail || user.email || '',
    }))
  }, [user])

  const defaultProductTotal = Math.round(items.reduce((s, i) => s + (Number(i.product_price) || 0) * i.qty, 0))
  const defaultServiceTotal = Math.round(items.reduce((s, i) => s + (Number(i.service_price) || 0) * i.qty, 0))
  const effectiveProduct = customProduct === null ? defaultProductTotal : customProduct
  const effectiveService = customService === null ? defaultServiceTotal : customService

  const totals = useMemo(() => {
    const subtotal = Math.round(effectiveProduct + effectiveService)
    const taxAmount = Math.round(subtotal * 11 / 100)
    return {
      subtotal, taxAmount, total: subtotal + taxAmount,
      product: effectiveProduct, service: effectiveService,
      defaultProduct: defaultProductTotal, defaultService: defaultServiceTotal,
      adjusted: effectiveProduct !== defaultProductTotal || effectiveService !== defaultServiceTotal,
    }
  }, [effectiveProduct, effectiveService, defaultProductTotal, defaultServiceTotal])

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }))
  }

  const pickerItems = useMemo(() => {
    const list = products.data?.items || []
    return list.filter((p) => {
      if (pickerCat && p.category !== pickerCat) return false
      if (!pickerSearch) return true
      const q = pickerSearch.toLowerCase()
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.subcategory.toLowerCase().includes(q)
    })
  }, [products.data, pickerSearch, pickerCat])

  const productById = useMemo(() => {
    const map = new Map()
    for (const p of products.data?.items || []) map.set(p.id, p)
    return map
  }, [products.data])

  const openCustomizer = (product, existingItem = null) => {
    const cfg = product.custom_config
    if (!cfg?.enabled) return
    const c = existingItem?.customization
    let initial
    if (c && typeof c === 'object') {
      initial = { length: c.length, width: c.width }
      for (const [key, selected] of Object.entries(c.selected || {})) {
        initial[key] = selected?.id === 'text' ? selected.label : selected?.id
      }
      for (const [key, opt] of Object.entries(cfg.options || {})) {
        if (initial[key] === undefined) initial[key] = opt.type === 'text' ? (cfg.defaults?.[key] ?? opt.defaultText ?? '') : (cfg.defaults?.[key] || opt.choices?.[0]?.id)
      }
    } else {
      initial = { ...(cfg.defaults || {}) }
    }
    setCustomizerProduct(product)
    setCustomizerItem(existingItem)
    setCustomizerDraft(initial)
  }

  const closeCustomizer = () => {
    setCustomizerProduct(null)
    setCustomizerItem(null)
    setCustomizerDraft({})
  }

  const saveCustomizer = () => {
    if (!customizerProduct?.custom_config?.enabled) return
    const config = customizerProduct.custom_config
    const calc = computeCustomization(config, customizerDraft)
    if (calc?.errors?.length) {
      show(calc.errors[0], 'error')
      return
    }
    const qty = customizerItem ? customizerItem.qty : Math.max(1, Number(customizerProduct.min_order) || 1)
    addItem(customizerProduct, qty, { ...calc })
    setCustomProduct(null)
    setCustomService(null)
    const name = customizerProduct.name
    closeCustomizer()
    show(`Kustomisasi ${name} disimpan ke RAB.`)
  }

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAiError('')
    try {
      const dataUrl = await fileToCompressedDataUrl(file)
      setAiImage(dataUrl)
      setAiImageName(file.name)
      setAiResult(null)
    } catch (err) {
      setAiError(err.message)
      show(err.message, 'error')
    }
  }

  const analyzeImage = async () => {
    if (!aiImage) {
      show('Unggah gambar properti terlebih dahulu.', 'error')
      return
    }
    if (aiAnalyzing) return
    setAiAnalyzing(true)
    setAiError('')
    try {
      const result = await api('/estimator/ai-analyze', {
        method: 'POST',
        body: {
          imageDataUrl: aiImage,
          projectType: aiProjectType,
          areaM2: aiArea ? Number(aiArea) : undefined,
          location: form.projectLocation,
          notes: form.notes,
        },
      })
      setAiResult(result)
      if (result.mode === 'simulation') {
        show('Layanan AI belum terhubung — hasil yang tampil adalah simulasi template, bukan analisis gambar AI.')
      } else {
        show('Analisis gambar dan estimasi RAB berhasil dibuat.')
      }
    } catch (err) {
      setAiError(err.message)
      show(err.message, 'error')
    } finally {
      setAiAnalyzing(false)
    }
  }

  const applyAiResult = () => {
    if (!aiResult) return
    setItemsBulk(aiResult.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      sku: item.sku,
      price: item.price,
      product_price: item.productPrice,
      service_price: item.servicePrice,
      unit: item.unit,
      minOrder: item.minOrder,
      slug: item.slug,
      category: item.category,
      image_url: item.image_url,
      qty: item.qty,
    })))
    setCustomProduct(null)
    setCustomService(null)
    setAiApplied({
      mode: aiResult.mode,
      provider: aiResult.provider,
      analysis: aiResult.analysis,
      summary: aiResult.summary,
    })
    show(`${aiResult.items.length} item hasil estimasi diterapkan ke RAB.`)
  }

  const resetCustom = () => {
    setCustomProduct(null)
    setCustomService(null)
  }

  const validate = () => {
    const e = {}
    if (form.customerName.trim().length < 2) e.customerName = 'Nama minimal 2 karakter.'
    const digits = form.customerPhone.replace(/[\s\-().+]/g, '')
    if (!/^\d{8,15}$/.test(digits)) e.customerPhone = 'Nomor WhatsApp tidak valid (8–15 digit).'
    if (form.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.customerEmail)) e.customerEmail = 'Format email tidak valid.'
    if (form.projectName.trim().length < 3) e.projectName = 'Nama proyek minimal 3 karakter.'
    if (items.length === 0) e.form = 'Tambahkan minimal satu item sebelum membuat penawaran.'
    if (!terms) e.terms = 'Centang persetujuan untuk melanjutkan.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (submitting) return
    if (!validate()) {
      const first = document.querySelector('.has-error')
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setSubmitting(true)
    try {
      const result = await api('/quotations', {
        method: 'POST',
        body: {
          ...form,
          items: items.map((i) => ({ productId: i.productId, qty: i.qty, customization: i.customization || undefined })),
          customProductTotal: customProduct === null ? undefined : Math.round(customProduct),
          customServiceTotal: customService === null ? undefined : Math.round(customService),
          aiAnalysis: aiApplied || null,
        },
      })
      clear()
      setAiApplied(null)
      setAiResult(null)
      setAiImage('')
      setAiImageName('')
      setCustomProduct(null)
      setCustomService(null)
      show(`Quotation ${result.quotation.number} berhasil dibuat.`)
      navigate(`/akun/quotation/${result.quotation.id}`)
    } catch (err) {
      setErrors({ form: err.message })
      show(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Estimator RAB"
        title="Susun RAB, lihat totalnya seketika."
        description="Unggah gambar properti untuk analisis AI atau pilih item dari katalog, lalu sesuaikan harga produk dan jasa."
        crumbs={[{ label: 'Estimator RAB' }]}
      >
        <div className="estimator-steps">
          <span className="is-active"><b>1</b> Gambar / item</span>
          <span><b>2</b> Sesuaikan harga</span>
          <span><b>3</b> Terima quotation</span>
        </div>
      </PageHeader>

      <section className="section estimator-section">
        <div className="container">
          {/* AI PROPERTY IMAGE ANALYSIS */}
          <div className="panel ai-panel">
            <div className="panel-head">
              <div>
                <h2><Sparkle size={18} /> Analisis Gambar Properti dengan AI</h2>
                <p>Identifikasi elemen bangunan, estimasi volume material &amp; jasa, lalu terapkan sebagai RAB pada Estimator.</p>
              </div>
            </div>
            <div className="ai-grid">
              <div className="ai-upload-col">
                <label className="ai-upload" htmlFor="ai-image-input">
                  {aiImage ? (
                    <img src={aiImage} alt="Pratinjau gambar properti" />
                  ) : (
                    <div className="ai-upload-empty">
                      <Sparkle size={26} />
                      <strong>Unggah gambar properti / bangunan</strong>
                      <span>JPG, PNG, atau WebP. Gambar dikompres otomatis sebelum dikirim.</span>
                    </div>
                  )}
                  <input id="ai-image-input" ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} hidden />
                </label>
                {aiImage && (
                  <div className="ai-upload-meta">
                    <span>{aiImageName}</span>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAiImage(''); setAiImageName(''); setAiResult(null); if (fileInputRef.current) fileInputRef.current.value = '' }}>
                      Ganti gambar
                    </button>
                  </div>
                )}
                <div className="form-grid ai-fields">
                  <label className="field">
                    <span>Jenis proyek</span>
                    <select value={aiProjectType} onChange={(e) => setAiProjectType(e.target.value)}>
                      {PROJECT_TYPES.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    <span>Luas bangunan (m²) — opsional</span>
                    <input type="number" min="1" value={aiArea} onChange={(e) => setAiArea(e.target.value)} placeholder="Contoh: 36" />
                  </label>
                </div>
                {!form.projectLocation && (
                  <p className="ai-hint">Lokasi &amp; catatan diambil dari formulir Data proyek di bawah bila sudah diisi.</p>
                )}
                {aiError && <div className="alert-error">{aiError}</div>}
                <button type="button" className="btn btn-primary" onClick={analyzeImage} disabled={aiAnalyzing || !aiImage}>
                  {aiAnalyzing ? <><Spinner size={17} /> Menganalisis gambar…</> : <><Sparkle size={17} /> Analisis Gambar &amp; Hitung RAB</>}
                </button>
              </div>

              <div className="ai-result-col">
                {!aiResult ? (
                  <div className="ai-placeholder">
                    <Sparkle size={22} />
                    <strong>Belum ada hasil analisis</strong>
                    <p>Hasil analisis akan menampilkan elemen bangunan, asumsi, tingkat keyakinan, kebutuhan material &amp; jasa, serta estimasi total quotation.</p>
                    <p className="ai-disclaimer">Jika layanan AI belum dikonfigurasi di server, sistem akan memberi label <b>Simulasi</b> dan tidak mengarang hasil analisis gambar.</p>
                  </div>
                ) : (
                  <div className="ai-result">
                    <div className="ai-result-top">
                      <span className={`badge ${aiResult.mode === 'ai' ? 'badge-green' : 'badge-orange'}`}>
                        {aiResult.mode === 'ai' ? 'Analisis AI' : 'Simulasi — AI belum terhubung'}
                      </span>
                      <span className="ai-provider">{aiResult.provider}</span>
                    </div>
                    {aiResult.mode === 'simulation' && (
                      <div className="ai-warning">
                        <Alert size={16} />
                        <span>Layanan AI belum terhubung. Hasil ini adalah simulasi perhitungan template berdasarkan jenis proyek dan luas yang diisi — <b>bukan hasil analisis isi gambar</b>.</span>
                      </div>
                    )}
                    <div className="ai-facts">
                      <div><span>Jenis bangunan</span><strong>{aiResult.analysis.buildingType}</strong></div>
                      <div><span>Estimasi luas</span><strong>{aiResult.analysis.estimatedAreaM2 ? `${Number(aiResult.analysis.estimatedAreaM2).toLocaleString('id-ID')} m²` : '-'}</strong></div>
                      <div><span>Tingkat keyakinan</span><strong>{confidenceLabel(aiResult.analysis.confidence)}</strong></div>
                      <div><span>Produk / m²</span><strong>{aiResult.summary.productPerM2 != null ? idr(aiResult.summary.productPerM2) : '-'}</strong></div>
                      <div><span>Jasa / m²</span><strong>{aiResult.summary.servicePerM2 != null ? idr(aiResult.summary.servicePerM2) : '-'}</strong></div>
                    </div>

                    {aiResult.analysis.elements?.length > 0 && (
                      <div className="ai-elements">
                        <h4>Elemen bangunan teridentifikasi</h4>
                        <ul>
                          {aiResult.analysis.elements.map((el, i) => (
                            <li key={i}>
                              <strong>{el.name}</strong>
                              <span>{el.category} · {Number(el.volume).toLocaleString('id-ID')} {el.unit}{el.basis ? ` · ${el.basis}` : ''}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="ai-elements">
                      <h4>Estimasi kebutuhan material &amp; jasa (harga database)</h4>
                      <div className="ai-item-list">
                        {aiResult.items.map((it) => (
                          <div className="ai-item" key={it.sku}>
                            <div>
                              <strong>{it.name}</strong>
                              <span>{it.sku} · {it.qty.toLocaleString('id-ID')} {it.unit} · {it.category === 'jasa' ? 'Jasa' : 'Produk'}{it.reason ? ` · ${it.reason}` : ''}</span>
                            </div>
                            <b>{idr(it.lineTotal)}</b>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="ai-sum-grid">
                      <div>
                        <h4>Asumsi</h4>
                        <ul className="ai-bullets">
                          {(aiResult.analysis.assumptions || []).map((a, i) => <li key={i}>{a}</li>)}
                        </ul>
                      </div>
                      <div>
                        <h4>Estimasi &amp; ketidakpastian</h4>
                        <ul className="ai-bullets">
                          {(aiResult.analysis.uncertainties || []).map((a, i) => <li key={i}>{a}</li>)}
                        </ul>
                      </div>
                    </div>

                    <div className="ai-totals">
                      <div><span>Subtotal produk</span><b>{idr(aiResult.summary.defaultProductSubtotal)}</b></div>
                      <div><span>Subtotal jasa</span><b>{idr(aiResult.summary.defaultServiceSubtotal)}</b></div>
                      <div><span>Subtotal RAB</span><b>{idr(aiResult.summary.subtotal)}</b></div>
                      <div><span>PPN {aiResult.summary.taxRate}%</span><b>{idr(aiResult.summary.taxAmount)}</b></div>
                      <div className="ai-grand"><span>Estimasi total quotation</span><b>{idr(aiResult.summary.total)}</b></div>
                    </div>

                    <div className="ai-actions">
                      <button type="button" className="btn btn-primary" onClick={applyAiResult}>
                        Terapkan ke Estimator &amp; Sesuaikan Harga
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="estimator-layout">
            <div className="estimator-main">
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Item estimasi</h2>
                    <p>{items.length} item dipilih dari katalog{aiApplied ? ` · sumber: ${aiApplied.mode === 'ai' ? 'analisis AI' : 'simulasi template'}` : ''}</p>
                  </div>
                  <div className="panel-head-actions">
                    {items.length > 0 && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => { clear(); setAiApplied(null); setCustomProduct(null); setCustomService(null); show('Daftar estimasi dikosongkan.') }}>
                        <Trash size={15} /> Kosongkan
                      </button>
                    )}
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setPickerOpen(true)}>
                      <Plus size={16} /> Tambah item
                    </button>
                  </div>
                </div>

                {items.length === 0 ? (
                  <div className="cart-empty">
                    <span className="state-icon"><Box size={28} /></span>
                    <h3>Belum ada item</h3>
                    <p>Unggah gambar untuk analisis AI, atau tambahkan material/jasa dari katalog untuk mulai menghitung RAB.</p>
                    <div className="cart-empty-actions">
                      <button className="btn btn-primary" onClick={() => setPickerOpen(true)}><Plus size={17} /> Pilih dari katalog</button>
                      <Link to="/katalog" className="btn btn-outline">Jelajahi katalog</Link>
                    </div>
                  </div>
                ) : (
                  <div className="cart-list">
                    {items.map((item) => {
                      const unitProduct = Number(item.product_price) || 0
                      const unitService = Number(item.service_price) || 0
                      const catalogProduct = productById.get(item.productId)
                      const itemCustomConfig = item.custom_config?.enabled ? item.custom_config : catalogProduct?.custom_config
                      const canCustomize = !!itemCustomConfig?.enabled
                      return (
                        <div className="cart-row" key={item.productId}>
                          <img src={item.image_url} alt="" onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
                          <div className="cart-row-info">
                            <Link to={item.slug ? `/katalog/${item.slug}` : '/katalog'}>{item.name}</Link>
                            <span>
                              Produk {idr(unitProduct)} · Jasa {idr(unitService)} / {item.unit} · min. {item.minOrder}
                            </span>
                            {item.customization?.summary && (
                              <span className="cart-row-custom">
                                Kustom: {item.customization.summary}
                              </span>
                            )}
                            {canCustomize && (
                              <button
                                type="button"
                                className="cart-custom-edit"
                                onClick={() => openCustomizer(
                                  catalogProduct || {
                                    id: item.productId, name: item.name, sku: item.sku, unit: item.unit, slug: item.slug,
                                    category: item.category, image_url: item.image_url, min_order: item.minOrder,
                                    price: item.price, product_price: item.product_price, service_price: item.service_price,
                                    custom_config: itemCustomConfig,
                                  },
                                  item,
                                )}
                              >
                                Ubah Kustomisasi
                              </button>
                            )}
                          </div>
                          <div className="cart-row-qty">
                            <button onClick={() => updateQty(item.productId, item.qty - 1)} disabled={item.qty <= item.minOrder} aria-label="Kurangi"><Minus size={14} /></button>
                            <input type="number" value={item.qty} min={item.minOrder}
                              onChange={(e) => updateQty(item.productId, Number(e.target.value) || item.minOrder)} aria-label={`Jumlah ${item.name}`} />
                            <button onClick={() => updateQty(item.productId, item.qty + 1)} aria-label="Tambah"><Plus size={14} /></button>
                          </div>
                          <div className="cart-row-total">{idr(item.price * item.qty)}</div>
                          <button className="icon-btn" onClick={() => removeItem(item.productId)} aria-label={`Hapus ${item.name}`}><Trash size={16} /></button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <form className="panel estimator-form" onSubmit={submit} noValidate>
                <div className="panel-head">
                  <div>
                    <h2>Data proyek &amp; kontak</h2>
                    <p>Quotation akan disimpan pada akun Anda setelah dibuat.</p>
                  </div>
                </div>

                {errors.form && <div className="alert-error">{errors.form}</div>}

                <div className="form-grid">
                  <label className={`field ${errors.customerName ? 'has-error' : ''}`}>
                    <span>Nama lengkap <b>*</b></span>
                    <input value={form.customerName} onChange={(e) => setField('customerName', e.target.value)} placeholder="Contoh: Budi Santoso" autoComplete="name" />
                    {errors.customerName && <em>{errors.customerName}</em>}
                  </label>
                  <label className={`field ${errors.customerPhone ? 'has-error' : ''}`}>
                    <span>Nomor WhatsApp <b>*</b></span>
                    <input value={form.customerPhone} onChange={(e) => setField('customerPhone', e.target.value)} placeholder="08xxxxxxxxxx" inputMode="tel" autoComplete="tel" />
                    {errors.customerPhone && <em>{errors.customerPhone}</em>}
                  </label>
                  <label className={`field ${errors.customerEmail ? 'has-error' : ''}`}>
                    <span>Email</span>
                    <input value={form.customerEmail} onChange={(e) => setField('customerEmail', e.target.value)} placeholder="nama@perusahaan.com" type="email" autoComplete="email" />
                    {errors.customerEmail && <em>{errors.customerEmail}</em>}
                  </label>
                  <label className="field">
                    <span>Perusahaan</span>
                    <input value={form.customerCompany} onChange={(e) => setField('customerCompany', e.target.value)} placeholder="Nama perusahaan (opsional)" autoComplete="organization" />
                  </label>
                  <label className={`field ${errors.projectName ? 'has-error' : ''}`}>
                    <span>Nama proyek <b>*</b></span>
                    <input value={form.projectName} onChange={(e) => setField('projectName', e.target.value)} placeholder="Contoh: Gudang Logistik Cikarang" />
                    {errors.projectName && <em>{errors.projectName}</em>}
                  </label>
                  <label className="field">
                    <span>Lokasi proyek</span>
                    <select value={form.projectLocation} onChange={(e) => setField('projectLocation', e.target.value)}>
                      <option value="">Pilih kota / kabupaten</option>
                      {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
                    </select>
                  </label>
                  <label className="field field-full">
                    <span>Catatan tambahan</span>
                    <textarea value={form.notes} onChange={(e) => setField('notes', e.target.value)} rows={4} placeholder="Kebutuhan khusus, target jadwal, atau informasi lain…" />
                  </label>
                </div>

                <label className={`checkbox-field ${errors.terms ? 'has-error' : ''}`}>
                  <input type="checkbox" checked={terms} onChange={(e) => { setTerms(e.target.checked); setErrors((er) => ({ ...er, terms: undefined })) }} />
                  <span>Saya setuju data yang dikirim digunakan untuk pembuatan penawaran dan dihubungi oleh tim SBA.</span>
                </label>
                {errors.terms && <p className="field-error-text">{errors.terms}</p>}

                <div className="form-submit-mobile">
                  <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
                    {submitting ? <><Spinner size={18} /> Membuat quotation…</> : <>Buat penawaran resmi <ArrowRight size={18} /></>}
                  </button>
                </div>
              </form>
            </div>

            <aside className="estimator-summary">
              <div className="summary-card">
                <div className="summary-head">
                  <FileText size={20} />
                  <h3>Rincian Harga RAB</h3>
                </div>
                <div className="summary-lines">
                  <div><span>Subtotal produk ({items.length} item)</span><strong>{idr(totals.defaultProduct)}</strong></div>
                  <div><span>Subtotal jasa</span><strong>{idr(totals.defaultService)}</strong></div>
                  <div><span>Nilai default sebelum penyesuaian</span><strong>{idr(totals.defaultProduct + totals.defaultService)}</strong></div>
                </div>

                <div className="summary-custom">
                  <div className="summary-custom-head">
                    <strong>Custom / penyesuaian harga</strong>
                    {totals.adjusted && <button type="button" className="summary-reset" onClick={resetCustom}>Reset ke default</button>}
                  </div>
                  <label className="summary-custom-field">
                    <span>Harga produk disesuaikan (Rp)</span>
                    <input
                      type="number" min="0" step="1000"
                      value={customProduct === null ? defaultProductTotal : customProduct}
                      onChange={(e) => setCustomProduct(Math.max(0, Number(e.target.value) || 0))}
                      aria-label="Harga produk disesuaikan"
                    />
                  </label>
                  <label className="summary-custom-field">
                    <span>Harga jasa disesuaikan (Rp)</span>
                    <input
                      type="number" min="0" step="1000"
                      value={customService === null ? defaultServiceTotal : customService}
                      onChange={(e) => setCustomService(Math.max(0, Number(e.target.value) || 0))}
                      aria-label="Harga jasa disesuaikan"
                    />
                  </label>
                  {totals.adjusted && (
                    <p className="summary-adjust-info">
                      Penyesuaian: produk {effectiveProduct - defaultProductTotal >= 0 ? '+' : ''}{idr(effectiveProduct - defaultProductTotal)} · jasa {effectiveService - defaultServiceTotal >= 0 ? '+' : ''}{idr(effectiveService - defaultServiceTotal)}
                    </p>
                  )}
                </div>

                <div className="summary-lines summary-current">
                  <div><span>Subtotal produk</span><strong>{idr(totals.product)}</strong></div>
                  <div><span>Subtotal jasa</span><strong>{idr(totals.service)}</strong></div>
                  <div><span>Subtotal RAB</span><strong>{idr(totals.subtotal)}</strong></div>
                  <div><span>PPN 11%</span><strong>{idr(totals.taxAmount)}</strong></div>
                </div>
                <div className="summary-total">
                  <span>Total estimasi quotation</span>
                  <strong>{idr(totals.total)}</strong>
                </div>
                <p className="summary-note"><Shield size={14} /> Subtotal dan total diperbarui otomatis saat kuantitas atau harga produk/jasa disesuaikan. Ongkos kirim dihitung terpisah.</p>
                <button type="button" className="btn btn-primary btn-lg btn-block summary-submit" onClick={submit} disabled={submitting || items.length === 0}>
                  {submitting ? <><Spinner size={18} /> Memproses…</> : 'Buat penawaran resmi'}
                </button>
                <ul className="summary-benefits">
                  <li><CheckCircle size={15} /> Nomor quotation unik</li>
                  <li><CheckCircle size={15} /> PDF siap diunduh &amp; dicetak</li>
                  <li><CheckCircle size={15} /> Tersimpan di akun &amp; CRM</li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Tambah item ke estimasi"
        subtitle="Cari produk atau jasa, lalu tambahkan dengan kuantitas minimum."
        size="lg"
      >
        <div className="picker-toolbar">
          <div className="search-box">
            <Search size={18} />
            <input value={pickerSearch} onChange={(e) => setPickerSearch(e.target.value)} placeholder="Cari nama atau SKU…" autoFocus />
          </div>
          <select value={pickerCat} onChange={(e) => setPickerCat(e.target.value)} className="input-select" aria-label="Kategori">
            <option value="">Semua kategori</option>
            <option value="material">Material</option>
            <option value="prefabrikasi">Prefabrikasi</option>
            <option value="jasa">Jasa</option>
          </select>
        </div>
        <div className="picker-list">
          {products.loading ? (
            <div className="center pad-32"><Spinner size={26} /></div>
          ) : products.error ? (
            <ErrorState message={products.error} onRetry={products.reload} />
          ) : pickerItems.length === 0 ? (
            <p className="center muted pad-32">Tidak ada produk yang cocok.</p>
          ) : pickerItems.map((p) => {
            const inCart = items.some((i) => i.productId === p.id)
            return (
              <div className="picker-row" key={p.id}>
                <img src={p.image_url} alt="" onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
                <div className="picker-info">
                  <strong>{p.name}</strong>
                  <span>{CATEGORY_LABEL[p.category]} · Produk {idr(p.product_price)} · Jasa {idr(p.service_price)} / {p.unit} · min. {p.min_order}{p.customizable ? ' · Bisa dikustomisasi' : ''}</span>
                </div>
                <div className="picker-actions">
                  {p.customizable && (
                    <button className="btn btn-outline btn-sm" onClick={() => { setPickerOpen(false); openCustomizer(p) }}>
                      Kustomisasi
                    </button>
                  )}
                  <button className={`btn btn-sm ${inCart ? 'btn-outline' : 'btn-primary'}`} onClick={() => {
                    addItem(p, p.min_order)
                    show(inCart ? `${p.name} diperbarui di estimasi.` : `${p.name} ditambahkan.`)
                    setPickerOpen(false)
                  }}>
                    {inCart ? 'Perbarui' : <><Plus size={15} /> Tambah</>}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
        <p className="picker-note">Harga item mengikuti katalog saat quotation dibuat. Anda dapat mengubah kuantitas dan menyesuaikan harga produk/jasa di halaman estimasi.</p>
      </Modal>

      <Modal
        open={!!customizerProduct}
        onClose={closeCustomizer}
        title={customizerItem ? `Ubah Kustomisasi ${customizerProduct?.name || ''}` : `Kustomisasi ${customizerProduct?.name || ''}`}
        subtitle="Ubah Base Material, Finishing Material, Warna, dan Additional langsung di RAB. Perubahan harga dihitung otomatis."
        size="lg"
        footer={(
          <>
            <button type="button" className="btn btn-ghost" onClick={closeCustomizer}>Batal</button>
            <button type="button" className="btn btn-primary" onClick={saveCustomizer}>
              {customizerItem ? 'Simpan Perubahan ke RAB' : 'Tambahkan ke RAB'}
            </button>
          </>
        )}
      >
        {customizerProduct?.custom_config?.enabled && (
          <ProductCustomizer
            config={customizerProduct.custom_config}
            value={customizerDraft}
            onChange={setCustomizerDraft}
            showHeader={false}
          />
        )}
      </Modal>
    </>
  )
}
