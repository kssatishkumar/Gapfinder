import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="site">
      <header className="site-header">
        <Link to="/" className="site-brand">
          <span className="site-dot" aria-hidden="true" />
          <span>GapFinder</span>
        </Link>
        <nav className="site-nav">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/gapfinder">Take the quiz</NavLink>
        </nav>
      </header>
      <Outlet />
      <footer className="site-footer">
        <span className="site-footer-brand">GapFinder</span>
        <span>No sign-up. GapFinder saves only your first name and your answers.</span>
      </footer>
    </div>
  );
}
