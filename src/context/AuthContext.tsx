import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { Navigate, useLocation } from 'react-router-dom';

export type StaffRole = 'admin' | 'merchant' | 'kitchen';

export interface StaffSession {
  email: string;
  name: string;
  role: StaffRole;
  loggedInAt: string;
}

export interface CustomerSession {
  name: string;
  phone?: string;
  tableNumber?: string;
}

interface AuthContextValue {
  staff: StaffSession | null;
  customer: CustomerSession | null;
  loginStaff: (email: string, password: string, preferredRole?: StaffRole) => StaffSession;
  logoutStaff: () => void;
  loginCustomer: (session: CustomerSession) => void;
  logoutCustomer: () => void;
}

const STAFF_KEY = 'cafeverse_staff_session_v1';
const CUSTOMER_KEY = 'cafeverse_customer_session_v1';

const DEMO_ACCOUNTS: Record<string, { password: string; role: StaffRole; name: string }> = {
  'admin@velvetcup.in': { password: 'admin123', role: 'admin', name: 'Caféverse Admin' },
  'merchant@velvetcup.in': { password: 'merchant123', role: 'merchant', name: 'The Velvet Cup Manager' },
  'kitchen@velvetcup.in': { password: 'kitchen123', role: 'kitchen', name: 'Head Barista & Chef' },
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [staff, setStaff] = useState<StaffSession | null>(() => {
    try {
      const raw = localStorage.getItem(STAFF_KEY);
      return raw ? (JSON.parse(raw) as StaffSession) : null;
    } catch {
      return null;
    }
  });

  const [customer, setCustomer] = useState<CustomerSession | null>(() => {
    try {
      const raw = localStorage.getItem(CUSTOMER_KEY);
      return raw ? (JSON.parse(raw) as CustomerSession) : null;
    } catch {
      return null;
    }
  });

  const loginStaff = (
    email: string,
    password: string,
    preferredRole?: StaffRole
  ): StaffSession => {
    const normalizedEmail = email.trim().toLowerCase();
    const account = DEMO_ACCOUNTS[normalizedEmail];

    if (account) {
      if (account.password !== password) {
        throw new Error('Invalid password. Try the demo credentials below.');
      }
      const session: StaffSession = {
        email: normalizedEmail,
        name: account.name,
        role: account.role,
        loggedInAt: new Date().toISOString(),
      };
      localStorage.setItem(STAFF_KEY, JSON.stringify(session));
      setStaff(session);
      return session;
    }

    // Allow custom staff login in demo mode if non-empty password
    if (!normalizedEmail || password.length < 4) {
      throw new Error('Please enter a valid email and password (min 4 chars).');
    }

    const session: StaffSession = {
      email: normalizedEmail,
      name: normalizedEmail.split('@')[0],
      role: preferredRole ?? 'merchant',
      loggedInAt: new Date().toISOString(),
    };
    localStorage.setItem(STAFF_KEY, JSON.stringify(session));
    setStaff(session);
    return session;
  };

  const logoutStaff = () => {
    localStorage.removeItem(STAFF_KEY);
    setStaff(null);
  };

  const loginCustomer = (session: CustomerSession) => {
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify(session));
    setCustomer(session);
  };

  const logoutCustomer = () => {
    localStorage.removeItem(CUSTOMER_KEY);
    setCustomer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        staff,
        customer,
        loginStaff,
        logoutStaff,
        loginCustomer,
        logoutCustomer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function RequireStaffAuth({
  allowedRoles,
  loginPath,
  children,
}: {
  allowedRoles: StaffRole[];
  loginPath: string;
  children: ReactNode;
}) {
  const { staff } = useAuth();
  const location = useLocation();

  if (!staff || !allowedRoles.includes(staff.role)) {
    return (
      <Navigate
        to={loginPath}
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <>{children}</>;
}
