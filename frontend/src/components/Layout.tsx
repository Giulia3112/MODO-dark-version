import { NavLink, useNavigate } from 'react-router-dom';
import { auth } from '../api/client';
import { Logo } from './Logo';

const icons = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" />
      <rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" />
    </svg>
  ),
  ingest: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 20h16" />
    </svg>
  ),
};

export function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const user = auth.user;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo"><Logo /></div>
        <NavLink to="/" end className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          {icons.dashboard} Dashboard
        </NavLink>
        <NavLink to="/ingest" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          {icons.ingest} Ingestão de dados
        </NavLink>
        <button
          className="nav-item"
          style={{ background: 'none', font: 'inherit', cursor: 'pointer', textAlign: 'left' }}
          onClick={() => { auth.clear(); navigate('/login'); }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          Sair {user ? `(${user.name.split(' ')[0]})` : ''}
        </button>
        <div className="sidebar-foot">ATTENTION IS STRATEGY.</div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
