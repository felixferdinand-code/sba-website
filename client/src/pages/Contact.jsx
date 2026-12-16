import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { Spinner } from '../components/States'
import { Building, CheckCircle, Clock, Mail, MapPin, Phone, Send, WhatsApp, ArrowRight } from '../components/Icons'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'

const INITIAL = { name: '', phone: '', email: '', company: '', productInterest: '', message: '' }

export default function Contact() {
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)
  const { show } = useToast()

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (submitting) return
    const err = {}
    if (form.name.trim().length < 2) err.name = 'Nama minimal 2 karakter.'
    const digits = form.phone.replace(/[\s\-().+]/g, '')
    if (!/^\d{8,15}$/.test(digits)) err.phone = 'Nomor WhatsApp tidak valid (8–15 digit).'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) err.email = 'Format email tidak valid.'
    if (form.message.trim().length < 10) err.message = 'Ceritakan kebutuhan Anda minimal 10 karakter.'
    setErrors(err)
    if (Object.keys(err).length) return

    setSubmitting(true)
    try {
      const result = await api('/public/leads', {
        method: 'POST',
        body: { ...form, source: 'Kontak Website' },
      })
      setSuccess(result)
      setForm(INITIAL)
      show('Pesan Anda berhasil terkirim.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e2) {
      setErrors({ form: e2.message })
      show(e2.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Kontak & Konsultasi"
        title="Ceritakan rencana Anda, kami bantu susun langkahnya."
        description="Isi formulir di bawah ini. Tim kami akan menghubungi Anda dalam 1×24 jam kerja untuk memahami kebutuhan dan menjadwalkan konsultasi."
        crumbs={[{ label: 'Kontak' }]}
      />

      <section className="section">
        <div className="container contact-layout">
          <div className="contact-main">
            {success ? (
              <div className="success-card">
                <span className="success-icon"><CheckCircle size={30} /></span>
                <h2>Pesan Anda sudah kami terima.</h2>
                <p>Terima kasih, <b>{success.code ? 'permintaan Anda' : ''}</b> telah tercatat dengan kode lead <b>{success.code}</b>. Tim kami akan menghubungi Anda melalui WhatsApp atau email dalam 1×24 jam kerja.</p>
                <div className="success-actions">
                  <Link to="/katalog" className="btn btn-primary">Jelajahi katalog <ArrowRight size={16} /></Link>
                  <button className="btn btn-outline" onClick={() => setSuccess(null)}>Kirim pesan lain</button>
                </div>
              </div>
            ) : (
              <form className="contact-form panel" onSubmit={submit} noValidate>
                <div className="panel-head">
                  <div>
                    <h2>Formulir konsultasi</h2>
                    <p>Semua informasi Anda dijaga kerahasiaannya dan tidak dipublikasikan.</p>
                  </div>
                </div>
                {errors.form && <div className="alert-error">{errors.form}</div>}
                <div className="form-grid">
                  <label className={`field ${errors.name ? 'has-error' : ''}`}>
                    <span>Nama lengkap <b>*</b></span>
                    <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nama Anda" autoComplete="name" />
                    {errors.name && <em>{errors.name}</em>}
                  </label>
                  <label className={`field ${errors.phone ? 'has-error' : ''}`}>
                    <span>Nomor WhatsApp <b>*</b></span>
                    <input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="08xxxxxxxxxx" inputMode="tel" autoComplete="tel" />
                    {errors.phone && <em>{errors.phone}</em>}
                  </label>
                  <label className={`field ${errors.email ? 'has-error' : ''}`}>
                    <span>Email</span>
                    <input value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nama@email.com" type="email" autoComplete="email" />
                    {errors.email && <em>{errors.email}</em>}
                  </label>
                  <label className="field">
                    <span>Perusahaan</span>
                    <input value={form.company} onChange={(e) => set('company', e.target.value)} placeholder="Nama perusahaan (opsional)" autoComplete="organization" />
                  </label>
                  <label className="field field-full">
                    <span>Layanan yang diminati</span>
                    <select value={form.productInterest} onChange={(e) => set('productInterest', e.target.value)}>
                      <option value="">Pilih layanan (opsional)</option>
                      <option>Material Bangunan</option>
                      <option>Produk Prefabrikasi</option>
                      <option>Jasa Konstruksi</option>
                      <option>Desain & Perencanaan</option>
                      <option>Renovasi & Fit-Out</option>
                      <option>Lainnya</option>
                    </select>
                  </label>
                  <label className={`field field-full ${errors.message ? 'has-error' : ''}`}>
                    <span>Kebutuhan Anda <b>*</b></span>
                    <textarea value={form.message} onChange={(e) => set('message', e.target.value)} rows={6}
                      placeholder="Ceritakan jenis proyek, lokasi, perkiraan luas, target waktu, atau pertanyaan Anda…" />
                    {errors.message && <em>{errors.message}</em>}
                  </label>
                </div>
                <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                  {submitting ? <><Spinner size={18} /> Mengirim…</> : <><Send size={18} /> Kirim pesan</>}
                </button>
                <p className="privacy-note">Dengan mengirim formulir ini, Anda menyetujui data digunakan untuk keperluan tindak lanjut konsultasi.</p>
              </form>
            )}
          </div>

          <aside className="contact-side">
            <div className="contact-info-card">
              <h3>Hubungi langsung</h3>
              <p className="contact-info-sub">Pilih kanal yang paling nyaman untuk terhubung dengan tim CV. Sumber Berkat Abadi.</p>
              <div className="contact-line-list">
                <div className="contact-line contact-line--name">
                  <span className="contact-line-icon"><Building size={19} /></span>
                  <div><span>Nama</span><strong>CV. Sumber Berkat Abadi</strong></div>
                </div>
                <a href="https://wa.me/6282147228343" target="_blank" rel="noreferrer" className="contact-line contact-line--wa">
                  <span className="contact-line-icon"><WhatsApp size={19} /></span>
                  <div><span>WhatsApp</span><strong>0821 4722 8343</strong></div>
                  <ArrowRight size={15} className="contact-line-arrow" />
                </a>
                <a href="tel:+6282147228343" className="contact-line contact-line--phone">
                  <span className="contact-line-icon"><Phone size={19} /></span>
                  <div><span>No. Telp</span><strong>082147228343</strong></div>
                  <ArrowRight size={15} className="contact-line-arrow" />
                </a>
                <a href="mailto:cv.sumba.bali2018@gmail.com" className="contact-line contact-line--mail">
                  <span className="contact-line-icon"><Mail size={19} /></span>
                  <div><span>Email</span><strong>cv.sumba.bali2018@gmail.com</strong></div>
                  <ArrowRight size={15} className="contact-line-arrow" />
                </a>
              </div>
              <div className="contact-line-list contact-line-list--info">
                <div className="contact-line contact-line--address">
                  <span className="contact-line-icon"><MapPin size={19} /></span>
                  <div><span>Alamat</span><strong>Jl. Surya Bhuana IC Gg.II No.2, Kerobokan Kaja, Kuta Utara Badung</strong></div>
                </div>
                <div className="contact-line contact-line--clock">
                  <span className="contact-line-icon"><Clock size={19} /></span>
                  <div><span>Jam operasional</span><strong>Senin–Jumat, 08.30–17.30 WITA</strong></div>
                </div>
              </div>
            </div>
            <div className="contact-promo">
              <h3>Butuh angka cepat?</h3>
              <p>Gunakan Estimator RAB untuk mendapatkan gambaran biaya dan penawaran resmi secara instan.</p>
              <Link to="/estimator" className="btn btn-primary btn-block">Buka Estimator RAB <ArrowRight size={16} /></Link>
            </div>
            <div className="contact-promo dark">
              <h3>Sudah punya quotation?</h3>
              <p>Gunakan nomor penawaran dan tautan yang kami kirim untuk membuka kembali dokumen Anda.</p>
              <p className="contact-small">Quotation tersimpan di akun Anda dan hanya dapat dibuka setelah login melalui menu <code>Akun</code>.</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
