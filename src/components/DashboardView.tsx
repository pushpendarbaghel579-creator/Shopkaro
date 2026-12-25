import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  ChevronRight,
  ClipboardList,
  Flame,
  Headphones,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useShopNest } from '../context/ShopNestContext';
import { HERO_BANNER_IMAGE, SALES_TREND_30D, SALES_TREND_7D } from '../data/seedCatalog';
import { OrderRecord, OrderStatus, ProductItem, WorkspaceSection } from '../types/shopnest';
import { computeCategoryStats, formatCurrency, getDiscountedPrice } from '../utils/commerce';
import { ProductMedia } from './CategoryArt';

interface DashboardViewProps {
  onOpenAddProduct: () => void;
  onSelectOrder: (order: OrderRecord) => void;
  onSelectCategory: (categoryName: string) => void;
  onNavigate: (section: WorkspaceSection) => void;
  onSelectProduct: (product: ProductItem) => void;
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  Processing: 'bg-amber-50 text-amber-700',
  Shipped: 'bg-sky-50 text-sky-700',
  Delivered: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-rose-50 text-rose-700',
  'Return Requested': 'bg-purple-50 text-purple-700',
};

const NOTIF_ICON = {
  order: { bg: 'bg-emerald-500', Icon: ShoppingBag },
  alert: { bg: 'bg-orange-500', Icon: Flame },
  payment: { bg: 'bg-violet-600', Icon: Wallet },
  delivery: { bg: 'bg-amber-400', Icon: Star },
  shipping: { bg: 'bg-sky-500', Icon: ClipboardList },
  offer: { bg: 'bg-pink-500', Icon: Tag },
};

