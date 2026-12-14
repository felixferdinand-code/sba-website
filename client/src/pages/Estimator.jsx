import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import { ErrorState, Spinner } from '../components/States'
import { Cart, CheckCircle, FileText, Minus, Plus, Search, Trash, Box, ArrowRight, Shield } from '../components/Icons'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { idr, CATEGORY_LABEL } from '../lib/format'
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

const EMPTY_FORM = {
  customerName: '',
  customerCompany: '',
  customerEmail: '',
  customerPhone: '',
  projectName: '',
  projectLocation: '',
  notes: '',
}

export default function Estimator() {
  const { items, updateQty, removeItem, clear, addItem } = useCart()
  const { user } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerSearch, setPickerSearch] = useState('')
  const [pickerCat, setPickerCat] = useState('')

  const products = useFetch(() => api('/public/products'), [])

  useEffect(() => {
    if (!user) return
    setForm((f) => ({
      ...f,
      customerName: f.customerName || user.name || '',
      customerEmail: f.customerEmail || user.email || '',
    }))
  }, [user])

  const totals = useMemo(() => {
    const subtotal = Math.round(items.reduce((s, i) => s + i.price * i.qty, 0))
    return { subtotal, total: subtotal }
  }, [items])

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
      const result = await api('/public/quotations', {
        method: 'POST',
        body: {
          ...form,
          items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        },
      })
      clear()
      show(`Quotation ${result.quotation.number} berhasil dibuat.`)
      navigate(`/quotation/${result.quotation.token}`)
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
        description="Tambahkan item dari katalog dan atur kuantitas. Sistem menghitung subtotal dan total berdasarkan harga database."
        crumbs={[{ label: 'Estimator RAB' }]}
      >
        <div className="estimator-steps">
          <span className="is-active"><b>1</b> Pilih item</span>
          <span><b>2</b> Isi data proyek</span>
          <span><b>3</b> Terima quotation</span>
        </div>
      </PageHeader>

      <section className="section estimator-section">
        <div className="container">
          <div className="estimator-layout">
            <div className="estimator-main">
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Item estimasi</h2>
                    <p>{items.length} item dipilih dari katalog</p>
                  </div>
                  <div className="panel-head-actions">
                    {items.length > 0 && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => { clear(); show('Daftar estimasi dikosongkan.') }}>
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
                    <p>Tambahkan material atau jasa dari katalog untuk mulai menghitung RAB.</p>
                    <div className="cart-empty-actions">
                      <button className="btn btn-primary" onClick={() => setPickerOpen(true)}><Plus size={17} /> Pilih dari katalog</button>
                      <Link to="/katalog" className="btn btn-outline">Jelajahi katalog</Link>
                    </div>
                  </div>
                ) : (
                  <div className="cart-list">
                    {items.map((item) => (
                      <div className="cart-row" key={item.productId}>
                        <img src={item.image_url} alt="" onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
                        <div className="cart-row-info">
                          <Link to={`/katalog/${item.slug}`}>{item.name}</Link>
                          <span>{idr(item.price)} / {item.unit} · min. {item.minOrder}</span>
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
                    ))}
                  </div>
                )}
              </div>

              <form className="panel estimator-form" onSubmit={submit} noValidate>
                <div className="panel-head">
                  <div>
                    <h2>Data proyek & kontak</h2>
                    <p>Quotation akan dikirim ke kontak di bawah ini.</p>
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
                  <h3>Ringkasan RAB</h3>
                </div>
                <div className="summary-lines">
                  <div><span>Subtotal ({items.length} item)</span><strong>{idr(totals.subtotal)}</strong></div>
                  <div><span>Ongkos kirim</span><strong>Dihitung terpisah</strong></div>
                </div>
                <div className="summary-total">
                  <span>Total estimasi</span>
                  <strong>{idr(totals.total)}</strong>
                </div>
                <p className="summary-note"><Shield size={14} /> Tidak termasuk ongkos kirim. PPN 11% ditambahkan pada quotation resmi; ringkasan RAB tetap sebelum pajak.</p>
                <button type="button" className="btn btn-primary btn-lg btn-block summary-submit" onClick={submit} disabled={submitting || items.length === 0}>
                  {submitting ? <><Spinner size={18} /> Memproses…</> : 'Buat penawaran resmi'}
                </button>
                <ul className="summary-benefits">
                  <li><CheckCircle size={15} /> Nomor quotation unik</li>
                  <li><CheckCircle size={15} /> PDF siap diunduh & dicetak</li>
                  <li><CheckCircle size={15} /> Otomatis masuk CRM</li>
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
                  <span>{CATEGORY_LABEL[p.category]} · {idr(p.price)} / {p.unit} · min. {p.min_order}</span>
                </div>
                <button className={`btn btn-sm ${inCart ? 'btn-outline' : 'btn-primary'}`} onClick={() => {
                  addItem(p, p.min_order)
                  show(inCart ? `${p.name} diperbarui di estimasi.` : `${p.name} ditambahkan.`)
                  setPickerOpen(false)
                }}>
                  {inCart ? 'Perbarui' : <><Plus size={15} /> Tambah</>}
                </button>
              </div>
            )
          })}
        </div>
        <p className="picker-note">Harga item mengikuti katalog saat quotation dibuat. Anda dapat mengubah kuantitas di halaman estimasi.</p>
      </Modal>
    </>
  )
}
