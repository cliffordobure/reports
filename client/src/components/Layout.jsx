import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const linkClass = ({ isActive }) =>
  `text-sm font-medium ${isActive ? "text-accent" : "text-slate-600 hover:text-ink"}`;

export default function Layout() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="font-display font-semibold text-lg text-ink">
            SARG
          </Link>
          <nav className="flex items-center gap-6">
            <NavLink to="/" className={linkClass} end>
              Home
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink to="/dashboard" className={linkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/learn" className={linkClass}>
                  Learn
                </NavLink>
                <span className="text-sm text-slate-500 hidden sm:inline">
                  {user?.name}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="text-sm font-medium text-slate-600 hover:text-ink"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accentDark"
                >
                  Sign up
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
        SARG — Reports &amp; AI video learning (AVLM) for school studies
      </footer>
    </div>
  );
}
