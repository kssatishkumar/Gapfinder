import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './styles/site.css';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { GapFinder } from './pages/GapFinder';
import { Admin } from './pages/Admin';
import { NotFound } from './pages/NotFound';

/* Addresses from earlier versions of the site, so old links keep working. */
const TO_QUIZ = ['snapshot', 'snapshot.html'];
const TO_HOME = ['mentors', 'tips/*', 'how-plans-change', 'school-review'];

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="gapfinder" element={<GapFinder />} />
          <Route path="admin" element={<Admin />} />
          {TO_QUIZ.map(p => <Route key={p} path={p} element={<Navigate to="/gapfinder" replace />} />)}
          {TO_HOME.map(p => <Route key={p} path={p} element={<Navigate to="/" replace />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
