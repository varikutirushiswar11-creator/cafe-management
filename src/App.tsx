import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireStaffAuth } from './context/AuthContext';
import { CustomerApp } from './pages/CustomerApp';
import { KitchenApp } from './pages/KitchenApp';
import { MainLoginPage } from './pages/MainLoginPage';
import { MerchantApp } from './pages/MerchantApp';
import { PortalPage } from './pages/PortalPage';
import { StaffLoginPage } from './pages/StaffLoginPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Base / Main Customer Login & Table Check-in */}
          <Route path="/" element={<MainLoginPage />} />
          <Route path="/customer" element={<CustomerApp />} />

          {/* Dedicated Staff / Merchant / Admin Login Endpoints */}
          <Route path="/admin" element={<StaffLoginPage defaultRole="admin" />} />
          <Route path="/merchant/login" element={<StaffLoginPage defaultRole="merchant" />} />
          <Route path="/kitchen/login" element={<StaffLoginPage defaultRole="kitchen" />} />

          {/* Protected Merchant & Kitchen Applications */}
          <Route
            path="/merchant"
            element={
              <RequireStaffAuth
                allowedRoles={['merchant', 'admin']}
                loginPath="/merchant/login"
              >
                <MerchantApp />
              </RequireStaffAuth>
            }
          />
          <Route
            path="/kitchen"
            element={
              <RequireStaffAuth
                allowedRoles={['kitchen', 'merchant', 'admin']}
                loginPath="/kitchen/login"
              >
                <KitchenApp />
              </RequireStaffAuth>
            }
          />

          {/* Optional Ecosystem Overview */}
          <Route path="/portal" element={<PortalPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
