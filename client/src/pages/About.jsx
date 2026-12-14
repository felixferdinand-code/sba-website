import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import {
  ArrowRight, Award, Building, CheckCircle, Factory, Shield, Target, Users, Wrench,
} from '../components/Icons'

const VALUES = [
  { icon: <Shield size={22} />, title: 'Integritas', desc: 'Kami menyampaikan kondisi proyek apa adanya, termasuk risiko dan batasan biaya.' },
  { icon: <Target size={22} />, title: 'Presisi', desc: 'Perencanaan berbasis data dan pengukuran yang akurat untuk mengurangi pemborosan.' },
  { icon: <Users size={22} />, title: 'Kolaborasi', desc: 'Klien, konsultan, dan pelaksana bekerja dalam satu alur komunikasi yang jelas.' },
  { icon: <Award size={22} />, title: 'Keberlanjutan', desc: 'Material dan metode dipilih dengan mempertimbangkan dampak jangka panjang.' },
]

const MILESTONES = [
  { year: '2014', title: 'Berdiri sebagai penyedia material', desc: 'Awal perjalanan dari distribusi material struktural untuk proyek residensial di Jabodetabek.' },
  { year: '2017', title: 'Ekspansi ke jasa konstruksi', desc: 'Membentuk divisi konstruksi dan menyelesaikan proyek komersial pertama di Jakarta.' },
  { year: '2020', title: 'Fasilitas prefabrikasi', desc: 'Mengoperasikan fasilitas produksi modular untuk rumah dan bangunan industri.' },
  { year: '2023', title: 'Integrasi digital', desc: 'Meluncurkan katalog terintegrasi dan estimator RAB untuk mempercepat proses penawaran.' },
  { year: '2026', title: 'SBA Integrated', desc: 'Menjadi mitra konstruksi terintegrasi dengan layanan material, prefabrikasi, dan jasa dalam satu platform.' },
]

