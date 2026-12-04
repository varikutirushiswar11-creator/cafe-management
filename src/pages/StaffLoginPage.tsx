import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  Coffee,
  KeyRound,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { useAuth, type StaffRole } from '../context/AuthContext';

interface StaffLoginPageProps {
  defaultRole?: StaffRole;
}

const ROLE_PRESETS: Record<
  StaffRole,
  { label: string; email: string; password: string; target: string; desc: string }
> = {
  merchant: {
    label: 'Merchant',
    email: 'merchant@velvetcup.in',
    password: 'merchant123',
    target: '/merchant',
    desc: 'Manage live orders, menu items, and table QR codes',
  },
  admin: {
    label: 'Admin',
    email: 'admin@velvetcup.in',
    password: 'admin123',
    target: '/merchant',
    desc: 'Full café administration, analytics, and kitchen access',
  },
  kitchen: {
    label: 'Kitchen',
    email: 'kitchen@velvetcup.in',
    password: 'kitchen123',
    target: '/kitchen',
    desc: 'Kitchen Display System (KDS) for confirmed orders',
  },
};

export function StaffLoginPage({ defaultRole = 'merchant' }: StaffLoginPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginStaff } = useAuth();

  const [role, setRole] = useState<StaffRole>(defaultRole);
  const [email, setEmail] = useState(ROLE_PRESETS[defaultRole].email);
  const [password, setPassword] = useState(ROLE_PRESETS[defaultRole].password);
  const [error, setError] = useState<string | null>(null);

  const fromPath = (location.state as { from?: string } | null)?.from;

  const handleSelectRole = (nextRole: StaffRole) => {
    setRole(nextRole);
    setEmail(ROLE_PRESETS[nextRole].email);
    setPassword(ROLE_PRESETS[nextRole].password);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const session = loginStaff(email, password, role);
      const destination =
        fromPath ||
        (session.role === 'kitchen' ? '/kitchen' : '/merchant');
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] px-4 py-10 text-slate-900">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Customer Login
        </Link>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Header */}
          <div className="border-b border-slate-200 bg-slate-900 px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-amber-400">
                <Coffee className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold leading-none">
                  The Velvet Cup
                </h1>
                <p className="mt-1 text-xs text-slate-300">
                  Merchant, Admin & Kitchen Portal
                </p>
              </div>
            </div>
          </div>

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-3 gap-1.5 border-b border-slate-200 bg-slate-50 p-2">
            {(
              [
                { id: 'merchant', icon: LayoutDashboard, label: 'Merchant' },
                { id: 'admin', icon: ShieldCheck, label: 'Admin' },
                { id: 'kitchen', icon: ChefHat, label: 'Kitchen' },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = role === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectRole(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <p className="text-xs text-slate-500">{ROLE_PRESETS[role].desc}</p>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Staff Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="merchant@velvetcup.in"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <span>Sign In & Redirect to {role === 'kitchen' ? 'KDS' : 'Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                Demo Credentials Pre-filled
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                {ROLE_PRESETS[role].email} / {ROLE_PRESETS[role].password}
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
