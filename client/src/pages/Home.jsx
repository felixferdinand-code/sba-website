import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { idr } from '../lib/format'
import { ErrorState } from '../components/States'
import { ArrowRight, ArrowUpRight, CheckCircle, FileText, Shield, Sparkle } from '../components/Icons'

const COLLECTION = [
  {
    name: 'Apple Cabin',
    category: 'Kabin prefab 12 m²',
    to: '/katalog/rumah-prefab-type-36',
    image: '/images/products/apple-cabin-exterior.jpg',
    alt: 'Apple Cabin, rumah prefabrikasi modular dengan fasad kayu',
  },
  {
    name: 'Meeting Pod',
    category: 'Ruang akustik 4 orang',
    to: '/katalog/modul-ksi-portable-20ft',
    image: '/images/products/meeting-pod.jpg',
    alt: 'Interior Meeting Pod dengan meja kerja dan panel akustik',
  },
  {
    name: 'Sleeping Pod',
    category: 'Pod tidur 2,4 m²',
    to: '/katalog/sleeping-pod-modular',
    image: '/images/products/sleeping-pod.jpg',
    alt: 'Sleeping Pod modular dengan tempat tidur built-in',
  },
  {
    name: 'Bathroom Pod',
    category: 'Pod sanitasi 2,57 m²',
    to: '/katalog/toilet-portable-premium',
    image: '/images/products/bathroom-pod.jpg',
    alt: 'Bathroom Pod dengan fasad ribbed hitam dan wastafel',
  },
]

const SERVICES = [
  {
    to: '/katalog?category=material',
    title: 'Material Bangunan',
    desc: 'Semen, baja, finishing, hingga MEP—dikurasi dari pemasok bersertifikat dengan harga yang dapat diverifikasi.',
  },
  {
    to: '/katalog?category=prefabrikasi',
    title: 'Prefabrikasi & Modular',
    desc: 'Apple Cabin, pod, dan ruang modular yang diproduksi presisi di pabrik untuk waktu pengerjaan yang lebih singkat.',
  },
  {
    to: '/katalog?category=jasa',
    title: 'Konstruksi & Renovasi',
    desc: 'Pembangunan skala kecil–menengah, renovasi, reparasi bangunan, hingga manajemen proyek dengan satu titik koordinasi.',
  },
  {
    to: '/kontak',
    title: 'Pengadaan Sekolah (SIPLAH)',
    desc: 'Pengadaan dan renovasi proyek sekolah melalui SIPLAH, ditangani dari perencanaan, RAB, pelaksanaan, hingga serah terima.',
  },
]

