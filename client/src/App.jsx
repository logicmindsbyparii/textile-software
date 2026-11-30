import React, { useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import {
  Boxes,
  Building2,
  ClipboardList,
  Cylinder,
  Factory,
  FileBarChart2,
  HardHat,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Ruler,
  Settings as SettingsIcon,
  Shield,
  Tags,
  X,
} from 'lucide-react';
import { StoreProvider, useStore } from './store';
import { getLongDateInfo, getTodayString } from './utils/dateUtils';
import Button from './components/Button';
import Toast from './components/Toast';

import Login from './pages/Login';
import Home from './pages/Home';
import Yarn from './pages/Yarn';
import KarigarWork from './pages/KarigarWork';
import Orders from './pages/Orders';
import Parties from './pages/Parties';
import Qualities from './pages/Qualities';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Money from './pages/Money';
import Stock from './pages/Stock';
import Warping from './pages/Warping';

const ADMIN_MENU = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Yarn', path: '/yarn', icon: Package },
  { label: 'Karigar Work', path: '/karigar-work', icon: Ruler },
  { label: 'Warping', path: '/warping', icon: Cylinder },
  { label: 'Stock', path: '/stock', icon: Boxes },
  { label: 'Orders', path: '/orders', icon: ClipboardList },
  { label: 'Money', path: '/money', icon: IndianRupee },
  { label: 'Parties', path: '/parties', icon: Building2 },
  { label: 'Qualities', path: '/qualities', icon: Tags },
  { label: 'Reports', path: '/reports', icon: FileBarChart2 },
  { label: 'Settings', path: '/settings', icon: SettingsIcon },
];

const SUPERVISOR_MENU = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Yarn', path: '/yarn', icon: Package },
  { label: 'Karigar Work', path: '/karigar-work', icon: Ruler },
  { label: 'Warping', path: '/warping', icon: Cylinder },
  { label: 'Stock', path: '/stock', icon: Boxes },
  { label: 'Orders', path: '/orders', icon: ClipboardList },
];

function AppShell() {
  const { currentUser, isAdmin, toast, clearToast, logout } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return (
      <>
        <Toast toast={toast} onClose={clearToast} />
        <Login />
      </>
    );
  }

  const menuItems = isAdmin ? ADMIN_MENU : SUPERVISOR_MENU;
  const todayInfo = getLongDateInfo(getTodayString());

  return (
    <div className="min-h-screen flex bg-bg text-text-main">
      <Toast toast={toast} onClose={clearToast} />

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-text-main/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Light Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-surface border-r border-border flex flex-col flex-shrink-0 transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-4 py-4 border-b border-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded bg-primary text-surface flex items-center justify-center flex-shrink-0">
              <Factory className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-extrabold text-text-main leading-tight truncate">
                TanaBana
              </div>
              <div className="text-sm font-semibold text-text-muted truncate">
                Loom Factory Manager
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded border border-border text-text-main cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[38px] px-3 rounded text-sm font-bold transition-colors ${
                    isActive
                      ? 'bg-primary-light text-primary border border-primary font-extrabold'
                      : 'bg-surface text-text-main border border-transparent hover:bg-bg'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0 stroke-[2.2]" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border bg-bg">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded flex items-center justify-center text-surface flex-shrink-0 ${
                isAdmin ? 'bg-primary' : 'bg-accent'
              }`}
            >
              {isAdmin ? <Shield className="w-5 h-5" /> : <HardHat className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="text-base font-extrabold text-text-main truncate">
                {currentUser.name}
              </div>
              <div className="text-sm font-bold text-text-muted">
                {isAdmin ? 'Admin (Owner)' : 'Supervisor'}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 bg-surface border-b border-border px-3 sm:px-5 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-w-[36px] min-h-[36px] rounded border border-border bg-bg text-text-main flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block text-sm font-bold text-text-muted truncate">
              {todayInfo.dayName}, {todayInfo.formatted}
            </div>
            <div className="sm:hidden text-base font-extrabold text-primary truncate">
              TanaBana
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded bg-bg border border-border text-sm font-bold text-text-main">
              {isAdmin ? (
                <Shield className="w-4 h-4 text-primary" />
              ) : (
                <HardHat className="w-4 h-4 text-accent" />
              )}
              <span>{currentUser.name}</span>
            </div>
            <Button size="sm" variant="danger" icon={LogOut} onClick={logout}>
              Logout
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-4 lg:p-5 max-w-7xl w-full mx-auto min-w-0">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/yarn" element={<Yarn />} />
            <Route path="/karigar-work" element={<KarigarWork />} />
            <Route path="/warping" element={<Warping />} />
            <Route path="/stock" element={<Stock />} />
            <Route path="/orders" element={<Orders />} />

            {/* Admin Only Routes */}
            <Route path="/money" element={isAdmin ? <Money /> : <Navigate to="/" replace />} />
            <Route path="/parties" element={isAdmin ? <Parties /> : <Navigate to="/" replace />} />
            <Route path="/qualities" element={isAdmin ? <Qualities /> : <Navigate to="/" replace />} />
            <Route path="/reports" element={isAdmin ? <Reports /> : <Navigate to="/" replace />} />
            <Route path="/settings" element={isAdmin ? <Settings /> : <Navigate to="/" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </StoreProvider>
  );
}
