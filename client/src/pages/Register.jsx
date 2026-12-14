import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { Spinner } from '../components/States'
import { ArrowRight, CheckCircle, Shield } from '../components/Icons'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { user, loading, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to={user.role === 'admin' ? '/admin' : '/akun'} replace />

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (submitting) return
    if (form.name.trim().length < 2) return setError('Nama minimal 2 karakter.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) return setError('Format email tidak valid.')
    if (form.password.length < 8) return setError('Password minimal 8 karakter.')
    if (form.password !== form.confirm) return setError('Konfirmasi password tidak sama.')
    setSubmitting(true)
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password })
      navigate('/akun', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <aside className="login-aside">
        <img src="/images/products/apple-cabin.jpg" alt="" className="login-aside-img" />
        <div className="login-aside-overlay" />
        <div className="login-aside-content">
          <Logo variant="light" />
          <div>
            <span className="eyebrow eyebrow-light">Akun Pelanggan</span>
            <h1>Simpan RAB,<br />pantau penawaran,<br />ambil keputusan.</h1>
            <ul className="login-points">
              <li><CheckCircle size={17} /> Estimasi RAB tersimpan di akun Anda</li>
              <li><CheckCircle size={17} /> Riwayat quotation dan status terbaru</li>
              <li><CheckCircle size={17} /> Unduh PDF penawaran kapan saja</li>
            </ul>
          </div>
          <div className="login-aside-foot">
            <Shield size={17} /> Data Anda hanya digunakan untuk kebutuhan penawaran
          </div>
        </div>
      </aside>

      <main className="login-main">
        <Link to="/" className="login-back">← Kembali ke website</Link>
        <div className="login-card">
          <div className="login-brand-mobile"><Logo /></div>
          <span className="eyebrow">Buat akun</span>
          <h2>Daftar untuk mulai menghitung</h2>
          <p className="login-sub">Gunakan akun ini untuk menyimpan RAB dan melihat quotation resmi Anda.</p>

          {error && <div className="alert-error" role="alert">{error}</div>}

          <form onSubmit={submit} noValidate>
            <label className="field">
              <span>Nama lengkap</span>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nama Anda" autoComplete="name" autoFocus />
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nama@email.com" autoComplete="email" />
            </label>
            <label className="field">
              <span>Password</span>
              <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Minimal 8 karakter" autoComplete="new-password" />
            </label>
            <label className="field">
              <span>Ulangi password</span>
              <input type="password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} placeholder="Ulangi password" autoComplete="new-password" />
            </label>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? <><Spinner size={18} /> Membuat akun…</> : <>Daftar sekarang <ArrowRight size={18} /></>}
            </button>
          </form>

          <p className="login-switch">Sudah punya akun? <Link to="/login">Masuk di sini</Link></p>
          <p className="login-privacy">Dengan mendaftar, Anda menyetujui penggunaan data untuk pembuatan estimasi dan penawaran.</p>
        </div>
      </main>
    </div>
  )
}
