import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ToastProvider } from './context/ToastContext'
import PublicLayout from './components/PublicLayout'
import { PageLoader } from './components/States'
import Home from './pages/Home'
import About from './pages/About'
import Portfolio from './pages/Portfolio'
import PortfolioDetail from './pages/PortfolioDetail'
import Catalog from './pages/Catalog'
import ProductDetail from './pages/ProductDetail'
import Estimator from './pages/Estimator'
import Contact from './pages/Contact'
import QuotationView from './pages/QuotationView'
import Login from './pages/Login'
import Register from './pages/Register'
import UserDashboard from './pages/UserDashboard'
import NotFound from './pages/NotFound'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Leads from './pages/admin/Leads'
import AdminProducts from './pages/admin/Products'
import AdminProjects from './pages/admin/Projects'
import AdminQuotations from './pages/admin/Quotations'
import AdminReports from './pages/admin/Reports'
import AdminProgress from './pages/admin/Progress'

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="admin-boot"><PageLoader label="Memeriksa sesi…" /></div>
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/akun'} replace />
  }
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route index element={<Home />} />
                <Route path="profil" element={<About />} />
                <Route path="portofolio" element={<Portfolio />} />
                <Route path="portofolio/:slug" element={<PortfolioDetail />} />
                <Route path="katalog" element={<Catalog />} />
                <Route path="katalog/:slug" element={<ProductDetail />} />
                <Route path="estimator" element={<ProtectedRoute><Estimator /></ProtectedRoute>} />
                <Route path="kontak" element={<Contact />} />
                <Route path="akun" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
              </Route>
              <Route path="akun/quotation/:id" element={<ProtectedRoute><QuotationView scope="account" /></ProtectedRoute>} />
              <Route path="login" element={<Login />} />
              <Route path="daftar" element={<Register />} />
              <Route path="admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
                <Route index element={<Dashboard />} />
                <Route path="leads" element={<Leads />} />
                <Route path="produk" element={<AdminProducts />} />
                <Route path="portofolio" element={<AdminProjects />} />
                <Route path="quotations" element={<AdminQuotations />} />
                <Route path="quotations/:id" element={<QuotationView scope="admin" />} />
                <Route path="laporan" element={<AdminReports />} />
                <Route path="progress" element={<AdminProgress />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
