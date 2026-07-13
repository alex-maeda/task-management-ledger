import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import AuthPage from './pages/AuthPage'
import TasksPage from './pages/TasksPage'

export default function App() {
  const { email } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={email ? <Navigate to="/" replace /> : <AuthPage key="login" mode="login" />} />
      <Route
        path="/register"
        element={email ? <Navigate to="/" replace /> : <AuthPage key="register" mode="register" />}
      />
      <Route path="/" element={email ? <TasksPage /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
