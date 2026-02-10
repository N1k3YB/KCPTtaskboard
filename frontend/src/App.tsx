import { Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { BoardPage } from './pages/Board';
import { useAuth } from './context/AuthContext';

function App() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <div className="min-h-screen flex items-center justify-center">Загрузка...</div>;

  return (
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <Login />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to="/" /> : <Register />} />
        
        <Route path="/board/:id" element={<BoardPage />} />

        <Route path="/" element={
           isAuthenticated ? <Dashboard /> : <Navigate to="/login" />
        } />
        
        <Route path="/public" element={<Dashboard />} />
      </Routes>
  );
}

export default App;
