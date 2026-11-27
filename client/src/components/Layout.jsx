import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { homePath, navItems } from '../navigation.js';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  const meta = useMeta();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const items = navItems(user?.rol);
  const loginLink = (
    <Link to="/login" state={{ from: location.pathname + location.search }}
      className="btn btn-primary px-3 py-2">
      Iniciar sesión
    </Link>
  );

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b-4 border-brand-700 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-4">
          <Link to={user ? homePath(user.rol) : '/catalogo'} className="flex min-w-0 items-center gap-3">
            <img
              src="/tecnm-logo.png"
              alt="Tecnológico Nacional de México"
              className="h-9 w-auto shrink-0 sm:h-11"
            />
            <span className="min-w-0 border-l border-slate-300 pl-3 leading-tight">
              <span className="block truncate text-sm font-semibold text-brand-800">Banco de Proyectos</span>
              <span className="hidden truncate text-xs text-slate-500 sm:block">Residencia Profesional · ITSAL</span>
            </span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 lg:ml-6 md:flex" aria-label="Principal">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end className={linkClass}>
                {i.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <div className="text-right leading-tight">
                  <p className="text-sm font-medium text-slate-900">{user.nombre}</p>
                  <p className="text-xs text-slate-500">{meta.roles[user.rol]}</p>
                </div>
                <button type="button" onClick={logout} className="btn btn-secondary px-3 py-2">
                  Salir
                </button>
              </>
            ) : (
              loginLink
            )}
          </div>

          <button
            type="button"
            className="ml-auto grid size-10 shrink-0 place-items-center rounded-lg text-brand-800 hover:bg-brand-50 md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>

        {open && (
          <div id="menu-movil" className="border-t border-slate-200 px-4 pb-4 md:hidden">
            <nav className="flex flex-col gap-1 pt-3" aria-label="Principal">
              {items.map((i) => (
                <NavLink key={i.to} to={i.to} end className={linkClass}>
                  {i.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
              {user ? (
                <>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-sm font-medium text-slate-900">{user.nombre}</p>
                    <p className="text-xs text-slate-500">{meta.roles[user.rol]}</p>
                  </div>
                  <button type="button" onClick={logout} className="btn btn-secondary px-3 py-2">
                    Salir
                  </button>
                </>
              ) : (
                loginLink
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="bg-brand-800 py-4 text-center text-xs text-brand-100">
        Tecnológico Nacional de México · Instituto Tecnológico de Salina Cruz · DISRUPTIC 2026
      </footer>
    </div>
  );
}
