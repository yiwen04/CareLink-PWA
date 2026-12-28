import { Link, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

// Guard for admin pages. Used as a parent route in App.jsx:
// the admin pages inside it only show if the user is a logged-in admin.
// Note: this is for user experience. The real protection is RLS in the database.
export default function RequireAdmin() {
  const { session, isAdmin, loading, error } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-5 font-sans text-muted">
        <p className="w-full max-w-[480px] rounded-[22px] bg-white p-5 text-center">Checking access…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-5 text-center font-sans">
        <div className="w-full max-w-[480px] rounded-[22px] bg-white p-5" role="alert">
          <p className="text-urgent-text">{error}</p>
          <Link to="/admin/login" className="mt-1 inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
            Go to admin log in
          </Link>
        </div>
      </div>
    )
  }

  // Not logged in, or logged in but not an admin: send to the login page.
  // "replace" so pressing Back doesn't bounce the user straight back here.
  if (!session || !isAdmin) {
    return <Navigate to="/admin/login" replace />
  }

  // Admin confirmed: show the page for the current address.
  return <Outlet />
}
