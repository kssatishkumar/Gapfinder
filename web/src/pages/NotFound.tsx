import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <main className="site-center">
      <div className="site-card">
        <h1>Page not found</h1>
        <p>That page doesn’t exist.</p>
        <Link to="/" className="site-btn">Go to the GapFinder home page</Link>
      </div>
    </main>
  );
}
