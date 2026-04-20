import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'

function RequireAuth({ children }) {
  const { user, status, gameStarted } = useAuth()
  const location = useLocation()

  // wait until auth state is ready
  if (status !== 'ready') return null

  // not logged in → go to login
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // logged in but game NOT started → block landing
  if (location.pathname === '/landing' && !gameStarted) {
    return <Navigate to="/welcome" replace />
  }

  // allowed
  return children
}

export default RequireAuth
