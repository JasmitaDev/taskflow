import { Navigate, Route, Routes, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import Projects from './pages/Projects';
import Board from './pages/Board';

function Private({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Loading...</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <Link to="/" className="logo">TaskFlow</Link>
        {user && (
          <div className="row">
            <span className="muted">{user.name}</span>
            <button className="btn ghost" onClick={logout}>Logout</button>
          </div>
        )}
      </header>
      <main>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/" element={<Private><Projects /></Private>} />
          <Route path="/projects/:id" element={<Private><Board /></Private>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}
