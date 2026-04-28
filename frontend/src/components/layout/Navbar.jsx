import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { useAuth } from "../../hooks/useAuth";

export default function Navbar() {
  const { user, signInGoogle, signOutUser, firebaseReady } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold text-indigo-700">
          <span className="rounded-lg bg-indigo-600 px-2 py-0.5 text-xs uppercase tracking-wide text-white">
            Fair
          </span>
          Lens
        </Link>
        <div className="flex items-center gap-3">
          <nav className="hidden gap-4 text-sm font-medium text-slate-600 sm:flex">
            <Link to="/dashboard" className="hover:text-slate-900">
              Dashboard
            </Link>
            <Link to="/audit/new" className="hover:text-slate-900">
              New audit
            </Link>
            <Link to="/monitor" className="hover:text-slate-900">
              Monitor
            </Link>
          </nav>
          {firebaseReady ? (
            user ? (
              <div className="flex items-center gap-2">
                <span className="hidden max-w-[140px] truncate text-xs text-slate-500 sm:inline">
                  {user.email}
                </span>
                <Button variant="outline" size="sm" onClick={() => signOutUser()}>
                  Sign out
                </Button>
              </div>
            ) : (
              <Button size="sm" onClick={() => signInGoogle()}>
                Sign in
              </Button>
            )
          ) : (
            <span className="text-xs text-amber-700">API demo mode (no Firebase)</span>
          )}
        </div>
      </div>
    </header>
  );
}
