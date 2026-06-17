import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import ChartPage from './pages/ChartPage';
import NewsPage from './pages/NewsPage';
import TradingPage from './pages/TradingPage';
import BacktestPage from './pages/BacktestPage';
import PerformancePage from './pages/PerformancePage';
import KnowledgePage from './pages/KnowledgePage';
import SettingsPage from './pages/SettingsPage';
import './index.css';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />
        <main className="main-area">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/chart/:symbol" element={<ChartPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/trading" element={<TradingPage />} />
            <Route path="/backtest" element={<BacktestPage />} />
            <Route path="/performance" element={<PerformancePage />} />
            <Route path="/knowledge" element={<KnowledgePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
