import { Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { useAuth } from './context/AuthContext.jsx';
import { FullPageLoader } from './components/Feedback.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import ProjectFormPage from './pages/ProjectFormPage.jsx';
import ProjectDetailPage from './pages/ProjectDetailPage.jsx';
import MyApplicationsPage from './pages/MyApplicationsPage.jsx';
import { homePath } from './navigation.js';

function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.rol)) return <Navigate to={homePath(user.rol)} replace />;
  return children;
}

function Home() {
  const { user } = useAuth();
  return <Navigate to={homePath(user.rol)} replace />;
}

function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="font-mono text-sm text-slate-500">404</p>
      <h1 className="mt-2 text-2xl font-bold">No encontramos esta página</h1>
      <Link to="/" className="btn btn-primary mt-6">Ir al inicio</Link>
    </div>
  );
}

const GESTION = ['docente', 'externo', 'jefatura', 'vinculacion', 'division_estudios'];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="catalogo" element={<CatalogPage />} />
        <Route path="mis-postulaciones" element={<RequireAuth roles={['estudiante']}><MyApplicationsPage /></RequireAuth>} />
        <Route path="proyectos" element={<RequireAuth roles={GESTION}><ProjectsPage /></RequireAuth>} />
        <Route path="proyectos/nuevo" element={<RequireAuth roles={['docente', 'externo']}><ProjectFormPage /></RequireAuth>} />
        <Route path="proyectos/:id" element={<ProjectDetailPage />} />
        <Route path="proyectos/:id/editar" element={<RequireAuth roles={['docente', 'externo']}><ProjectFormPage /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
