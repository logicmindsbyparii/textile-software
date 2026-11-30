import React, { useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import {
  Boxes,
  Building2,
  ClipboardList,
  Cylinder,
  FileBarChart2,
  HardHat,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  Ruler,
  Settings as SettingsIcon,
  Shield,
  Tags,
  X,
} from 'lucide-react';
import { StoreProvider, useStore } from './store';
import { getLongDateInfo, getTodayString } from './utils/dateUtils';
import BrandMark from './components/BrandMark';
import Button from './components/Button';
import { Toaster } from 'react-hot-toast';

import Login from './pages/Login';
import Home from './pages/Home';
import Yarn from './pages/Yarn';
import KarigarWork from './pages/KarigarWork';
import Orders from './pages/Orders';
import DeliveryChallan from './pages/DeliveryChallan';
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
  { label: 'Delivery Challan', path: '/delivery-challan', icon: PackageCheck },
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
  { label: 'Delivery Challan', path: '/delivery-challan', icon: PackageCheck },
];

function AppShell() {
  const { currentUser, isAdmin, logout } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return <Login />;
  }

  const menuItems = isAdmin ? ADMIN_MENU : SUPERVISOR_MENU;
  const todayInfo = getLongDateInfo(getTodayString());

  return (
    <div className="min-h-screen flex bg-bg text-text-main">

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-loom-deep/50 backdrop-blur-[2px] lg:hidden animate-fade-in"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Loom Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-loom weave text-surface border-r border-loom-deep flex flex-col flex-shrink-0 transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded bg-white/[0.08] ring-1 ring-inset ring-white/15 text-surface flex items-center justify-center flex-shrink-0">
              <BrandMark className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xl font-bold tracking-[-0.02em] text-surface leading-tight truncate">
                Textile
              </div>
              <div className="text-xs font-medium text-white/55 truncate">
                Loom Factory Manager
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded border border-white/15 text-surface hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5 [scrollbar-color:rgba(255,255,255,0.2)_transparent]">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 min-h-[38px] px-3 rounded text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-white/[0.09] text-surface before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-zari'
                      : 'text-white/65 hover:bg-white/[0.05] hover:text-surface'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 stroke-[2.2] ${
                        isActive ? 'text-zari' : 'text-white/50 group-hover:text-white/80'
                      }`}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 bg-loom-deep/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-white/[0.08] ring-1 ring-inset ring-white/15 text-zari">
              {isAdmin ? <Shield className="w-5 h-5" /> : <HardHat className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="text-base font-bold text-surface truncate">
                {currentUser.name}
              </div>
              <div className="text-xs font-medium text-white/55">
                {isAdmin ? 'Admin (Owner)' : 'Supervisor'}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 bg-surface/85 backdrop-blur-md border-b border-border/80 px-3 sm:px-5 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-w-[36px] min-h-[36px] rounded border border-border bg-surface shadow-xs text-text-main hover:bg-bg flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block text-sm font-semibold text-text-muted truncate">
              {todayInfo.dayName}, {todayInfo.formatted}
            </div>
            <div className="sm:hidden flex items-center gap-2 font-display text-base font-bold tracking-[-0.02em] text-primary truncate">
              <BrandMark className="w-5 h-5" weft="#0C4A57" warp="#9C6B17" gap="#FFFFFF" />
              Textile
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-1.5 pl-2 pr-3 py-1 rounded-full bg-bg border border-border text-sm font-semibold text-text-main">
              {isAdmin ? (
                <Shield className="w-4 h-4 text-primary" />
              ) : (
                <HardHat className="w-4 h-4 text-accent" />
              )}
              <span>{currentUser.name}</span>
            </div>
            <Button size="sm" variant="outlineDanger" icon={LogOut} onClick={logout}>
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
            <Route path="/delivery-challan" element={<DeliveryChallan />} />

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
      <Toaster
        position="top-right"
        containerClassName="no-print"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#FFFFFF',
            color: '#1B2430',
            border: '1px solid #E2E5EA',
            borderRadius: '10px',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 4px 12px rgba(27, 36, 48, 0.08)',
            padding: '10px 14px',
          },
          success: {
            iconTheme: { primary: '#18794E', secondary: '#FFFFFF' },
          },
          error: {
            iconTheme: { primary: '#B3261E', secondary: '#FFFFFF' },
          },
        }}
      />
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </StoreProvider>
  );
}
