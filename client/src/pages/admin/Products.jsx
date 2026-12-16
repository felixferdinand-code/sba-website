import { useMemo, useState } from 'react'
import Modal, { ConfirmDialog } from '../../components/Modal'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/States'
import { Box, Close, Edit, Plus, Search, Trash } from '../../components/Icons'
import { api } from '../../lib/api'
import { useDebounced, useFetch } from '../../lib/hooks'
import { CATEGORY_LABEL, idr } from '../../lib/format'
import { useToast } from '../../context/ToastContext'

const EMPTY = {
  name: '', sku: '', category: 'material', subcategory: '', productPrice: '', servicePrice: '', unit: '', minOrder: '1',
  shortDesc: '', description: '', imageUrl: '', featured: false, active: true, specs: [{ k: '', v: '' }],
}

function toPayload(p, overrides = {}) {
  const productPrice = Number(p.product_price ?? p.productPrice) || 0
  const servicePrice = Number(p.service_price ?? p.servicePrice) || 0
  return {
    name: p.name,
    sku: p.sku,
    category: p.category,
    subcategory: p.subcategory,
    price: productPrice + servicePrice,
    productPrice: productPrice || (p.category === 'jasa' ? 0 : Number(p.price) || 0),
    servicePrice: servicePrice || (p.category === 'jasa' ? Number(p.price) || 0 : 0),
    unit: p.unit,
    minOrder: Number(p.min_order ?? p.minOrder) || 1,
    shortDesc: p.short_desc ?? p.shortDesc,
    description: p.description,
    imageUrl: p.image_url ?? p.imageUrl,
    featured: !!(p.featured),
    active: !!(p.active),
    specs: (p.specs || []).filter((s) => Array.isArray(s) ? s[0] && s[1] : s.k && s.v).map((s) => Array.isArray(s) ? s : [s.k, s.v]),
    ...overrides,
  }
}

