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
import VerifyPage from './pages/VerifyPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import MicrosoftCallbackPage from './pages/MicrosoftCallbackPage.jsx';
import CompleteProfilePage from './pages/CompleteProfilePage.jsx';
import { homePath } from './navigation.js';

/** Exige sesión (y opcionalmente un rol). Sin sesión manda al login y luego regresa. */
function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.rol)) return <Navigate to={homePath(user.rol)} replace />;
  return children;
}

/**
 * Espera a saber si hay sesión antes de dibujar la página. Un estudiante sin
 * carrera (alta con Microsoft) va a "Completa tu perfil" antes que nada.
 */
function WaitAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user?.rol === 'estudiante' && !user.carrera) return <Navigate to="/completar-perfil" replace />;
  return children;
}

function Home() {
  const { user } = useAuth();
  return <Navigate to={user ? homePath(user.rol) : '/catalogo'} replace />;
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
const REGISTRAN = ['docente', 'externo'];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<WaitAuth><LoginPage /></WaitAuth>} />
      <Route path="/login/microsoft" element={<MicrosoftCallbackPage />} />
      <Route path="/completar-perfil" element={<RequireAuth roles={['estudiante']}><CompleteProfilePage /></RequireAuth>} />
      <Route element={<WaitAuth><Layout /></WaitAuth>}>
        <Route index element={<Home />} />

        {/* Públicas */}
        <Route path="catalogo" element={<CatalogPage />} />
        <Route path="proyectos/:id" element={<ProjectDetailPage />} />
        <Route path="verificar/:codigo" element={<VerifyPage />} />

        {/* Con sesión */}
        <Route path="mis-postulaciones" element={<RequireAuth roles={['estudiante']}><MyApplicationsPage /></RequireAuth>} />
        <Route path="dashboard" element={<RequireAuth roles={['jefatura', 'vinculacion', 'division_estudios']}><DashboardPage /></RequireAuth>} />
        <Route path="proyectos" element={<RequireAuth roles={GESTION}><ProjectsPage /></RequireAuth>} />
        <Route path="proyectos/nuevo" element={<RequireAuth roles={REGISTRAN}><ProjectFormPage /></RequireAuth>} />
        <Route path="proyectos/:id/editar" element={<RequireAuth roles={REGISTRAN}><ProjectFormPage /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}