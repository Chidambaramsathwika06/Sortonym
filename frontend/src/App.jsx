import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/LoginPage.jsx'
import Welcome from './pages/Welcome.jsx'
import LandingPage from './pages/LandingPage.jsx'
import ResultsPage from './pages/ResultsPage.jsx'
import RequireAuth from './auth/RequireAuth.jsx'

function App() {
  return (
    <Routes>
      {/* Default */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Login */}
      <Route path="/login" element={<LoginPage />} />

      {/* ✅ WELCOME (PROTECTED) */}
      <Route
        path="/welcome"
        element={
          <RequireAuth>
            <Welcome />
          </RequireAuth>
        }
      />

      {/* GAME PAGE (PROTECTED) */}
      <Route
        path="/landing"
        element={
          <RequireAuth>
            <LandingPage />
          </RequireAuth>
        }
      />

      {/* RESULTS PAGE (PROTECTED) */}
      <Route
        path="/result"
        element={
          <RequireAuth>
            <ResultsPage />
          </RequireAuth>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