const GROWTH_LABELS = ['12.5%', '8.7%', '10.3%', '16.5%', '9.2%', '7.8%'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenAddProduct,
  onSelectOrder,
  onSelectCategory,
  onNavigate,
  onSelectProduct,
}) => {
  const {
    categories,
    products,
    orders,
    notifications,
    markNotificationRead,
    isLiveCloud,
    signInWithGoogle,
  } = useShopNest();

  const [range, setRange] = useState<'7d' | '30d'>('7d');

  const categoryStats = useMemo(
    () => computeCategoryStats(categories.slice(0, 6), products, orders),
    [categories, products, orders],
  );

  const totalRevenue = useMemo(() => {
    const orderRev = orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((acc, o) => acc + o.totalAmount, 0);
    return range === '7d' ? Math.max(orderRev, 248750) : Math.max(orderRev * 4, 942100);
  }, [orders, range]);

  const bestSellers = useMemo(
    () => [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 6),
    [products],
  );

  const trendData = range === '7d' ? SALES_TREND_7D : SALES_TREND_30D;
  const recentOrders = orders.slice(0, 5);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_304px]">
      {/* Center Primary Column */}
      <div className="min-w-0 space-y-4">
        {!isLiveCloud && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-violet-50/90 px-4 py-2 text-[12px] text-[#171632] ring-1 ring-violet-200/70">
            <span className="truncate">
              Preview mode — sign in with Google to sync products, orders, and payouts to your live cloud database.
            </span>
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="shrink-0 whitespace-nowrap rounded-lg bg-violet-600 px-3 py-1 text-[11.5px] font-semibold text-white transition hover:bg-violet-700"
            >
              Connect Cloud DB
            </button>
          </div>
        )}

        {/* Hero Banner matching reference gradient & composition */}
        <section className="shopnest-hero-gradient relative overflow-hidden rounded-2xl text-white shadow-lg shadow-fuchsia-600/15">
          <img
            src={HERO_BANNER_IMAGE}
            alt="Curated fashion, headphones, smartwatch, sneakers, and skincare showcase"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right opacity-95 sm:w-[76%]"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(92deg, rgba(126,34,206,0.96) 0%, rgba(190,24,149,0.88) 38%, rgba(236,72,153,0.22) 66%, rgba(251,146,60,0.08) 100%)',
            }}
          />
          <div className="relative z-10 flex min-h-[164px] flex-col justify-center px-6 py-5 sm:px-7">
            <h1 className="font-display max-w-md text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-[32px] [text-wrap:balance]">
              Make Your Store Stand Out!
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 text-[13px] font-medium text-white/95">
              <span>More Products</span>
              <span aria-hidden="true">·</span>
              <span>More Customers</span>
              <span aria-hidden="true">·</span>
              <span>More Sales</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenAddProduct}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4.5 py-2 text-[12.5px] font-bold text-[#171632] shadow-md transition hover:scale-[1.02] hover:bg-slate-50 active:scale-[0.99] whitespace-nowrap"
              >
                <span>Add New Product</span>
                <ArrowRight className="h-3.5 w-3.5 text-violet-600" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('storefront')}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-4 py-2 text-[12.5px] font-semibold text-white backdrop-blur-sm transition hover:bg-white/28 whitespace-nowrap"
              >
                Open Shop
              </button>
            </div>
          </div>
        </section>

        {/* 6 Pastel Category Stat Tiles */}
        <section aria-label="Category sales summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categoryStats.map((cat, idx) => (
            <button
              key={cat.categoryId}
              type="button"
              onClick={() => onSelectCategory(cat.name)}
              style={{ backgroundColor: cat.tint }}
              className="shopnest-card-hover group flex flex-col rounded-2xl p-2.5 text-left ring-1 ring-black/[0.04]"
            >
              <ProductMedia
                category={cat.name}
                alt={cat.name}
                className="mx-auto mb-2 h-16 w-full rounded-xl ring-1 ring-black/[0.04]"
                imgClassName="h-full w-full object-cover"
              />
              <span className="px-0.5 text-[10.5px] font-medium text-slate-600">Total Sold</span>
              <span className="font-mono-num px-0.5 text-[20px] font-extrabold leading-tight text-[#171632]">
                {(cat.sold * 8 + (idx === 0 ? 505 : idx === 1 ? 10 : idx === 2 ? 20 : 12)).toLocaleString('en-IN')}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 px-0.5 text-[10.5px] font-semibold text-emerald-700">
                <TrendingUp className="h-3 w-3" />
                <span>{GROWTH_LABELS[idx % GROWTH_LABELS.length]}</span>
              </span>
              <span className="px-0.5 text-[10px] text-slate-500">vs. last 7 days</span>
              <div
                className="mt-2 flex items-center justify-between border-t border-black/[0.06] px-0.5 pt-1.5 text-[11px] font-bold"
                style={{ color: cat.accent }}
              >
                <span className="truncate">{cat.name === 'Beauty & Health' ? 'Beauty' : cat.name}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </section>

        {/* Split Row: Sales Overview Chart + Best Selling Products */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.92fr)]">
          {/* Sales Overview */}
          <div className="shopnest-card flex flex-col p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[17px] font-bold text-[#171632]">Sales Overview</h2>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#F1F3F9] p-1">
                <Calendar className="ml-2 h-3.5 w-3.5 text-slate-500" />
                <button
                  type="button"
                  onClick={() => setRange('7d')}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition whitespace-nowrap ${
                    range === '7d' ? 'bg-white text-[#171632] shadow-sm' : 'text-slate-600 hover:text-[#171632]'
                  }`}
                >
                  Last 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setRange('30d')}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition whitespace-nowrap ${
                    range === '30d' ? 'bg-white text-[#171632] shadow-sm' : 'text-slate-600 hover:text-[#171632]'
                  }`}
                >
                  30 Days
                </button>
              </div>
            </div>

            <div className="mt-3">
              <p className="text-[12px] font-medium text-slate-500">Total Revenue</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono-num text-[26px] font-extrabold tracking-tight text-[#171632]">
                  {formatCurrency(totalRevenue)}
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11.5px] font-bold text-emerald-700">
                  ↑ {range === '7d' ? '12.5%' : '18.4%'}
                </span>
                <span className="text-[12px] font-medium text-slate-500">
                  vs. previous {range === '7d' ? '7 days' : '30 days'}
                </span>
              </div>
            </div>

            {/* Category legend chips */}
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {[
                { label: 'Fashion', val: 832, color: '#E11D74', bg: '#FDE8EE' },
                { label: 'Electronics', val: 621, color: '#2563EB', bg: '#E8F2FF' },
                { label: 'Watches', val: 412, color: '#D97706', bg: '#FFF4DF' },
                { label: 'Shoes', val: 398, color: '#059669', bg: '#E6F7F0' },
                { label: 'Beauty', val: 268, color: '#7C3AED', bg: '#F0EBFB' },
              ].map((m) => (
                <div key={m.label} className="rounded-xl px-2.5 py-2" style={{ backgroundColor: m.bg }}>
                  <div className="truncate text-[10.5px] font-semibold" style={{ color: m.color }}>
                    {m.label}
                  </div>
                  <div className="font-mono-num text-[13px] font-bold text-[#171632]">
                    {m.val} <span className="font-sans text-[10px] font-normal text-slate-500">sold</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 h-[215px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF3" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 8px 24px -6px rgba(23,22,55,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="Fashion" stroke="#E11D74" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Electronics" stroke="#2563EB" strokeWidth={2.2} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="Watches" stroke="#F59E0B" strokeWidth={2.2} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="Shoes" stroke="#10B981" strokeWidth={2.2} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="Beauty" stroke="#7C3AED" strokeWidth={2.2} dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Best Selling Products */}
          <div className="shopnest-card flex flex-col p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-bold text-[#171632]">Best Selling Products</h2>
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-violet-600 hover:underline whitespace-nowrap"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {bestSellers.map((prod, idx) => (
                <button
                  key={prod.productId}
                  type="button"
                  onClick={() => onSelectProduct(prod)}
                  className="flex w-full items-center gap-3 py-2.5 text-left transition hover:bg-slate-50/80 rounded-xl px-1.5 -mx-1.5"
                >
                  <ProductMedia
                    imageUrl={prod.imageUrl}
                    category={prod.category}
                    alt={prod.productName}
                    className="h-11 w-11 shrink-0 rounded-xl bg-slate-50"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-[#171632]">
                      {prod.productName}
                    </div>
                    <div className="text-[11.5px] text-slate-500">
                      <span className="font-mono-num">{prod.soldCount}</span> sold
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-[12.5px] font-bold text-[#171632]">
                      {formatCurrency(getDiscountedPrice(prod.price, prod.discount))}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-600">
                      ↑ {[15, 12, 9, 8, 6, 5][idx % 6]}%
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom Row: Recent Orders Table + Special Offer Banner */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.92fr)]">
          {/* Recent Orders */}
          <div className="shopnest-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-bold text-[#171632]">Recent Orders</h2>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-violet-600 hover:underline whitespace-nowrap"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-slate-100 text-[11.5px] font-semibold text-slate-500">
                    <th className="py-2.5 pr-3">Order ID</th>
                    <th className="py-2.5 pr-3">Product</th>
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3 text-right">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80">
                  {recentOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                        No orders yet. Place a test order from the Shop Store!
                      </td>
                    </tr>
                  ) : (
                    recentOrders.map((ord) => (
                      <tr key={ord.orderId} className="transition hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-mono-num font-semibold text-[#171632]">
                          #{ord.orderId}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <ProductMedia
                              imageUrl={ord.productImage}
                              category={ord.category}
                              alt={ord.productName}
                              className="h-7 w-7 shrink-0 rounded-lg"
                            />
                            <span className="max-w-[130px] truncate font-medium text-[#171632]">
                              {ord.productName}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{ord.customerName}</td>
                        <td className="py-2.5 pr-3 text-right font-mono-num font-semibold text-[#171632] whitespace-nowrap">
                          {formatCurrency(ord.totalAmount)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLE[ord.orderStatus]}`}>
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectOrder(ord)}
                            className="inline-flex items-center gap-0.5 font-semibold text-violet-600 hover:text-violet-800 whitespace-nowrap"
                          >
                            View <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Special Offer Card + Trust Strip */}
          <div className="flex flex-col gap-3">
            <div className="shopnest-offer-gradient relative flex-1 overflow-hidden rounded-2xl p-5 text-white shadow-lg shadow-pink-500/15">
              <img
                src={HERO_BANNER_IMAGE}
                alt="Trending products sale"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute -right-6 bottom-0 h-full w-48 object-cover object-right opacity-65 mix-blend-lighten"
              />
              <div className="relative z-10 flex h-full flex-col justify-between">
                <div>
                  <span className="text-[12px] font-semibold text-pink-100">Special Offer</span>
                  <h3 className="font-display mt-1 text-[26px] font-extrabold leading-tight">
                    Up to 50% Off
                  </h3>
                  <p className="mt-1 text-[13px] text-pink-50/90">On Trending Products</p>
                </div>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('storefront')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-rose-600 shadow-sm transition hover:bg-rose-50"
                  >
                    Shop Now <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="shopnest-card grid grid-cols-3 divide-x divide-slate-100 px-2 py-3 text-center">
              <div className="flex flex-col items-center gap-1 px-1">
                <ShieldCheck className="h-4 w-4 text-rose-500" />
                <span className="text-[10.5px] font-semibold text-[#171632]">Secure Payments</span>
              </div>
              <div className="flex flex-col items-center gap-1 px-1">
                <RotateCcw className="h-4 w-4 text-violet-600" />
                <span className="text-[10.5px] font-semibold text-[#171632]">Easy Returns</span>
              </div>
              <div className="flex flex-col items-center gap-1 px-1">
                <Headphones className="h-4 w-4 text-sky-600" />
                <span className="text-[10.5px] font-semibold text-[#171632]">24/7 Support</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right Rail matching reference */}
      <aside className="space-y-4">
        {/* Notifications Feed */}
        <div className="shopnest-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-[#171632]">Notifications</h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-violet-600 hover:underline whitespace-nowrap"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-2.5 space-y-2">
            {notifications.slice(0, 4).map((n) => {
              const meta = NOTIF_ICON[n.kind] || NOTIF_ICON.order;
              const Icon = meta.Icon;
              return (
                <button
                  key={n.notificationId}
                  type="button"
                  onClick={() => markNotificationRead(n.notificationId)}
                  className="group flex w-full items-start gap-2.5 rounded-xl p-1 text-left transition hover:bg-slate-50"
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white ${meta.bg}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-[12px] font-bold ${n.read ? 'text-slate-600' : 'text-[#171632]'}`}>
                      {n.title}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {n.message}
                    </div>
                  </div>
                  <ChevronRight className="mt-2 h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-violet-500" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Top Categories 2x3 Grid */}
        <div className="shopnest-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-[#171632]">Top Categories</h2>
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-violet-600 hover:underline whitespace-nowrap"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {categoryStats.slice(0, 6).map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                style={{ backgroundColor: cat.tint }}
                className="shopnest-card-hover flex flex-col items-start rounded-xl p-1.5 text-left ring-1 ring-black/[0.03]"
              >
                <ProductMedia
                  category={cat.name}
                  alt={cat.name}
                  className="mb-1 h-12 w-full rounded-lg"
                  imgClassName="h-full w-full object-cover"
                />
                <span className="w-full truncate text-[10.5px] font-bold text-[#171632]">
                  {cat.name.split(' ')[0]}
                </span>
                <span className="font-mono-num text-[10.5px] font-bold" style={{ color: cat.accent }}>
                  {cat.sharePercent}%
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions 2x2 Grid */}
        <div className="shopnest-card p-4">
          <h2 className="font-display text-[15px] font-bold text-[#171632]">Quick Actions</h2>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="shopnest-card-hover flex flex-col items-start gap-1.5 rounded-xl bg-[#FFEBF0] p-2.5 text-left"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E11D74] text-white">
                <Plus className="h-4 w-4" />
              </span>
              <span className="text-[11.5px] font-bold text-[#171632]">Add Product</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="shopnest-card-hover flex flex-col items-start gap-1.5 rounded-xl bg-[#F0EBFB] p-2.5 text-left"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7C3AED] text-white">
                <ClipboardList className="h-4 w-4" />
              </span>
              <span className="text-[11.5px] font-bold text-[#171632]">Manage Orders</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('promotions')}
              className="shopnest-card-hover flex flex-col items-start gap-1.5 rounded-xl bg-[#FFF4DF] p-2.5 text-left"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F97316] text-white">
                <Tag className="h-4 w-4" />
              </span>
              <span className="text-[11.5px] font-bold text-[#171632]">Run Promotion</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="shopnest-card-hover flex flex-col items-start gap-1.5 rounded-xl bg-[#E8F2FF] p-2.5 text-left"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-white">
                <BarChart3 className="h-4 w-4" />
              </span>
              <span className="text-[11.5px] font-bold text-[#171632]">View Reports</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
