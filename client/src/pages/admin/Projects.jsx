import { useState } from 'react'
import Modal, { ConfirmDialog } from '../../components/Modal'
import { EmptyState, ErrorState, Skeleton } from '../../components/States'
import { Edit, Folder, MapPin, Plus, Trash } from '../../components/Icons'
import { api } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { useToast } from '../../context/ToastContext'

const EMPTY = {
  title: '', client: '', location: '', year: String(new Date().getFullYear()), category: 'Gedung Komersial',
  description: '', scope: '', imageUrl: '', featured: false,
}

const CATEGORIES = ['Gedung Komersial', 'Bangunan Industri', 'Residensial', 'Infrastruktur', 'Interior Fit-Out', 'Renovasi']

export default function AdminProjects() {
  const { show } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const { data, loading, error, reload } = useFetch(() => api('/admin/projects'), [])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      title: p.title,
      client: p.client,
      location: p.location,
      year: String(p.year),
      category: p.category,
      description: p.description,
      scope: p.scope.join('\n'),
      imageUrl: p.image_url,
      featured: p.featured,
    })
    setErrors({})
    setModalOpen(true)
  }

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const save = async (e) => {
    e?.preventDefault()
    const err = {}
    if (form.title.trim().length < 3) err.title = 'Judul minimal 3 karakter.'
    if (form.location.trim().length < 2) err.location = 'Lokasi wajib diisi.'
    if (!form.category.trim()) err.category = 'Kategori wajib diisi.'
    if (form.description.trim().length < 15) err.description = 'Deskripsi minimal 15 karakter.'
    if (form.imageUrl && !/^(https?:\/\/|\/)/.test(form.imageUrl)) err.imageUrl = 'URL gambar tidak valid.'
    setErrors(err)
    if (Object.keys(err).length) return
    setSaving(true)
    try {
      const payload = {
        ...form,
        year: Number(form.year) || new Date().getFullYear(),
        scope: form.scope.split('\n').map((s) => s.trim()).filter(Boolean),
      }
      if (editing) await api(`/admin/projects/${editing.id}`, { method: 'PUT', body: payload })
      else await api('/admin/projects', { method: 'POST', body: payload })
      show(editing ? 'Proyek diperbarui.' : 'Proyek ditambahkan.')
      setModalOpen(false)
      reload()
    } catch (err2) {
      setErrors({ form: err2.message })
      show(err2.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await api(`/admin/projects/${deleteTarget.id}`, { method: 'DELETE' })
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
          <h2>Portofolio proyek</h2>
          <p>Kelola dokumentasi proyek yang ditampilkan pada halaman publik.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={16} /> Tambah proyek</button>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? (
        <div className="admin-project-grid">
          {[...Array(4)].map((_, i) => <div className="admin-project-card" key={i}><Skeleton height={170} radius={0} /><div className="pad-16"><Skeleton width="70%" height={18} /><div className="mt-8" /><Skeleton width="50%" height={12} /></div></div>)}
        </div>
      ) : data?.items?.length === 0 ? (
        <div className="panel"><EmptyState icon={<Folder size={28} />} title="Belum ada proyek" description="Tambahkan proyek pertama untuk ditampilkan di portofolio."
          action={<button className="btn btn-primary btn-sm" onClick={openCreate}>Tambah proyek</button>} /></div>
      ) : (
        <div className="admin-project-grid">
          {data.items.map((p) => (
            <article className="admin-project-card" key={p.id}>
              <div className="admin-project-media">
                <img src={p.image_url} alt="" onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
                <span className="project-year">{p.year}</span>
                {p.featured && <span className="chip chip-featured">Unggulan</span>}
              </div>
              <div className="admin-project-body">
                <span className="project-cat">{p.category}</span>
                <h3>{p.title}</h3>
                <p><MapPin size={14} /> {p.location} · {p.client || 'Private client'}</p>
                <div className="admin-project-actions">
                  <button className="btn btn-outline btn-sm" onClick={() => openEdit(p)}><Edit size={15} /> Edit</button>
                  <button className="icon-btn icon-btn-danger" onClick={() => setDeleteTarget(p)} aria-label={`Hapus ${p.title}`}><Trash size={16} /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit proyek' : 'Tambah proyek'}
        subtitle="Data ini akan tampil pada halaman portofolio publik."
        size="lg"
        footer={(
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>Batal</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan proyek'}</button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={save}>
          {errors.form && <div className="alert-error field-full">{errors.form}</div>}
          <label className={`field field-full ${errors.title ? 'has-error' : ''}`}>
            <span>Judul proyek <b>*</b></span>
            <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Contoh: Menara Sumber Berkat" />
            {errors.title && <em>{errors.title}</em>}
          </label>
          <label className="field">
            <span>Klien</span>
            <input value={form.client} onChange={(e) => set('client', e.target.value)} placeholder="Nama klien" />
          </label>
          <label className={`field ${errors.location ? 'has-error' : ''}`}>
            <span>Lokasi <b>*</b></span>
            <input value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Kota, provinsi" />
            {errors.location && <em>{errors.location}</em>}
          </label>
          <label className="field">
            <span>Tahun</span>
            <input type="number" min="1990" max="2100" value={form.year} onChange={(e) => set('year', e.target.value)} />
          </label>
          <label className={`field ${errors.category ? 'has-error' : ''}`}>
            <span>Kategori <b>*</b></span>
            <input value={form.category} onChange={(e) => set('category', e.target.value)} list="project-categories" placeholder="Gedung Komersial" />
            <datalist id="project-categories">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
            {errors.category && <em>{errors.category}</em>}
          </label>
          <label className={`field field-full ${errors.imageUrl ? 'has-error' : ''}`}>
            <span>URL gambar</span>
            <input value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} placeholder="https://…" />
            {errors.imageUrl && <em>{errors.imageUrl}</em>}
          </label>
          <label className={`field field-full ${errors.description ? 'has-error' : ''}`}>
            <span>Deskripsi proyek <b>*</b></span>
            <textarea rows={5} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Ringkasan proyek, tantangan, dan hasil…" />
            {errors.description && <em>{errors.description}</em>}
          </label>
          <label className="field field-full">
            <span>Lingkup pekerjaan (satu per baris)</span>
            <textarea rows={4} value={form.scope} onChange={(e) => set('scope', e.target.value)} placeholder={'Struktur beton\nCurtain wall\nMEP terintegrasi'} />
          </label>
          <label className="checkbox-field">
            <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />
            <span>Tampilkan sebagai proyek unggulan di beranda</span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        loading={deleting}
        title="Hapus proyek?"
        description={`Proyek "${deleteTarget?.title}" akan dihapus dari portofolio publik.`}
      />
    </div>
  )
}
