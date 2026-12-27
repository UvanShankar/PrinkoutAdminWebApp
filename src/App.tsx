import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { OrdersScreen } from './screens/OrdersScreen';
import { MerchantsScreen } from './screens/MerchantsScreen';
import { CustomersScreen } from './screens/CustomersScreen';
import { PricingCommissionScreen } from './screens/PricingCommissionScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { ServiceLocationsScreen } from './screens/ServiceLocationsScreen';
import { QrDropScreen } from './screens/QrDropScreen';
import { AdminAuth } from './types';

export default function App() {
  const [auth, setAuth] = useState<AdminAuth | null>(() => {
    try {
      const stored = localStorage.getItem('prinkout_admin_auth');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [activeScreen, setActiveScreen] = useState<string>('dashboard');
  const [reportSubtab, setReportSubtab] = useState<string>('overview');
  const [pricingSubtab, setPricingSubtab] = useState<string>('rules');

  const handleLogout = () => {
    localStorage.removeItem('prinkout_admin_token');
    localStorage.removeItem('prinkout_admin_auth');
    setAuth(null);
  };

  const handleNavigate = (screenId: string, subtab?: string) => {
    setActiveScreen(screenId);
    if (screenId === 'reports' && subtab) {
      setReportSubtab(subtab);
    } else if (screenId === 'pricing' && subtab) {
      setPricingSubtab(subtab);
    }
  };

  if (!auth) {
    return <LoginScreen onLoginSuccess={(authData) => setAuth(authData)} />;
  }

  const getHeaderMeta = () => {
    switch (activeScreen) {
      case 'dashboard':
        return {
          title: 'Dashboard Overview',
          subtitle: 'Real-time platform activity and high-level health indicators.',
        };
      case 'orders':
        return {
          title: 'Live Orders Feed',
          subtitle: 'Monitor incoming print jobs, customer uploads, and shop fulfillment status.',
        };
      case 'merchants':
        return {
          title: 'Merchants',
          subtitle: 'Manage print shops, verify accounts, track performance and control access.',
        };
      case 'customers':
        return {
          title: 'Customers',
          subtitle: 'Manage users, view orders, track activity and control access.',
        };
      case 'pricing':
        return {
          title: 'Pricing & Commissions',
          subtitle: 'Set and manage commission structure, thresholds, convenience fees, and pricing.',
          breadcrumb: 'Platform Management',
        };
      case 'locations':
        return {
          title: 'Service Locations & Pincode Coverage',
          subtitle: 'Define the exact cities, areas, and pincodes where Prinkout operates. Users and merchants outside these pincodes will see "Coming Soon".',
          breadcrumb: 'Platform Management',
        };
      case 'qr-drops':
        return {
          title: 'Prinkout QR Drop & Standees',
          subtitle: 'Generate unique counter QR standees, export printable GPay-style PDFs, and monitor per-merchant file drops.',
          breadcrumb: 'Platform Management',
        };
      case 'reports':
      default:
        return {
          title: 'Reports & Analytics',
          subtitle: 'Track business performance, revenue, orders and growth across Prinkout.',
        };
    }
  };

  const meta = getHeaderMeta();

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F8FAFC', color: '#0F172A' }}>
      {/* Left Sidebar */}
      <Sidebar
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        reportSubtab={reportSubtab}
        onLogout={handleLogout}
      />

      {/* Main Content Pane */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflowX: 'hidden' }}>
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          breadcrumb={meta.breadcrumb}
          adminName={auth.admin?.name || 'Sabarish S'}
          adminEmail={auth.admin?.email || 'admin@prinkout.com'}
          onLogout={handleLogout}
        />

        <main style={{ flex: 1, overflowY: 'auto' }}>
          {activeScreen === 'dashboard' && <DashboardScreen onNavigate={handleNavigate} />}
          {activeScreen === 'orders' && <OrdersScreen />}
          {activeScreen === 'merchants' && <MerchantsScreen />}
          {activeScreen === 'customers' && <CustomersScreen />}
          {activeScreen === 'pricing' && <PricingCommissionScreen initialSubtab={pricingSubtab} />}
          {activeScreen === 'locations' && <ServiceLocationsScreen />}
          {activeScreen === 'qr-drops' && <QrDropScreen />}
          {activeScreen === 'reports' && (
            <ReportsScreen
              initialSubtab={reportSubtab}
              onSubtabChange={(sub) => setReportSubtab(sub)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