export default function About() {
  return (
    <>
      <PageHeader
        eyebrow="Company Profile"
        title="Membangun dengan standar, bertumbuh dengan kepercayaan."
        description="SBA adalah mitra konstruksi terintegrasi yang menghubungkan material, prefabrikasi, dan jasa pelaksanaan dalam satu sistem kerja yang transparan."
        crumbs={[{ label: 'Profil Perusahaan' }]}
      >
        <div className="page-hero-stats">
          <div><strong>12+</strong><span>Tahun pengalaman</span></div>
          <div><strong>150+</strong><span>Proyek ditangani</span></div>
          <div><strong>3</strong><span>Lini layanan terintegrasi</span></div>
          <div><strong>98%</strong><span>Ketepatan jadwal</span></div>
        </div>
      </PageHeader>

      <section className="section">
        <div className="container about-intro">
          <div className="about-intro-media" data-reveal>
            <img src="https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1100&q=80"
              alt="Bangunan modern hasil pengerjaan SBA" />
            <div className="about-media-card">
              <span className="about-media-icon"><Building size={22} /></span>
              <div>
                <strong>Integrated delivery</strong>
                <span>Satu kontrak, satu koordinasi, satu standar mutu.</span>
              </div>
            </div>
          </div>
          <div className="about-intro-copy">
            <span className="eyebrow">Tentang Kami</span>
            <h2>Kami menyatukan rantai pasok konstruksi yang biasanya terpisah.</h2>
            <p>
              Selama bertahun-tahun, pemilik proyek harus berkoordinasi dengan banyak pihak: pemasok material,
              fabrikator, kontraktor, dan konsultan. Perbedaan standar dan komunikasi yang terputus sering
              berujung pada pembengkakan biaya serta keterlambatan.
            </p>
            <p>
              CV Sumber Berkat Abadi hadir sebagai satu titik koordinasi. Kami mengelola katalog material, produksi
              prefabrikasi, dan pelaksanaan konstruksi dengan data yang sama. Setiap harga, spesifikasi, dan
              komitmen waktu dapat ditelusuri—termasuk pengadaan dan renovasi sekolah melalui SIPLAH.
            </p>
            <div className="about-points">
              <div><CheckCircle size={18} /><span>Katalog dengan harga dan spesifikasi terverifikasi</span></div>
              <div><CheckCircle size={18} /><span>Estimasi RAB otomatis dan penawaran resmi bernomor</span></div>
              <div><CheckCircle size={18} /><span>Pengadaan & renovasi sekolah melalui SIPLAH</span></div>
              <div><CheckCircle size={18} /><span>Tim pelaksana bersertifikat dan laporan progres berkala</span></div>
            </div>
            <Link to="/kontak" className="btn btn-primary">Diskusikan kebutuhan Anda <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container">
          <div className="vision-grid">
            <div className="vision-card">
              <span className="eyebrow eyebrow-light">Visi</span>
              <h2>Menjadi mitra konstruksi terintegrasi paling dipercaya di Indonesia.</h2>
              <p>Kami ingin setiap proyek — dari rumah tinggal hingga fasilitas industri — dapat direncanakan dan dilaksanakan dengan mutu yang dapat diprediksi.</p>
            </div>
            <div className="mission-card">
              <span className="eyebrow">Misi</span>
              <ul>
                <li><CheckCircle size={18} /> Menyediakan material dan solusi prefabrikasi dengan standar mutu yang konsisten.</li>
                <li><CheckCircle size={18} /> Menghadirkan transparansi biaya melalui sistem estimasi dan penawaran yang terukur.</li>
                <li><CheckCircle size={18} /> Membangun tim profesional yang berintegritas dan responsif.</li>
                <li><CheckCircle size={18} /> Menerapkan praktik konstruksi yang aman dan berkelanjutan.</li>
              </ul>
            </div>
          </div>
          <div className="values-grid">
            {VALUES.map((v) => (
              <div className="value-card" key={v.title} data-reveal>
                <span className="value-icon">{v.icon}</span>
                <h3>{v.title}</h3>
                <p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Perjalanan Kami</span>
              <h2>Fondasi yang dibangun<br />bertahap.</h2>
            </div>
            <p>Setiap tahap pertumbuhan kami berangkat dari kebutuhan nyata proyek dan kepercayaan klien.</p>
          </div>
          <div className="timeline">
            {MILESTONES.map((m) => (
              <div className="timeline-item" key={m.year} data-reveal>
                <span className="timeline-year">{m.year}</span>
                <div className="timeline-dot" />
                <div className="timeline-body">
                  <h3>{m.title}</h3>
                  <p>{m.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Kapabilitas</span>
              <h2>Satu tim, tiga<br />kompetensi inti.</h2>
            </div>
          </div>
          <div className="capability-grid">
            <div className="capability-card">
              <span className="service-icon"><Building size={24} /></span>
              <h3>Supply & material</h3>
              <p>Pengadaan material struktural dan finishing dengan kontrol kualitas dan jadwal pengiriman.</p>
              <Link to="/katalog?category=material">Lihat material <ArrowRight size={15} /></Link>
            </div>
            <div className="capability-card">
              <span className="service-icon"><Factory size={24} /></span>
              <h3>Prefabrikasi</h3>
              <p>Produksi modular di pabrik untuk rumah, gudang, dan ruang kerja dengan waktu pemasangan singkat.</p>
              <Link to="/katalog?category=prefabrikasi">Lihat prefabrikasi <ArrowRight size={15} /></Link>
            </div>
            <div className="capability-card">
              <span className="service-icon"><Wrench size={24} /></span>
              <h3>Konstruksi, renovasi & SIPLAH</h3>
              <p>Pembangunan skala kecil–menengah, renovasi dan reparasi bangunan, serta pengadaan proyek sekolah melalui SIPLAH.</p>
              <Link to="/katalog?category=jasa">Lihat jasa <ArrowRight size={15} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container">
          <div className="cta-banner">
            <div>
              <span className="eyebrow eyebrow-light">Bekerja bersama kami</span>
              <h2>Mari mulai dengan<br />sebuah percakapan.</h2>
              <p>Tim kami siap membantu menyusun rencana proyek, memperkirakan biaya, dan menentukan langkah paling efisien.</p>
            </div>
            <div className="cta-actions">
              <Link to="/kontak" className="btn btn-primary btn-lg">Hubungi tim kami <ArrowRight size={18} /></Link>
              <Link to="/portofolio" className="btn btn-ghost-light btn-lg">Lihat portofolio</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
