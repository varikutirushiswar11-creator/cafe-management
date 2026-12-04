import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChefHat,
  Coffee,
  LayoutDashboard,
  QrCode,
  Radio,
  Sparkles,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/backend';

export function PortalPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1713]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1F1713] text-[#D49A5A] shadow-md">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#8C6239]">
                Caféverse Ecosystem
              </span>
              <h1 className="font-serif text-3xl font-semibold leading-none">
                The Velvet Cup
              </h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-[#D8CBB8] bg-[#FFFDF9] px-4 py-1.5 text-xs font-medium text-[#5C4D44]">
            <Radio className="h-3.5 w-3.5 text-emerald-600" />
            {isSupabaseConfigured
              ? 'Connected to Supabase Realtime'
              : 'Demo Mode • Real-Time Cross-Tab Sync Active'}
          </span>
        </div>

        <div className="mt-12 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE7DB] px-3 py-1 text-xs font-semibold text-[#8C6239]">
            <Sparkles className="h-3.5 w-3.5" />
            Three Interconnected Applications
          </span>
          <h2 className="mt-4 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
            From table QR scan to kitchen pass, synchronized in real time.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#5C4D44]">
            Open any two or all three interfaces in separate browser tabs to
            experience live order placement, merchant confirmation, kitchen
            preparation, and customer tracking on a single shared database.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* App A: Customer */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#E6DDD0] bg-[#FFFDF9] p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5EDE2] text-[#B87333]">
                <QrCode className="h-6 w-6" />
              </div>
              <span className="mt-4 inline-block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8C6239]">
                Application A • /customer
              </span>
              <h3 className="mt-1 font-serif text-2xl font-semibold">
                Customer Experience
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C4D44]">
                Mobile-first editorial café menu with automatic QR table
                identification, dish customization, cart checkout, and 6-step
                live order tracking.
              </p>
            </div>
            <div className="mt-6 space-y-2">
              <Link
                to="/customer?table=T08"
                className="flex w-full items-center justify-between rounded-xl bg-[#1F1713] px-4 py-3 text-xs font-semibold text-[#FAF7F2] transition hover:bg-[#332721]"
              >
                <span>Open as Table 08</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/customer"
                className="flex w-full items-center justify-center rounded-xl border border-[#E2D8CA] bg-white px-4 py-2 text-xs font-medium text-[#5C4D44] hover:bg-[#FAF7F2]"
              >
                Pick Another Table QR
              </Link>
            </div>
          </div>

          {/* App B: Merchant */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-900">
                <LayoutDashboard className="h-6 w-6" />
              </div>
              <span className="mt-4 inline-block font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Application B • /merchant
              </span>
              <h3 className="mt-1 text-xl font-bold text-slate-900">
                Merchant Dashboard
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Linear & Stripe-inspired operations console: approve or reject
                incoming orders, manage menu availability, generate table QR
                cards, and view analytics.
              </p>
            </div>
            <div className="mt-6">
              <Link
                to="/merchant"
                className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <span>Open Merchant Console</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* App C: Kitchen */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#232A35] bg-[#0B0D10] p-6 text-slate-100 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                <ChefHat className="h-6 w-6" />
              </div>
              <span className="mt-4 inline-block font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Application C • /kitchen
              </span>
              <h3 className="mt-1 text-xl font-bold text-white">
                Kitchen Display System
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                High-contrast dark KDS built for kitchen monitors. Receives only
                confirmed orders, tracks elapsed prep timers, and updates order
                readiness in one tap.
              </p>
            </div>
            <div className="mt-6">
              <Link
                to="/kitchen"
                className="flex w-full items-center justify-between rounded-xl bg-amber-500 px-4 py-3 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
              >
                <span>Open Kitchen KDS</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
