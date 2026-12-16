import { Link } from 'react-router-dom'
import { ArrowUpRight, Cart } from './Icons'
import { CATEGORY_LABEL } from '../lib/format'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'

export default function ProductCard({ product }) {
  const { addItem } = useCart()
  const { show } = useToast()

  const add = (e) => {
    e.preventDefault()
    e.stopPropagation()
    addItem(product, product.min_order)
    show(`${product.name} ditambahkan ke estimasi.`)
  }

  return (
    <article className="product-card" data-reveal>
      <Link to={`/katalog/${product.slug}`} className="product-media">
        <img src={product.image_url} alt={product.name} loading="lazy"
          onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
        <span className={`chip chip-${product.category}`}>{CATEGORY_LABEL[product.category] || product.category}</span>
        {product.featured && <span className="chip chip-featured">Unggulan</span>}
        <span className="product-media-hover"><ArrowUpRight size={18} /></span>
      </Link>
      <div className="product-body">
        <span className="product-sub">{product.subcategory}</span>
        <h3><Link to={`/katalog/${product.slug}`}>{product.name}</Link></h3>
        <p className="product-desc">{product.short_desc}</p>
        <div className="product-foot">
          <div className="product-catalog-meta">
            <span>Satuan: {product.unit}{product.customizable ? ' · Dapat dikustomisasi' : ''}</span>
            <small>Detail harga &amp; estimasi tersedia di Estimator RAB setelah login.</small>
          </div>
          <button className="icon-btn icon-btn-orange" onClick={add} aria-label={`Tambah ${product.name} ke estimasi`} title="Tambah ke Estimator RAB">
            <Cart size={18} />
          </button>
        </div>
      </div>
    </article>
  )
}