export default function AdminProducts() {
  const { show } = useToast()
  const [search, setSearch] = useState('')
  const debounced = useDebounced(search)
  const [category, setCategory] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const query = useMemo(() => {
    const q = new URLSearchParams()
    if (debounced) q.set('search', debounced)
    if (category) q.set('category', category)
    return q.toString()
  }, [debounced, category])

  const { data, loading, error, reload } = useFetch(() => api(`/admin/products?${query}`), [query])

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY, specs: [{ k: '', v: '' }] })
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      subcategory: p.subcategory,
      productPrice: String(p.category === 'jasa' ? 0 : (p.product_price ?? p.price)),
      servicePrice: String(p.category === 'jasa' ? p.price : (p.service_price ?? 0)),
      unit: p.unit,
      minOrder: String(p.min_order),
      shortDesc: p.short_desc,
      description: p.description,
      imageUrl: p.image_url,
      featured: p.featured,
      active: p.active,
      specs: p.specs.length ? p.specs.map(([k, v]) => ({ k, v })) : [{ k: '', v: '' }],
    })
    setErrors({})
    setModalOpen(true)
  }

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const setSpec = (index, key, value) => {
    setForm((f) => ({ ...f, specs: f.specs.map((s, i) => i === index ? { ...s, [key]: value } : s) }))
  }

  const save = async (e) => {
    e?.preventDefault()
    const err = {}
    if (form.name.trim().length < 3) err.name = 'Nama minimal 3 karakter.'
    if (!form.sku.trim()) err.sku = 'SKU wajib diisi.'
    if (!form.subcategory.trim()) err.subcategory = 'Subkategori wajib diisi.'
    if (!form.unit.trim()) err.unit = 'Satuan wajib diisi.'
    if (form.productPrice === '' && form.servicePrice === '') err.productPrice = 'Isi harga produk atau harga jasa.'
    if (Number(form.productPrice) < 0 || Number(form.servicePrice) < 0) err.productPrice = 'Harga tidak boleh negatif.'
    if (form.shortDesc.trim().length < 10) err.shortDesc = 'Deskripsi singkat minimal 10 karakter.'
    if (form.imageUrl && !/^(https?:\/\/|\/)/.test(form.imageUrl)) err.imageUrl = 'URL gambar tidak valid.'
    setErrors(err)
    if (Object.keys(err).length) return
    setSaving(true)
    try {
      const productPrice = Number(form.productPrice) || 0
      const servicePrice = Number(form.servicePrice) || 0
      const payload = {
        ...form,
        sku: form.sku.trim().toUpperCase(),
        price: productPrice + servicePrice,
        productPrice,
        servicePrice,
        minOrder: Number(form.minOrder) || 1,
        specs: form.specs.filter((s) => s.k && s.v).map((s) => [s.k, s.v]),
      }
      if (editing) await api(`/admin/products/${editing.id}`, { method: 'PUT', body: payload })
      else await api('/admin/products', { method: 'POST', body: payload })
      show(editing ? 'Produk berhasil diperbarui.' : 'Produk berhasil ditambahkan.')
      setModalOpen(false)
      reload()
    } catch (err2) {
      show(err2.message, 'error')
      setErrors({ form: err2.message })
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (p) => {
    try {
      await api(`/admin/products/${p.id}`, { method: 'PUT', body: toPayload(p, { active: !p.active }) })
      show(`Produk ${p.active ? 'dinonaktifkan' : 'diaktifkan'}.`)
      reload()
    } catch (e) {
      show(e.message, 'error')
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await api(`/admin/products/${deleteTarget.id}`, { method: 'DELETE' })
      show(res.message)
      setDeleteTarget(null)
      reload()
    } catch (e) {
      show(e.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="dash">
      <div className="dash-welcome">
        <div>
          <h2>Katalog produk & jasa</h2>
          <p>Perubahan harga dan ketersediaan langsung memengaruhi Estimator RAB.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={16} /> Tambah produk</button>
      </div>

      <div className="panel">
        <div className="crm-toolbar">
          <div className="crm-tabs">
            <button className={`crm-tab ${!category ? 'is-active' : ''}`} onClick={() => setCategory('')}>Semua</button>
            {Object.entries(CATEGORY_LABEL).map(([key, label]) => (
              <button key={key} className={`crm-tab ${category === key ? 'is-active' : ''}`} onClick={() => setCategory(key)}>{label}</button>
            ))}
          </div>
          <div className="crm-search">
            <Search size={17} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari produk, SKU, subkategori…" aria-label="Cari produk" />
            {search && <button onClick={() => setSearch('')} aria-label="Hapus pencarian"><Close size={15} /></button>}
          </div>
        </div>

        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <TableSkeleton rows={7} /> : data?.items?.length === 0 ? (
          <EmptyState icon={<Box size={28} />} title="Belum ada produk" description="Tambahkan produk pertama Anda ke katalog."
            action={<button className="btn btn-primary btn-sm" onClick={openCreate}>Tambah produk</button>} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Kategori</th>
                  <th className="num">Harga produk</th>
                  <th className="num">Harga jasa</th>
                  <th>Min. order</th>
                  <th>Status</th>
                  <th>Unggulan</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="table-product">
                        <img src={p.image_url} alt="" onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
                        <div><strong>{p.name}</strong><span>{p.sku} · {p.unit}</span></div>
                      </div>
                    </td>
                    <td><span className="table-interest">{CATEGORY_LABEL[p.category]}<small>{p.subcategory}</small></span></td>
                    <td className="num">{idr(p.product_price)}</td>
                    <td className="num">{idr(p.service_price)}</td>
                    <td>{p.min_order} {p.unit}</td>
                    <td>
                      <button className={`toggle ${p.active ? 'is-on' : ''}`} onClick={() => toggleActive(p)} role="switch" aria-checked={p.active} aria-label={`Aktifkan ${p.name}`}>
                        <span />
                      </button>
                      <span className="toggle-label">{p.active ? 'Aktif' : 'Nonaktif'}</span>
                    </td>
                    <td>{p.featured ? <span className="badge badge-orange">Ya</span> : <span className="muted">—</span>}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" onClick={() => openEdit(p)} title="Edit" aria-label={`Edit ${p.name}`}><Edit size={16} /></button>
                        <button className="icon-btn icon-btn-danger" onClick={() => setDeleteTarget(p)} title="Hapus" aria-label={`Hapus ${p.name}`}><Trash size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit produk' : 'Tambah produk'}
        subtitle="Harga dan spesifikasi akan tampil pada katalog publik serta estimator."
        size="lg"
        footer={(
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>Batal</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan produk'}</button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={save}>
          {errors.form && <div className="alert-error field-full">{errors.form}</div>}
          <label className={`field field-full ${errors.name ? 'has-error' : ''}`}>
            <span>Nama produk <b>*</b></span>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Contoh: Semen Portland 50 kg" />
            {errors.name && <em>{errors.name}</em>}
          </label>
          <label className={`field ${errors.sku ? 'has-error' : ''}`}>
            <span>SKU <b>*</b></span>
            <input value={form.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} placeholder="MAT-SMN-50" />
            {errors.sku && <em>{errors.sku}</em>}
          </label>
          <label className="field">
            <span>Kategori <b>*</b></span>
            <select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className={`field ${errors.subcategory ? 'has-error' : ''}`}>
            <span>Subkategori <b>*</b></span>
            <input value={form.subcategory} onChange={(e) => set('subcategory', e.target.value)} placeholder="Semen & Mortar" />
            {errors.subcategory && <em>{errors.subcategory}</em>}
          </label>
          <label className={`field ${errors.productPrice ? 'has-error' : ''}`}>
            <span>Harga produk per {form.unit || 'satuan'} (Rp)</span>
            <input type="number" min="0" value={form.productPrice} onChange={(e) => set('productPrice', e.target.value)} placeholder="68000" />
            {errors.productPrice && <em>{errors.productPrice}</em>}
          </label>
          <label className={`field ${errors.servicePrice ? 'has-error' : ''}`}>
            <span>Harga jasa per {form.unit || 'satuan'} (Rp)</span>
            <input type="number" min="0" value={form.servicePrice} onChange={(e) => set('servicePrice', e.target.value)} placeholder="0" />
            <em>Harga produk dan jasa dihitung terpisah; total satuan = jumlah keduanya.</em>
          </label>
          <label className={`field ${errors.unit ? 'has-error' : ''}`}>
            <span>Satuan <b>*</b></span>
            <input value={form.unit} onChange={(e) => set('unit', e.target.value)} placeholder="sak / m² / unit" />
            {errors.unit && <em>{errors.unit}</em>}
          </label>
          <label className="field">
            <span>Minimum order</span>
            <input type="number" min="1" value={form.minOrder} onChange={(e) => set('minOrder', e.target.value)} />
          </label>
          <label className={`field ${errors.imageUrl ? 'has-error' : ''}`}>
            <span>URL gambar</span>
            <input value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} placeholder="https://…" />
            {errors.imageUrl && <em>{errors.imageUrl}</em>}
          </label>
          <label className={`field field-full ${errors.shortDesc ? 'has-error' : ''}`}>
            <span>Deskripsi singkat <b>*</b></span>
            <input value={form.shortDesc} onChange={(e) => set('shortDesc', e.target.value)} placeholder="Ringkasan produk maksimal 240 karakter" />
            {errors.shortDesc && <em>{errors.shortDesc}</em>}
          </label>
          <label className="field field-full">
            <span>Deskripsi lengkap</span>
            <textarea rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Penjelasan detail produk, aplikasi, dan keunggulan…" />
          </label>

          <div className="field field-full">
            <span>Spesifikasi</span>
            <div className="spec-editor">
              {form.specs.map((s, i) => (
                <div className="spec-editor-row" key={i}>
                  <input value={s.k} onChange={(e) => setSpec(i, 'k', e.target.value)} placeholder="Label (contoh: Berat)" aria-label="Label spesifikasi" />
                  <input value={s.v} onChange={(e) => setSpec(i, 'v', e.target.value)} placeholder="Nilai (contoh: 50 kg)" aria-label="Nilai spesifikasi" />
                  <button type="button" className="icon-btn" onClick={() => setForm((f) => ({ ...f, specs: f.specs.filter((_, x) => x !== i) }))} aria-label="Hapus spesifikasi"><Close size={16} /></button>
                </div>
              ))}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm((f) => ({ ...f, specs: [...f.specs, { k: '', v: '' }] }))}><Plus size={15} /> Tambah baris</button>
            </div>
          </div>

          <label className="checkbox-field">
            <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />
            <span>Tampilkan sebagai produk unggulan di beranda</span>
          </label>
          <label className="checkbox-field">
            <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
            <span>Aktif dan tampil di katalog publik</span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        loading={deleting}
        title="Hapus produk?"
        description={`Produk "${deleteTarget?.name}" akan dihapus dari katalog. Quotation lama tetap menyimpan snapshot nama dan harga produk.`}
      />
    </div>
  )
}
