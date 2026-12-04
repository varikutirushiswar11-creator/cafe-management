import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChefHat,
  Coffee,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCafeData } from '../hooks/useCafeData';

export function MainLoginPage() {
  const navigate = useNavigate();
  const { customer, loginCustomer } = useAuth();
  const { cafe, tables } = useCafeData();

  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [selectedTable, setSelectedTable] = useState(
    customer?.tableNumber ?? 'T08'
  );

  const activeTables = tables.filter((t) => t.isActive);

  const handleCustomerContinue = (e: React.FormEvent) => {
    e.preventDefault();
    loginCustomer({
      name: name.trim() || 'Guest',
      phone: phone.trim() || undefined,
      tableNumber: selectedTable,
    });
    navigate(`/customer?table=${encodeURIComponent(selectedTable)}`);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1713] flex flex-col justify-between">
      {/* Top Bar */}
      <header className="border-b border-[#E6DDD0] bg-[#FAF7F2]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1F1713] text-[#D49A5A]">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold leading-none">
                {cafe?.name ?? 'The Velvet Cup'}
              </h1>
              <p className="mt-0.5 text-[11px] text-[#7B5D43]">
                {cafe?.location ?? 'Indiranagar, Bengaluru'}
              </p>
            </div>
          </div>

          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CBB8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5C4D44] transition hover:border-[#1F1713] hover:text-[#1F1713]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#B87333]" />
            <span>Merchant / Admin Login</span>
          </Link>
        </div>
      </header>

      {/* Main Customer Login & Table Check-in */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-10">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-2">
          {/* Left Editorial Intro */}
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE7DB] px-3 py-1 text-xs font-semibold text-[#8C6239]">
              <Sparkles className="h-3.5 w-3.5" />
              Table-Side Digital Ordering
            </span>
            <h2 className="mt-4 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
              Welcome to {cafe?.name ?? 'The Velvet Cup'}.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#5C4D44]">
              Sign in or continue as a guest, confirm your table number, and
              order freshly roasted coffee, starters, and artisanal dishes
              straight from your phone.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-xs text-[#7B5D43]">
              <span className="rounded-full border border-[#E6DDD0] bg-[#FFFDF9] px-3.5 py-1.5">
                • No App Download Required
              </span>
              <span className="rounded-full border border-[#E6DDD0] bg-[#FFFDF9] px-3.5 py-1.5">
                • Live Kitchen Tracking
              </span>
              <span className="rounded-full border border-[#E6DDD0] bg-[#FFFDF9] px-3.5 py-1.5">
                • Veg, Non-Veg & Starters
              </span>
            </div>
          </div>

          {/* Right Customer Login Card */}
          <div className="rounded-3xl border border-[#E6DDD0] bg-[#FFFDF9] p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EDE2] text-[#B87333]">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-serif text-2xl font-semibold">
                  Customer Check-In
                </h3>
                <p className="text-xs text-[#7B5D43]">
                  Enter your details or continue directly to your table
                </p>
              </div>
            </div>

            <form onSubmit={handleCustomerContinue} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav (or leave blank for Guest)"
                  className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1713] placeholder-[#A39386] focus:border-[#B87333] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1713] placeholder-[#A39386] focus:border-[#B87333] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                  Select Your Table
                </label>
                <div className="relative mt-1.5">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B87333]" />
                  <select
                    value={selectedTable}
                    onChange={(e) => setSelectedTable(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] py-2.5 pr-4 pl-10 text-sm font-medium text-[#1F1713] focus:border-[#B87333] focus:outline-none"
                  >
                    {activeTables.map((t) => (
                      <option key={t.id} value={t.tableNumber}>
                        {t.displayName} — {t.zone} ({t.capacity} seats)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-between rounded-xl bg-[#1F1713] px-5 py-3.5 text-sm font-semibold text-[#FAF7F2] shadow-sm transition hover:bg-[#332721]"
              >
                <span>Continue to Menu ({selectedTable})</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Subtle Staff Access Footer */}
      <footer className="border-t border-[#E6DDD0] bg-[#FFFDF9] px-5 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 text-xs text-[#7B5D43]">
          <span>© {new Date().getFullYear()} The Velvet Cup • Caféverse</span>
          <div className="flex items-center gap-4">
            <Link
              to="/merchant/login"
              className="font-medium hover:text-[#1F1713] underline underline-offset-4"
            >
              Merchant Login
            </Link>
            <Link
              to="/admin"
              className="font-medium hover:text-[#1F1713] underline underline-offset-4"
            >
              Admin Portal
            </Link>
            <Link
              to="/kitchen/login"
              className="inline-flex items-center gap-1 font-medium hover:text-[#1F1713] underline underline-offset-4"
            >
              <ChefHat className="h-3.5 w-3.5" />
              Kitchen KDS
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
