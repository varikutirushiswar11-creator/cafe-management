import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CustomerApp } from './pages/CustomerApp';
import { KitchenApp } from './pages/KitchenApp';
import { MerchantApp } from './pages/MerchantApp';
import { PortalPage } from './pages/PortalPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PortalPage />} />
        <Route path="/customer" element={<CustomerApp />} />
        <Route path="/merchant" element={<MerchantApp />} />
        <Route path="/kitchen" element={<KitchenApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