export default function Home() {
  const { data, loading, error, reload } = useFetch(() => api('/public/home'), [])
  const stats = data?.stats
  const projects = data?.featuredProjects || []

  return (
    <div className="hs-site">
      <section className="hs-hero">
        <img className="hs-hero-bg" src="/images/products/apple-cabin.jpg" alt="" aria-hidden="true" />
        <div className="hs-hero-overlay" aria-hidden="true" />
        <div className="container hs-hero-inner">
          <span className="hs-eyebrow">Integrated Construction Partner</span>
          <h1>Kami membangun ruang{' '}<span className="hs-hero-line"><em>yang meningkatkan hidup.</em></span></h1>
          <p className="hs-hero-lead">
            Material, prefabrikasi, dan jasa konstruksi dalam satu ekosistem.
            Dirancang presisi, dibangun untuk bertahan.
          </p>
          <div className="hs-hero-actions">
            <Link to="/kontak" className="hs-btn hs-btn-solid">Mulai konsultasi <ArrowRight size={17} /></Link>
            <Link to="/portofolio" className="hs-btn hs-btn-ghost">Jelajahi karya <ArrowUpRight size={17} /></Link>
          </div>
        </div>
        <div className="container hs-hero-foot">
          <div className="hs-hero-foot-items">
            <span>Jakarta</span><span>Bandung</span><span>Surabaya</span>
          </div>
          <span className="hs-hero-est">Est. 2012</span>
          <span className="hs-scroll">Gulir untuk menjelajah <i aria-hidden="true" /></span>
        </div>
      </section>

      <section className="hs-section hs-intro" id="tentang">
        <div className="container hs-intro-grid" data-reveal>
          <div className="hs-intro-copy">
            <span className="hs-kicker">Filosofi kami</span>
            <h2>Presisi pabrik.<br /><em>Kehangatan ruang.</em></h2>
            <p>
              Kami percaya bangunan terbaik lahir dari pertemuan antara ketepatan
              rekayasa dan kepekaan terhadap cara orang tinggal di dalamnya.
            </p>
            <p>
              Itulah sebabnya setiap proyek dimulai dari pemahaman kebutuhan, lalu
              diterjemahkan menjadi material, struktur, dan detail yang dapat
              dipertanggungjawabkan.
            </p>
            <Link to="/profil" className="hs-link">Kenali perusahaan <ArrowUpRight size={16} /></Link>
          </div>
          <figure className="hs-intro-media">
            <img src="/images/products/apple-cabin.jpg" alt="Apple Cabin di lereng bukit" />
            <figcaption>
              <span>Modular living · 2026</span>
              <strong>Apple Cabin</strong>
            </figcaption>
          </figure>
        </div>
        <div className="container hs-stat-row">
          <div><strong>{loading ? '—' : stats?.projects ?? 0}<span>+</span></strong><span>Proyek unggulan</span></div>
          <div><strong>{loading ? '—' : stats?.products ?? 0}<span>+</span></strong><span>Produk & jasa aktif</span></div>
          <div><strong>12<span> thn</span></strong><span>Pengalaman tim</span></div>
          <div><strong>3</strong><span>Kota layanan</span></div>
        </div>
      </section>

      <section className="hs-section hs-collection" id="koleksi">
        <div className="container">
          <div className="hs-section-head" data-reveal>
            <div className="hs-section-head-copy">
              <span className="hs-kicker">Koleksi modular</span>
              <h2>Dibuat di pabrik.<br /><em>Dirakit di lokasi.</em></h2>
            </div>
            <div className="hs-section-head-side">
              <p>Ruang yang lebih cepat hadir, dengan mutu yang konsisten dan detail yang tetap personal.</p>
              <Link to="/katalog?category=prefabrikasi" className="hs-link">Lihat semua produk <ArrowUpRight size={16} /></Link>
            </div>
          </div>
          <div className="hs-collection-grid" data-reveal>
            {COLLECTION.map((item, i) => (
              <Link to={item.to} className={`hs-collection-card hs-card-${i + 1}`} key={item.name}>
                <div className="hs-card-media">
                  <img src={item.image} alt={item.alt} loading={i > 1 ? 'lazy' : 'eager'} />
                  <span className="hs-card-index">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <div className="hs-card-caption">
                  <div>
                    <span>{item.category}</span>
                    <h3>{item.name}</h3>
                  </div>
                  <span className="hs-card-arrow"><ArrowUpRight size={18} /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="hs-services" id="layanan">
        <div className="container">
          <div className="hs-section-head" data-reveal>
            <div className="hs-section-head-copy">
              <span className="hs-kicker">Layanan</span>
              <h2>Satu mitra.<br /><em>Seluruh lingkup.</em></h2>
            </div>
            <div className="hs-section-head-side">
              <p>Dari pengadaan material hingga serah terima, semuanya terkoordinasi dalam satu sistem yang transparan.</p>
            </div>
          </div>
          <div className="hs-service-list" data-reveal>
            {SERVICES.map((service, i) => (
              <Link to={service.to} className="hs-service-row" key={service.title}>
                <span className="hs-service-num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{service.title}</h3>
                <p>{service.desc}</p>
                <span className="hs-service-arrow"><ArrowUpRight size={20} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="hs-dark hs-projects" id="proyek">
        <div className="container">
          <div className="hs-section-head" data-reveal>
            <div className="hs-section-head-copy">
              <span className="hs-kicker hs-kicker-light">Portofolio pilihan</span>
              <h2>Bukti kerja,<br /><em>bukan sekadar janji.</em></h2>
            </div>
            <div className="hs-section-head-side">
              <p>Setiap proyek adalah kombinasi antara perencanaan yang matang dan eksekusi yang disiplin.</p>
              <Link to="/portofolio" className="hs-link hs-link-light">Semua proyek <ArrowRight size={16} /></Link>
            </div>
          </div>
          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : (
            <div className="hs-project-grid" data-reveal>
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <div className="hs-project-skeleton" key={i}><span className="skeleton" /></div>)
                : projects.slice(0, 4).map((project, i) => (
                  <Link to={`/portofolio/${project.slug}`} className={`hs-project hs-project-${i + 1}`} key={project.id}>
                    <img src={project.image_url} alt={project.title} loading="lazy"
                      onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
                    <div className="hs-project-info">
                      <span>{project.category} · {project.year}</span>
                      <h3>{project.title}</h3>
                      <p>{project.location}</p>
                    </div>
                  </Link>
                ))}
            </div>
          )}
        </div>
      </section>

      <section className="hs-section hs-estimator" id="estimator">
        <div className="container hs-estimator-grid" data-reveal>
          <div className="hs-estimator-copy">
            <span className="hs-kicker">Estimator RAB</span>
            <h2>Hitung kebutuhan.<br /><em>Lihat totalnya.</em></h2>
            <p>
              Pilih material atau jasa, atur kuantitas, dan dapatkan estimasi
              berdasarkan harga terbaru dari katalog. Total dihitung apa adanya,
              tanpa biaya tersembunyi.
            </p>
            <ul className="hs-check-list">
              <li><CheckCircle size={17} /> Harga diambil langsung dari database katalog</li>
              <li><CheckCircle size={17} /> Quotation bernomor unik dan siap diunduh PDF</li>
              <li><CheckCircle size={17} /> Otomatis masuk ke pipeline CRM tim sales</li>
            </ul>
            <div className="hs-estimator-actions">
              <Link to="/estimator" className="hs-btn hs-btn-dark">Mulai hitung RAB <ArrowRight size={17} /></Link>
              <Link to="/katalog" className="hs-link">Lihat katalog <ArrowUpRight size={16} /></Link>
            </div>
          </div>
          <div className="hs-quote-card" aria-hidden="true">
            <div className="hs-quote-head">
              <span><FileText size={17} /> RAB Otomatis</span>
              <span className="hs-quote-live">LIVE</span>
            </div>
            <div className="hs-quote-row"><span>Apple Cabin 12 m²</span><b>1 × {idr(165000000)}</b></div>
            <div className="hs-quote-row"><span>Meeting Pod</span><b>2 × {idr(56000000)}</b></div>
            <div className="hs-quote-row"><span>Sleeping Pod</span><b>1 × {idr(38000000)}</b></div>
            <div className="hs-quote-total"><span>Total estimasi</span><strong>{idr(315000000)}</strong></div>
            <p className="hs-quote-note"><Sparkle size={13} /> Tidak termasuk ongkos kirim · PPN 11% ditambahkan pada quotation</p>
          </div>
        </div>
      </section>

      <section className="hs-cta" id="mulai">
        <img className="hs-cta-bg" src="/images/products/apple-cabin.jpg" alt="" aria-hidden="true" />
        <div className="hs-cta-overlay" aria-hidden="true" />
        <div className="container hs-cta-inner" data-reveal>
          <span className="hs-kicker hs-kicker-light">Mulai proyek Anda</span>
          <h2>Siap membangun sesuatu<br /><em>yang bertahan?</em></h2>
          <p>Ceritakan kebutuhan Anda. Tim kami akan membantu menyusun rencana, estimasi biaya, dan langkah berikutnya.</p>
          <div className="hs-cta-actions">
            <Link to="/kontak" className="hs-btn hs-btn-solid">Jadwalkan konsultasi <ArrowRight size={17} /></Link>
            <Link to="/estimator" className="hs-btn hs-btn-ghost">Hitung estimasi <ArrowUpRight size={17} /></Link>
          </div>
          <div className="hs-cta-trust"><Shield size={15} /> Konsultasi awal tanpa biaya · Data Anda dijaga kerahasiaannya</div>
        </div>
      </section>
    </div>
  )
}

