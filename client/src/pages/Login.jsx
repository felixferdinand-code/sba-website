import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { Spinner } from '../components/States'
import { ArrowRight, CheckCircle, Shield } from '../components/Icons'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to={user.role === 'admin' ? '/admin' : '/akun'} replace />

  const submit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    if (!email || !password) {
      setError('Email dan password wajib diisi.')
      return
    }
    setSubmitting(true)
    try {
      const logged = await login(email, password)
      const from = location.state?.from
      const target = from && from.startsWith('/') && !from.startsWith('/login')
        ? from
        : (logged.role === 'admin' ? '/admin' : '/akun')
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <aside className="login-aside">
        <img src="/images/products/apple-cabin.jpg"
          alt="" className="login-aside-img" />
        <div className="login-aside-overlay" />
        <div className="login-aside-content">
          <Logo variant="light" />
          <div>
            <span className="eyebrow eyebrow-light">Akun & CRM</span>
            <h1>Kelola RAB,<br />pantau penawaran,<br />dan CRM dalam satu tempat.</h1>
            <ul className="login-points">
              <li><CheckCircle size={17} /> Leads dan riwayat follow-up terpusat</li>
              <li><CheckCircle size={17} /> Katalog & harga selalu sinkron</li>
              <li><CheckCircle size={17} /> Quotation tercatat dengan snapshot harga</li>
            </ul>
          </div>
          <div className="login-aside-foot">
            <Shield size={17} /> Akses aman untuk pelanggan dan tim internal SBA
          </div>
        </div>
      </aside>

      <main className="login-main">
        <Link to="/" className="login-back">← Kembali ke website</Link>
        <div className="login-card">
          <div className="login-brand-mobile"><Logo /></div>
          <span className="eyebrow">Portal Akun</span>
          <h2>Masuk ke akun Anda</h2>
          <p className="login-sub">Gunakan akun pelanggan untuk menyimpan RAB, atau akun admin untuk mengakses CRM.</p>

          {error && <div className="alert-error" role="alert">{error}</div>}

          <form onSubmit={submit} noValidate>
            <label className="field">
              <span>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="user@sumberberkatabadi.co.id" autoComplete="username" autoFocus />
            </label>
            <label className="field">
              <span>Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password" autoComplete="current-password" />
            </label>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? <><Spinner size={18} /> Memverifikasi…</> : <>Masuk <ArrowRight size={18} /></>}
            </button>
          </form>

          <p className="login-switch">Belum punya akun? <Link to="/daftar">Daftar sebagai user</Link></p>

          <div className="login-demo">
            <strong>Akun demo</strong>
            <div className="login-demo-row">
              <div><span>User</span><code>user@sumberberkatabadi.co.id</code></div>
              <button type="button" onClick={() => { setEmail('user@sumberberkatabadi.co.id'); setPassword('User#2026'); setError('') }}>
                Isi user
              </button>
            </div>
            <div className="login-demo-row">
              <div><span>Admin</span><code>demo@sumberberkatabadi.co.id</code></div>
              <button type="button" onClick={() => { setEmail('demo@sumberberkatabadi.co.id'); setPassword('Demo#2026'); setError('') }}>
                Isi admin
              </button>
            </div>
            <p className="login-demo-pass">Password user: <code>User#2026</code> · admin: <code>Demo#2026</code></p>
          </div>

          <p className="login-privacy">Dengan masuk, Anda menyetujui kebijakan penggunaan internal dan menjaga kerahasiaan data pelanggan.</p>
        </div>
      </main>
    </div>
  )
}
