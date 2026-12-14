import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import ProductCard from '../components/ProductCard'
import { EmptyState, ErrorState, ProductSkeleton } from '../components/States'
import { Search, Sliders, Close, Box } from '../components/Icons'
import { api } from '../lib/api'
import { useDebounced, useFetch } from '../lib/hooks'
import { CATEGORY_LABEL } from '../lib/format'

const CATEGORIES = [
  { value: '', label: 'Semua Kategori' },
  { value: 'material', label: 'Material Bangunan' },
  { value: 'prefabrikasi', label: 'Produk Prefabrikasi' },
  { value: 'jasa', label: 'Jasa Konstruksi' },
]

const PRICE_RANGES = [
  { value: '', label: 'Semua harga' },
  { value: '0-500000', label: 'Di bawah Rp 500 rb' },
  { value: '500000-5000000', label: 'Rp 500 rb – Rp 5 jt' },
  { value: '5000000-100000000', label: 'Rp 5 jt – Rp 100 jt' },
  { value: '100000000-', label: 'Di atas Rp 100 jt' },
]

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const [search, setSearch] = useState(params.get('q') || '')
  const debouncedSearch = useDebounced(search)
  const [subcategory, setSubcategory] = useState('')
  const [sort, setSort] = useState('featured')
  const [price, setPrice] = useState('')

  useEffect(() => {
    const current = params.get('q') || ''
    if (current !== debouncedSearch) {
      const next = new URLSearchParams(params)
      if (debouncedSearch) next.set('q', debouncedSearch)
      else next.delete('q')
      setParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  useEffect(() => { setSubcategory('') }, [category])

  const [min, max] = price ? price.split('-') : ['', '']

  const { data, loading, error, reload } = useFetch(() => {
    const q = new URLSearchParams()
    if (debouncedSearch) q.set('search', debouncedSearch)
    if (category) q.set('category', category)
    if (subcategory) q.set('subcategory', subcategory)
    if (sort) q.set('sort', sort)
    if (min) q.set('min', min)
    if (max) q.set('max', max)
    return api(`/public/products?${q.toString()}`)
  }, [debouncedSearch, category, subcategory, sort, price])

  const subcategories = useMemo(() => {
    if (!data?.subcategories) return []
    return data.subcategories.filter((s) => !category || s.category === category)
  }, [data, category])

  const setCategory = (value) => {
    const next = new URLSearchParams(params)
    if (value) next.set('category', value)
    else next.delete('category')
    setParams(next)
  }

  const resetFilters = () => {
    setSearch('')
    setSubcategory('')
    setSort('featured')
    setPrice('')
    setParams({})
  }

  const hasFilters = search || category || subcategory || price || sort !== 'featured'

  return (
    <>
      <PageHeader
        eyebrow="Katalog"
        title="Material, prefabrikasi, dan jasa dalam satu katalog."
        description="Telusuri spesifikasi dan harga yang dapat langsung dimasukkan ke estimasi RAB Anda."
        crumbs={[{ label: 'Katalog' }]}
      >
        <div className="catalog-search">
          <Search size={20} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari material, produk prefabrikasi, atau jasa…"
            aria-label="Cari katalog"
          />
          {search && <button onClick={() => setSearch('')} aria-label="Hapus pencarian"><Close size={17} /></button>}
        </div>
      </PageHeader>

      <section className="section catalog-section">
        <div className="container">
          <div className="catalog-tabs">
            {CATEGORIES.map((c) => (
              <button key={c.value} className={`filter-tab ${category === c.value ? 'is-active' : ''}`}
                onClick={() => setCategory(c.value)}>
                {c.label}
              </button>
            ))}
          </div>

          <div className="catalog-toolbar">
            <div className="catalog-toolbar-left">
              <span className="result-count">
                {loading ? 'Memuat…' : <><strong>{data?.items?.length ?? 0}</strong> produk ditemukan</>}
              </span>
              {hasFilters && (
                <button className="reset-link" onClick={resetFilters}><Close size={14} /> Reset filter</button>
              )}
            </div>
            <div className="catalog-controls">
              <label className="select-field compact">
                <Sliders size={16} />
                <select value={subcategory} onChange={(e) => setSubcategory(e.target.value)} aria-label="Filter subkategori">
                  <option value="">Semua subkategori</option>
                  {subcategories.map((s) => <option key={s.subcategory} value={s.subcategory}>{s.subcategory}</option>)}
                </select>
              </label>
              <label className="select-field compact">
                <select value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Filter rentang harga">
                  {PRICE_RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </label>
              <label className="select-field compact">
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan produk">
                  <option value="featured">Unggulan</option>
                  <option value="newest">Terbaru</option>
                  <option value="price_asc">Harga terendah</option>
                  <option value="price_desc">Harga tertinggi</option>
                  <option value="name">Nama A–Z</option>
                </select>
              </label>
            </div>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : loading ? (
            <div className="products-grid">{Array.from({ length: 6 }).map((_, i) => <ProductSkeleton key={i} />)}</div>
          ) : data?.items?.length === 0 ? (
            <EmptyState
              icon={<Box size={28} />}
              title="Produk tidak ditemukan"
              description="Coba ubah kata kunci, kategori, atau filter harga Anda."
              action={<button className="btn btn-outline btn-sm" onClick={resetFilters}>Reset filter</button>}
            />
          ) : (
            <div className="products-grid">
              {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {category && !loading && <p className="catalog-hint">Menampilkan kategori <b>{CATEGORY_LABEL[category]}</b>. Gunakan filter di atas untuk mempersempit hasil.</p>}
        </div>
      </section>
    </>
  )
}
