import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import ProductCustomizer from '../components/ProductCustomizer'
import { ErrorState, PageLoader } from '../components/States'
import { ArrowRight, Cart, CheckCircle, ChevronRight, Minus, Plus, Ruler, Shield, Truck } from '../components/Icons'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { CATEGORY_LABEL, idr } from '../lib/format'
import { computeCustomization } from '../lib/customization'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { addItem } = useCart()
  const { user } = useAuth()
  const { show } = useToast()
  const { data, loading, error, reload } = useFetch(() => api(`/public/products/${slug}`), [slug])
  const [qty, setQty] = useState(1)
  const [customInput, setCustomInput] = useState({})

  useEffect(() => {
    if (data?.product) {
      setQty(Math.max(1, data.product.min_order))
      const cfg = data.product.custom_config
      setCustomInput(cfg?.enabled ? { ...cfg.defaults } : {})
    }
  }, [data])

  if (loading) return <PageLoader label="Memuat detail produk…" />
  if (error) {
    return (
      <div className="container section">
        <ErrorState message={error} onRetry={reload} />
        <div className="center mt-24"><Link to="/katalog" className="btn btn-outline">Kembali ke katalog</Link></div>
      </div>
    )
  }

  const { product, related } = data
  const min = Math.max(1, product.min_order)
  const bom = product.bom || []
  const bomTotal = bom.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0), 0)
  const productPrice = Number(product.product_price) || (product.category === 'jasa' ? 0 : product.price)
  const servicePrice = Number(product.service_price) || (product.category === 'jasa' ? product.price : 0)
  const customConfig = product.custom_config?.enabled ? product.custom_config : null
  const customCalc = customConfig ? computeCustomization(customConfig, customInput) : null
  const customInvalid = !!customCalc?.errors?.length
  const displayProductPrice = customConfig && !customInvalid ? customCalc.total : productPrice
  const effectiveUnitPrice = customConfig && !customInvalid ? customCalc.total + servicePrice : product.price
  const total = effectiveUnitPrice * qty

  const changeQty = (delta) => setQty((q) => Math.max(min, q + delta))
  const addToCart = (goToEstimator = false) => {
    if (customInvalid) {
      show(customCalc.errors[0], 'error')
      return
    }
    addItem(product, qty, customConfig && customCalc ? { ...customCalc } : null)
    show(`${product.name} (${qty} ${product.unit}) ditambahkan ke estimasi.`)
    if (goToEstimator) navigate('/estimator')
  }

  return (
    <>
      <section className="product-detail-hero">
        <div className="container">
          <nav className="breadcrumbs crumb-light" aria-label="Breadcrumb">
            <Link to="/">Beranda</Link><span>/</span>
            <Link to="/katalog">Katalog</Link><span>/</span>
            <Link to={`/katalog?category=${product.category}`}>{CATEGORY_LABEL[product.category]}</Link><span>/</span>
            <b>{product.name}</b>
          </nav>
          <div className="product-detail-top">
            <div className="product-detail-image">
              <img src={product.image_url} alt={product.name} onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
              <span className={`chip chip-${product.category}`}>{CATEGORY_LABEL[product.category]}</span>
            </div>
            <div className="product-detail-info">
              <span className="product-sub">{product.subcategory} · SKU {product.sku}</span>
              <h1>{product.name}</h1>
              <p className="product-detail-short">{product.short_desc}</p>
              {user ? (
                <>
                  <div className="product-detail-price">
                    <strong>{idr(displayProductPrice)}</strong>
                    <span>/ {product.unit} (produk)</span>
                  </div>
                  {servicePrice > 0 && <p className="min-order">Harga jasa {idr(servicePrice)} / {product.unit} · minimum {product.min_order} {product.unit}</p>}
                  {servicePrice === 0 && <p className="min-order">Minimum pemesanan {product.min_order} {product.unit}{customConfig ? ' · harga mengikuti konfigurasi kustom' : ''}</p>}

                  {customConfig && (
                    <ProductCustomizer config={customConfig} value={customInput} onChange={setCustomInput} />
                  )}

                  <div className="qty-block">
                    <span className="field-label">Jumlah ({product.unit})</span>
                    <div className="qty-control">
                      <button onClick={() => changeQty(-1)} disabled={qty <= min} aria-label="Kurangi jumlah"><Minus size={16} /></button>
                      <input type="number" min={min} value={qty} onChange={(e) => setQty(Math.max(min, Number(e.target.value) || min))} aria-label="Jumlah" />
                      <button onClick={() => changeQty(1)} aria-label="Tambah jumlah"><Plus size={16} /></button>
                    </div>
                    <div className="qty-total">Subtotal estimasi: <strong>{idr(total)}</strong></div>
                  </div>

                  <div className="detail-actions">
                    <button className="btn btn-primary btn-lg" onClick={() => addToCart(false)} disabled={customInvalid}><Cart size={18} /> Tambah ke Estimator</button>
                    <button className="btn btn-outline btn-lg" onClick={() => addToCart(true)} disabled={customInvalid}>Buat penawaran <ArrowRight size={17} /></button>
                  </div>
                </>
              ) : (
                <div className="detail-login-cta">
                  <p>Informasi harga dan minimum order tersedia di Estimator RAB. Masuk atau daftar terlebih dahulu untuk menghitung estimasi.</p>
                  <div className="detail-actions">
                    <Link to="/login" state={{ from: `/katalog/${product.slug}` }} className="btn btn-primary btn-lg">Masuk untuk melihat estimasi <ArrowRight size={17} /></Link>
                    <Link to="/katalog" className="btn btn-outline btn-lg">Kembali ke katalog</Link>
                  </div>
                </div>
              )}

              <div className="detail-trust">
                <span><Shield size={18} /> Produk bersertifikat</span>
                <span><Truck size={18} /> Pengiriman terjadwal</span>
                <span><Ruler size={18} /> Spesifikasi terverifikasi</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="product-info-grid">
            <div className="product-description">
              <h2>Deskripsi produk</h2>
              <p>{product.description}</p>
              {user && (
                <div className="note-box">
                  <CheckCircle size={18} />
                  <div>
                    <strong>Harga produk dan jasa</strong>
                    <p>Harga produk dan harga jasa dihitung terpisah per satuan. Nilai final pada quotation mengikuti harga saat transaksi dibuat dan tersimpan sebagai snapshot permanen.</p>
                  </div>
                </div>
              )}
            </div>
            <div className="spec-card">
              <h2>Spesifikasi</h2>
              <dl className="spec-list">
                {product.specs.map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
                <div><dt>Kategori</dt><dd>{CATEGORY_LABEL[product.category]}</dd></div>
                <div><dt>Satuan</dt><dd>{product.unit}</dd></div>
              </dl>
            </div>
          </div>

          {user && bom.length > 0 && (
            <div className="bom-block" data-reveal>
              <div className="bom-head">
                <div>
                  <span className="eyebrow">Rincian harga bahan</span>
                  <h2>Dari material mentah sampai siap pakai.</h2>
                </div>
                <p>
                  Estimasi biaya komponen yang dipakai untuk memproduksi
                  {' '}{product.name} hingga siap dikirim. Angka bersifat indikatif
                  dan dapat berubah mengikuti harga pasar material.
                </p>
              </div>

              <div className="bom-table-wrap">
                <table className="bom-table">
                  <thead>
                    <tr>
                      <th>Komponen / bahan</th>
                      <th className="num">Qty</th>
                      <th>Satuan</th>
                      <th className="num">Harga satuan</th>
                      <th className="num">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bom.map((item, index) => (
                      <tr key={`${item.name}-${index}`}>
                        <td>{item.name}</td>
                        <td className="num" data-label="Qty">{Number(item.qty).toLocaleString('id-ID')}</td>
                        <td data-label="Satuan">{item.unit}</td>
                        <td className="num" data-label="Harga satuan">{idr(item.unitPrice)}</td>
                        <td className="num" data-label="Subtotal">{idr(item.qty * item.unitPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bom-summary">
                <div>
                  <span>Total biaya bahan & produksi</span>
                  <strong>{idr(bomTotal)}</strong>
                </div>
                <div>
                  <span>Harga jual produk</span>
                  <strong>{idr(product.price)}</strong>
                </div>
              </div>
              <p className="bom-note">
                Rincian ini merupakan estimasi komponen produksi dan tidak menjadi
                dasar penagihan terpisah. Harga final mengikuti quotation resmi.
              </p>
            </div>
          )}
        </div>
      </section>

      {related?.length > 0 && (
        <section className="section section-soft">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Rekomendasi</span>
                <h2>Produk terkait</h2>
              </div>
              <Link to={`/katalog?category=${product.category}`} className="btn btn-outline">Lihat kategori <ChevronRight size={16} /></Link>
            </div>
            <div className="products-grid">
              {related.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
