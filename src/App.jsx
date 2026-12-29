import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Wishlist from './pages/Wishlist'
import KidsHeroes from './pages/KidsHeroes'
import PledgeForm from './pages/PledgeForm'
import PledgeThankYou from './pages/PledgeThankYou'
import HeroStatus from './pages/HeroStatus'
import MyDonations from './pages/MyDonations'
import DonationHistoryPage from './pages/DonationHistoryPage'
import AdminLogin from './pages/AdminLogin'
import AdminOverview from './pages/AdminOverview'
import AdminWishlist from './pages/AdminWishlist'
import AdminItemForm from './pages/AdminItemForm'
import AdminDonations from './pages/AdminDonations'
import AdminDonationDetail from './pages/AdminDonationDetail'
import AdminHeroDetail from './pages/AdminHeroDetail'
import AdminHeroes from './pages/AdminHeroes'
import AdminExpenses from './pages/AdminExpenses'
import AdminExpenseForm from './pages/AdminExpenseForm'
import AdminReports from './pages/AdminReports'
import RequireAdmin from './components/RequireAdmin'
import AdminLayout from './components/AdminLayout'

export default function App() {
  return (
    <BrowserRouter>
      {/* Fixed Liquid Glass gradient behind every page (app-background in index.css) */}
      <div aria-hidden="true" className="app-background" />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Wishlist />} />
          <Route path="/kids-heroes" element={<KidsHeroes />} />
          <Route path="/pledge/:id" element={<PledgeForm />} />
          <Route path="/thank-you" element={<PledgeThankYou />} />
          {/* The pledge status page is gone (US15): old links go to My donations */}
          <Route path="/pledge/status/:id" element={<Navigate to="/my-donations" replace />} />
          {/* A donor's Kids Hero status + badge. No login: the id is the private link. */}
          <Route path="/hero/:id" element={<HeroStatus />} />
          {/* A donor's full history (US07). Login with an email code. */}
          <Route path="/my-donations" element={<MyDonations />} />
          <Route path="/my-donations/history" element={<DonationHistoryPage />} />
        </Route>

        {/* Admin pages: outside <Layout /> so the donor menu doesn't show */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Everything inside RequireAdmin needs a logged-in admin */}
        <Route element={<RequireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
            {/* This month at a glance (US11) */}
            <Route path="/admin/overview" element={<AdminOverview />} />
            <Route path="/admin/wishlist" element={<AdminWishlist />} />
            {/* Same page for add and edit. React Router picks the exact
                "new" match over ":id", so "new" is never treated as an id. */}
            <Route path="/admin/wishlist/new" element={<AdminItemForm />} />
            <Route path="/admin/wishlist/:id" element={<AdminItemForm />} />
            <Route path="/admin/donations" element={<AdminDonations />} />
            <Route path="/admin/donations/:id" element={<AdminDonationDetail />} />
            {/* Monthly gifts of the active heroes; ":id" is one hero's sign-up */}
            <Route path="/admin/heroes" element={<AdminHeroes />} />
            <Route path="/admin/heroes/:id" element={<AdminHeroDetail />} />
            {/* Expense receipts read by AI (US05) */}
            <Route path="/admin/expenses" element={<AdminExpenses />} />
            <Route path="/admin/expenses/new" element={<AdminExpenseForm />} />
            <Route path="/admin/expenses/:id" element={<AdminExpenseForm />} />
            <Route path="/admin/reports" element={<AdminReports />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
