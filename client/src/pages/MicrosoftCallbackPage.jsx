import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { FullPageLoader } from '../components/Feedback.jsx';
import { homePath } from '../navigation.js';

/**
 * Destino del login con Microsoft. El servidor envía el token en el fragmento
 * (#token=...), que nunca llega a un servidor; aquí se guarda y se borra de la URL.
 */
export default function MicrosoftCallbackPage() {
  const { loginConToken } = useAuth();
  const navigate = useNavigate();
  const hecho = useRef(false);

  useEffect(() => {
    if (hecho.current) return; // StrictMode monta dos veces en desarrollo
    hecho.current = true;

    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get('token');
    const from = params.get('from');
    // Quita el token de la barra de direcciones y del historial.
    window.history.replaceState(null, '', window.location.pathname);

    if (!token) {
      navigate('/login?error=microsoft_error', { replace: true });
      return;
    }
    loginConToken(token)
      .then((u) => {
        const interno = from && from.startsWith('/') && !from.startsWith('//') ? from : null;
        navigate(interno || homePath(u.rol), { replace: true });
      })
      .catch(() => navigate('/login?error=microsoft_error', { replace: true }));
  }, [loginConToken, navigate]);

  return <FullPageLoader />;
}
