import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  LineChart,
  Newspaper,
  Briefcase,
  Activity,
  BarChart3,
  BrainCircuit,
  Settings,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/chart/AAPL', icon: LineChart, label: 'Charts' },
  { to: '/news', icon: Newspaper, label: 'News Intelligence' },
  { to: '/trading', icon: Briefcase, label: 'Paper Trading' },
  { to: '/backtest', icon: Activity, label: 'Backtesting' },
  { to: '/performance', icon: BarChart3, label: 'Performance' },
  { to: '/knowledge', icon: BrainCircuit, label: 'Knowledge Brain' },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="logo">
          <BrainCircuit size={20} />
        </div>
        <h1>Smart_Trade+</h1>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <NavLink
          to="/settings"
          className={({ isActive }) => (isActive ? 'active' : '')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.65rem 1rem',
            borderRadius: '10px',
            color: 'var(--text-secondary)',
            fontSize: '0.875rem',
            fontWeight: 500,
            transition: 'all 0.2s ease',
            textDecoration: 'none',
          }}
        >
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </div>
    </aside>
  );
}
