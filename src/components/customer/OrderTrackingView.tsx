import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Coffee,
  Sparkles,
} from 'lucide-react';
import { formatINR, formatTimeShort } from '../../lib/format';
import type { Order, OrderStatus } from '../../types/cafeverse';

interface OrderTrackingViewProps {
  order: Order;
  onBackToMenu: () => void;
}

const TIMELINE_STEPS: {
  id: string;
  label: string;
  subtitle: string;
  statuses: OrderStatus[];
}[] = [
  {
    id: 'placed',
    label: 'Order Placed',
    subtitle: 'Sent securely from your table',
    statuses: ['PENDING_CONFIRMATION', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'],
  },
  {
    id: 'waiting',
    label: 'Waiting for Café Confirmation',
    subtitle: 'Merchant is reviewing your order',
    statuses: ['PENDING_CONFIRMATION', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'],
  },
  {
    id: 'confirmed',
    label: 'Order Confirmed',
    subtitle: 'Sent to our baristas & kitchen',
    statuses: ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'],
  },
  {
    id: 'preparing',
    label: 'Preparing Your Food',
    subtitle: 'Crafted fresh to order',
    statuses: ['PREPARING', 'READY', 'COMPLETED'],
  },
  {
    id: 'ready',
    label: 'Ready to Serve',
    subtitle: 'On its way to your table',
    statuses: ['READY', 'COMPLETED'],
  },
  {
    id: 'completed',
    label: 'Completed',
    subtitle: 'Enjoy your time at The Velvet Cup',
    statuses: ['COMPLETED'],
  },
];

function getStatusBanner(status: OrderStatus, tableNumber: string) {
  switch (status) {
    case 'PENDING_CONFIRMATION':
      return {
        title: 'Waiting for Café Confirmation',
        description:
          'Your order has been received. Waiting for café confirmation.',
        icon: Clock,
        tone: 'bg-amber-50 border-amber-200 text-amber-900',
        iconTone: 'text-amber-600 bg-amber-100',
      };
    case 'CONFIRMED':
      return {
        title: 'Order Confirmed',
        description: `The Velvet Cup has confirmed your order for ${tableNumber} and queued it for the kitchen.`,
        icon: CheckCircle2,
        tone: 'bg-sky-50 border-sky-200 text-sky-950',
        iconTone: 'text-sky-600 bg-sky-100',
      };
    case 'PREPARING':
      return {
        title: 'Your Order is Being Prepared',
        description:
          'Our baristas and kitchen team are crafting your items right now.',
        icon: ChefHat,
        tone: 'bg-[#F7EFE4] border-[#B87333]/30 text-[#1F1713]',
        iconTone: 'text-[#B87333] bg-[#EFE3D0]',
      };
    case 'READY':
      return {
        title: 'Ready to Serve!',
        description: `Your order is freshly plated and heading to ${tableNumber}.`,
        icon: Bell,
        tone: 'bg-emerald-50 border-emerald-200 text-emerald-950',
        iconTone: 'text-emerald-600 bg-emerald-100',
      };
    case 'COMPLETED':
      return {
        title: 'Order Served & Completed',
        description: 'Thank you for dining with us. Hope you love every sip & bite!',
        icon: Sparkles,
        tone: 'bg-emerald-50/70 border-emerald-200 text-emerald-950',
        iconTone: 'text-emerald-700 bg-emerald-100',
      };
    case 'REJECTED':
      return {
        title: 'Order Could Not Be Fulfilled',
        description:
          'The café was unable to accept this order. Please see the reason below.',
        icon: AlertCircle,
        tone: 'bg-red-50 border-red-200 text-red-950',
        iconTone: 'text-red-600 bg-red-100',
      };
  }
}

export function OrderTrackingView({
  order,
  onBackToMenu,
}: OrderTrackingViewProps) {
  const banner = getStatusBanner(order.status, order.tableNumber);
  const BannerIcon = banner.icon;

  const getActiveIndex = (status: OrderStatus): number => {
    switch (status) {
      case 'PENDING_CONFIRMATION':
        return 1;
      case 'CONFIRMED':
        return 2;
      case 'PREPARING':
        return 3;
      case 'READY':
        return 4;
      case 'COMPLETED':
        return 5;
      default:
        return 0;
    }
  };

  const activeIdx = getActiveIndex(order.status);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-24">
      <button
        onClick={onBackToMenu}
        className="inline-flex items-center gap-2 rounded-full border border-[#E2D8CA] bg-white px-4 py-2 text-xs font-medium text-[#1F1713] shadow-2xs transition hover:bg-[#F2ECE3]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Menu
      </button>

      {/* Order Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-5 rounded-3xl border border-[#E6DDD0] bg-[#FFFDF9] p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE7DB] pb-5">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#8C6239]">
              Live Order Tracking
            </span>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1F1713]">
              Order #{order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-[#5C4D44]">
              Placed at {formatTimeShort(order.createdAt)} • Table{' '}
              <span className="font-semibold text-[#1F1713]">
                {order.tableNumber}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-[#FAF7F2] px-4 py-2.5 border border-[#E6DDD0]">
            <Clock className="h-4 w-4 text-[#B87333]" />
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-[#7B5D43]">
                Est. Prep Time
              </p>
              <p className="text-sm font-semibold text-[#1F1713]">
                ~{order.estimatedPrepTime} mins
              </p>
            </div>
          </div>
        </div>

        {/* Live Status Banner */}
        <div className={`mt-5 flex items-start gap-3.5 rounded-2xl border p-4 ${banner.tone}`}>
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${banner.iconTone}`}>
            <BannerIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">{banner.title}</h2>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90">
              {banner.description}
            </p>
            {order.status === 'REJECTED' && order.rejectionReason && (
              <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-xs font-medium text-red-800">
                Reason: {order.rejectionReason}
              </p>
            )}
          </div>
        </div>

        {/* 6-Step Real-time Progress Timeline */}
        {order.status !== 'REJECTED' && (
          <div className="mt-7 space-y-0">
            {TIMELINE_STEPS.map((step, index) => {
              const isCompleted = index < activeIdx || order.status === 'COMPLETED';
              const isCurrent = index === activeIdx && order.status !== 'COMPLETED';
              const isLast = index === TIMELINE_STEPS.length - 1;

              return (
                <div key={step.id} className="relative flex gap-4 pb-6 last:pb-0">
                  {!isLast && (
                    <div
                      className={`absolute top-7 left-3.5 h-[calc(100%-20px)] w-0.5 transition-colors duration-500 ${
                        isCompleted ? 'bg-[#B87333]' : 'bg-[#E6DDD0]'
                      }`}
                    />
                  )}
                  <div
                    className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                      isCompleted
                        ? 'border-[#B87333] bg-[#B87333] text-white'
                        : isCurrent
                        ? 'border-[#B87333] bg-[#FAF7F2] text-[#B87333] ring-4 ring-[#B87333]/15'
                        : 'border-[#E2D8CA] bg-white text-[#C0B2A3]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : isCurrent ? (
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#B87333]" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D8CBB8]" />
                    )}
                  </div>
                  <div className="-mt-0.5">
                    <p
                      className={`text-sm font-medium ${
                        isCompleted || isCurrent
                          ? 'text-[#1F1713]'
                          : 'text-[#9C8D80]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="text-xs text-[#7B5D43]">{step.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Order Items Receipt */}
      <div className="mt-5 rounded-3xl border border-[#E6DDD0] bg-[#FFFDF9] p-6 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
          <Coffee className="h-3.5 w-3.5 text-[#B87333]" />
          Order Summary
        </div>
        <div className="mt-4 divide-y divide-[#EFE7DB]">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-start justify-between py-3 first:pt-0 last:pb-0">
              <div>
                <p className="text-sm font-medium text-[#1F1713]">
                  <span className="mr-1.5 font-semibold text-[#B87333]">
                    {item.quantity}×
                  </span>
                  {item.itemName}
                </p>
                {item.customizations.length > 0 && (
                  <p className="mt-0.5 text-xs text-[#7B5D43]">
                    {item.customizations.map((c) => c.optionLabel).join(' • ')}
                  </p>
                )}
                {item.addOns.length > 0 && (
                  <p className="text-xs text-[#8C6239]">
                    +{item.addOns.map((a) => a.label).join(', ')}
                  </p>
                )}
              </div>
              <span className="text-sm font-medium text-[#1F1713]">
                {formatINR(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-1.5 border-t border-[#E6DDD0] pt-4 text-sm">
          <div className="flex justify-between text-[#5C4D44]">
            <span>Subtotal</span>
            <span>{formatINR(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#5C4D44]">
            <span>GST</span>
            <span>{formatINR(order.tax)}</span>
          </div>
          <div className="flex justify-between pt-1.5 text-base font-semibold text-[#1F1713]">
            <span>Total</span>
            <span>{formatINR(order.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
