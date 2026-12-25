import React, { useMemo, useState } from 'react';
import {
  Check,
  CloudUpload,
  Download,
  Edit3,
  Heart,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useShopNest } from '../context/ShopNestContext';
import {
  OrderRecord,
  OrderStatus,
  ProductItem,
  SellerProfile,
} from '../types/shopnest';
import {
  calculateCommission,
  computeCategoryStats,
  formatCurrency,
  getDiscountedPrice,
} from '../utils/commerce';
import { ProductMedia } from './CategoryArt';
import { SALES_TREND_30D, SALES_TREND_7D } from '../data/seedCatalog';

const STATUS_BADGE: Record<OrderStatus, string> = {
  Processing: 'bg-amber-50 text-amber-700',
  Shipped: 'bg-sky-50 text-sky-700',
  Delivered: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-rose-50 text-rose-700',
  'Return Requested': 'bg-purple-50 text-purple-700',
};

export const ProductsView: React.FC<{
  searchQuery: string;
  onAdd: () => void;
  onEdit: (p: ProductItem) => void;
}> = ({ searchQuery, onAdd, onEdit }) => {
  const { products, categories, deleteProduct } = useShopNest();
  const [catFilter, setCatFilter] = useState('All');

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (!q) return true;
      return `${p.productName} ${p.brand} ${p.category}`.toLowerCase().includes(q);
    });
  }, [products, catFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171632]">Products & Inventory</h1>
          <p className="text-xs text-slate-500">{products.length} catalog items across {categories.length} categories</p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Add New Product
        </button>
      </div>

      <div className="shopnest-card p-4 flex flex-wrap gap-2">
        {['All', ...categories.map((c) => c.name)].map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setCatFilter(name)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              catFilter === name ? 'bg-[#171637] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="shopnest-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                <th className="px-5 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Discount</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Sold</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    No products found. Click Add New Product to create one.
                  </td>
                </tr>
              ) : (
                rows.map((p) => (
                  <tr key={p.productId} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <ProductMedia
                          imageUrl={p.imageUrl}
                          category={p.category}
                          alt={p.productName}
                          className="h-10 w-10 shrink-0 rounded-xl"
                        />
                        <div>
                          <div className="font-semibold text-[#171632]">{p.productName}</div>
                          <div className="text-[11px] text-slate-500">{p.brand}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.category}</td>
                    <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#171632]">
                      {formatCurrency(getDiscountedPrice(p.price, p.discount))}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-rose-600">{p.discount}%</td>
                    <td className={`px-4 py-3 text-right font-mono-num font-semibold ${p.stock < 10 ? 'text-amber-600' : 'text-[#171632]'}`}>
                      {p.stock}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-600">{p.soldCount}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        p.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : p.status === 'draft'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-rose-50 text-rose-700'
                      }`}>
                        {p.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(p)}
                          aria-label={`Edit ${p.productName}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.productId)}
                          aria-label={`Delete ${p.productName}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const OrdersView: React.FC<{
  searchQuery: string;
  onSelectOrder: (o: OrderRecord) => void;
}> = ({ searchQuery, onSelectOrder }) => {
  const { orders } = useShopNest();
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.orderStatus !== statusFilter) return false;
      if (!q) return true;
      return `${o.orderId} ${o.customerName} ${o.productName} ${o.trackingId}`.toLowerCase().includes(q);
    });
  }, [orders, statusFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">Orders & Delivery Tracking</h1>
        <p className="text-xs text-slate-500">Manage fulfillment, tracking IDs, returns, cancellations, and invoices</p>
      </div>

      <div className="shopnest-card flex flex-wrap gap-2 p-4">
        {(['All', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Return Requested'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              statusFilter === s ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="shopnest-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                <th className="px-5 py-3">Order ID</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Tracking ID</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                rows.map((o) => (
                  <tr key={o.orderId} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono-num font-bold text-[#171632]">#{o.orderId}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ProductMedia
                          imageUrl={o.productImage}
                          category={o.category}
                          alt={o.productName}
                          className="h-9 w-9 shrink-0 rounded-lg"
                        />
                        <span className="max-w-[160px] truncate font-medium text-[#171632]">{o.productName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{o.customerName}</td>
                    <td className="px-4 py-3 text-slate-600">{o.paymentMethod}</td>
                    <td className="px-4 py-3 font-mono-num text-xs text-slate-500">{o.trackingId}</td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-[#171632]">
                      {formatCurrency(o.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${STATUS_BADGE[o.orderStatus]}`}>
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectOrder(o)}
                        className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const CustomersView: React.FC = () => {
  const { orders } = useShopNest();
  const customers = useMemo(() => {
    const map = new Map<string, { name: string; orders: number; spend: number; address: string; lastOrder: string }>();
    for (const o of orders) {
      const existing = map.get(o.customerName);
      if (existing) {
        existing.orders += 1;
        existing.spend += o.totalAmount;
        if (o.createdAt > existing.lastOrder) existing.lastOrder = o.createdAt;
      } else {
        map.set(o.customerName, {
          name: o.customerName,
          orders: 1,
          spend: o.totalAmount,
          address: o.deliveryAddress,
          lastOrder: o.createdAt,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.spend - a.spend);
  }, [orders]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">Customers</h1>
        <p className="text-xs text-slate-500">Order history and lifetime value aggregated from active orders</p>
      </div>
      <div className="shopnest-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                <th className="px-5 py-3">Customer</th>
                <th className="px-4 py-3">Delivery Area</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-5 py-3 text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-500">
                    Customer records appear automatically after orders are placed.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.name} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-semibold text-[#171632]">{c.name}</td>
                    <td className="px-4 py-3 text-slate-500 truncate max-w-[260px]">{c.address}</td>
                    <td className="px-4 py-3 text-right font-mono-num">{c.orders}</td>
                    <td className="px-5 py-3 text-right font-mono-num font-bold text-[#171632]">
                      {formatCurrency(c.spend)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const SellersView: React.FC = () => {
  const { sellers, updateSellerStatus } = useShopNest();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">Seller Management</h1>
        <p className="text-xs text-slate-500">Store verification, commission rates, sales, and payout status</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sellers.map((s) => (
          <div key={s.sellerId} className="shopnest-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#171632]">{s.shopName}</h2>
                <p className="text-xs text-slate-500">{s.address}</p>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                  s.verificationStatus === 'verified'
                    ? 'bg-emerald-50 text-emerald-700'
                    : s.verificationStatus === 'pending'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                }`}
              >
                {s.verificationStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F4F5FA] p-3 text-xs">
              <div>
                <span className="text-slate-500">Total Sales</span>
                <div className="font-mono-num font-bold text-[#171632]">{formatCurrency(s.totalSales)}</div>
              </div>
              <div>
                <span className="text-slate-500">Net Earnings</span>
                <div className="font-mono-num font-bold text-emerald-700">{formatCurrency(s.earnings)}</div>
              </div>
              <div>
                <span className="text-slate-500">Commission</span>
                <div className="font-mono-num font-semibold">{s.commissionRate}%</div>
              </div>
              <div>
                <span className="text-slate-500">Payout</span>
                <div className="font-semibold capitalize">{s.payoutStatus}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {s.verificationStatus !== 'verified' && (
                <button
                  type="button"
                  onClick={() => updateSellerStatus(s.sellerId, 'verified', s.payoutStatus)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" /> Verify
                </button>
              )}
              {s.payoutStatus !== 'paid' && (
                <button
                  type="button"
                  onClick={() =>
                    updateSellerStatus(
                      s.sellerId,
                      s.verificationStatus,
                      'paid' as SellerProfile['payoutStatus'],
                    )
                  }
                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                >
                  Mark Payout Paid
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PromotionsView: React.FC = () => {
  const { promotions, addPromotion, togglePromotion, deletePromotion } = useShopNest();
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountPercent, setDiscountPercent] = useState('15');
  const [minOrderAmount, setMinOrderAmount] = useState('1000');
  const [expiresAt, setExpiresAt] = useState('2026-12-31');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !title.trim()) return;
    await addPromotion({
      code,
      title,
      discountPercent: Number(discountPercent),
      minOrderAmount: Number(minOrderAmount),
      expiresAt,
    });
    setCode('');
    setTitle('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">Promotions & Offers</h1>
        <p className="text-xs text-slate-500">Create coupon codes that customers can apply directly inside the shopping cart</p>
      </div>

      <form onSubmit={handleCreate} className="shopnest-card grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="text"
          required
          placeholder="Coupon code (e.g. SAVE25)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="rounded-xl border border-slate-200 px-3 py-2 font-mono-num text-xs uppercase focus:outline-none focus:ring-2 focus:ring-violet-500/35"
        />
        <input
          type="text"
          required
          placeholder="Offer title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/35"
        />
        <input
          type="number"
          min={1}
          max={80}
          value={discountPercent}
          onChange={(e) => setDiscountPercent(e.target.value)}
          placeholder="Discount %"
          className="rounded-xl border border-slate-200 px-3 py-2 font-mono-num text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/35"
        />
        <input
          type="number"
          min={0}
          value={minOrderAmount}
          onChange={(e) => setMinOrderAmount(e.target.value)}
          placeholder="Min Order (Rs.)"
          className="rounded-xl border border-slate-200 px-3 py-2 font-mono-num text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/35"
        />
        <button
          type="submit"
          className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110"
        >
          Create Offer
        </button>
        <input
          type="date"
          aria-label="Offer expiry date"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-600 sm:col-span-2 lg:col-span-1"
        />
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {promotions.map((p) => (
          <div key={p.promoId} className="shopnest-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono-num rounded-lg bg-violet-50 px-2.5 py-1 text-sm font-extrabold text-violet-700">
                  {p.code}
                </span>
                <span className={`text-[11px] font-bold ${p.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {p.active ? 'Active' : 'Paused'}
                </span>
              </div>
              <h3 className="mt-3 font-display text-sm font-bold text-[#171632]">{p.title}</h3>
              <p className="mt-1 text-xs text-slate-500">
                {p.discountPercent}% off · Min {formatCurrency(p.minOrderAmount)} · Valid till {p.expiresAt}
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => togglePromotion(p.promoId)}
                className="flex-1 rounded-lg bg-slate-100 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                {p.active ? 'Pause' : 'Activate'}
              </button>
              <button
                type="button"
                aria-label={`Delete ${p.code}`}
                onClick={() => deletePromotion(p.promoId)}
                className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-rose-600 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AnalyticsView: React.FC = () => {
  const { categories, products, orders, sellers, settings } = useShopNest();
  const [period, setPeriod] = useState<'7d' | '30d'>('7d');

  const stats = useMemo(() => computeCategoryStats(categories, products, orders), [categories, products, orders]);
  const totalSales = useMemo(
    () => orders.filter((o) => o.orderStatus !== 'Cancelled').reduce((a, o) => a + o.totalAmount, 0),
    [orders],
  );
  const split = calculateCommission(totalSales, settings.defaultCommissionRate);

  const revenueChartData = period === '7d' ? SALES_TREND_7D : SALES_TREND_30D;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171632]">Analytics & Reports</h1>
          <p className="text-xs text-slate-500">Sales velocity, category revenue, commission split, and seller performance</p>
        </div>
        <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200/70">
          <button
            type="button"
            onClick={() => setPeriod('7d')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${period === '7d' ? 'bg-violet-600 text-white' : 'text-slate-600'}`}
          >
            Weekly
          </button>
          <button
            type="button"
            onClick={() => setPeriod('30d')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${period === '30d' ? 'bg-violet-600 text-white' : 'text-slate-600'}`}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Orders', value: orders.length.toString(), tone: 'text-[#171632]' },
          { label: 'Gross Sales', value: formatCurrency(totalSales), tone: 'text-violet-700' },
          { label: 'Platform Commission', value: formatCurrency(split.commission), tone: 'text-pink-600' },
          { label: 'Active Sellers', value: sellers.length.toString(), tone: 'text-emerald-700' },
        ].map((kpi) => (
          <div key={kpi.label} className="shopnest-card p-5">
            <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
            <div className={`mt-1.5 font-mono-num text-2xl font-extrabold ${kpi.tone}`}>{kpi.value}</div>
          </div>
        ))}
      </div>

      <div className="shopnest-card p-5">
        <h2 className="font-display text-base font-bold text-[#171632]">Category Sales Comparison</h2>
        <div className="mt-4 h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF3" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Fashion" fill="#E11D74" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Electronics" fill="#2563EB" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Watches" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Shoes" fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="shopnest-card p-5">
        <h2 className="font-display text-base font-bold text-[#171632]">Category Revenue Breakdown</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((c) => (
            <div key={c.categoryId} className="rounded-xl p-4" style={{ backgroundColor: c.tint }}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#171632]">{c.name}</span>
                <span className="font-mono-num text-xs font-bold" style={{ color: c.accent }}>
                  {c.sharePercent}%
                </span>
              </div>
              <div className="mt-1 font-mono-num text-lg font-extrabold text-[#171632]">
                {formatCurrency(c.revenue)}
              </div>
              <div className="text-[11px] text-slate-600">
                {c.productCount} products · {c.sold} sold
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const FinanceView: React.FC = () => {
  const { transactions, settings } = useShopNest();

  const totals = useMemo(() => {
    const payments = transactions.filter((t) => t.type === 'payment' && t.status === 'completed').reduce((a, t) => a + t.amount, 0);
    const refunds = transactions.filter((t) => t.type === 'refund').reduce((a, t) => a + t.amount, 0);
    const payouts = transactions.filter((t) => t.type === 'payout').reduce((a, t) => a + t.amount, 0);
    return { payments, refunds, payouts, commission: calculateCommission(payments, settings.defaultCommissionRate).commission };
  }, [transactions, settings.defaultCommissionRate]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">Finance & Transactions</h1>
        <p className="text-xs text-slate-500">Payment history, refunds, seller payouts, and commission records (card numbers masked)</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="shopnest-card p-5">
          <span className="text-xs text-slate-500">Collected Payments</span>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-emerald-700">{formatCurrency(totals.payments)}</div>
        </div>
        <div className="shopnest-card p-5">
          <span className="text-xs text-slate-500">Platform Commission</span>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-violet-700">{formatCurrency(totals.commission)}</div>
        </div>
        <div className="shopnest-card p-5">
          <span className="text-xs text-slate-500">Seller Payouts</span>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-[#171632]">{formatCurrency(totals.payouts)}</div>
        </div>
        <div className="shopnest-card p-5">
          <span className="text-xs text-slate-500">Refunds Issued</span>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-rose-600">{formatCurrency(totals.refunds)}</div>
        </div>
      </div>

      <div className="shopnest-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                <th className="px-5 py-3">Transaction ID</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Method & Ref</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => (
                <tr key={t.txId} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-mono-num font-semibold text-[#171632]">{t.txId}</td>
                  <td className="px-4 py-3 font-mono-num text-slate-600">#{t.orderId}</td>
                  <td className="px-4 py-3 text-slate-600">{t.maskedRef || t.method}</td>
                  <td className="px-4 py-3 capitalize text-slate-600">{t.type}</td>
                  <td className="px-4 py-3 text-right font-mono-num font-bold text-[#171632]">
                    {formatCurrency(t.amount)}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      t.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : t.status === 'pending'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                    }`}>
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const WishlistView: React.FC<{ onOpenStore: () => void }> = ({ onOpenStore }) => {
  const { products, wishlist, toggleWishlist, addToCart } = useShopNest();
  const items = products.filter((p) => wishlist.includes(p.productId));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">My Wishlist</h1>
        <p className="text-xs text-slate-500">{items.length} saved product(s)</p>
      </div>
      {items.length === 0 ? (
        <div className="shopnest-card p-12 text-center">
          <Heart className="mx-auto mb-3 h-8 w-8 text-rose-400" />
          <p className="font-display text-base font-bold text-[#171632]">No saved items yet</p>
          <button
            type="button"
            onClick={onOpenStore}
            className="mt-4 rounded-full bg-violet-600 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <div key={p.productId} className="shopnest-card overflow-hidden">
              <ProductMedia
                imageUrl={p.imageUrl}
                category={p.category}
                alt={p.productName}
                className="aspect-[4/3] w-full"
              />
              <div className="p-4">
                <div className="font-display text-sm font-bold text-[#171632]">{p.productName}</div>
                <div className="mt-1 font-mono-num text-base font-extrabold text-[#171632]">
                  {formatCurrency(getDiscountedPrice(p.price, p.discount))}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => addToCart(p, 1)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-violet-600 py-2 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${p.productName}`}
                    onClick={() => toggleWishlist(p.productId)}
                    className="rounded-xl bg-rose-50 px-3 text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ComplaintsView: React.FC = () => {
  const { complaints, submitComplaint, updateComplaintStatus, isAdmin } = useShopNest();
  const [subject, setSubject] = useState('');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    await submitComplaint(subject, message, orderId);
    setSubject('');
    setOrderId('');
    setMessage('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">Support & Complaints</h1>
        <p className="text-xs text-slate-500">Submit delivery questions, return escalations, or platform feedback</p>
      </div>

      <form onSubmit={handleSubmit} className="shopnest-card space-y-3 p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
          />
          <input
            type="text"
            placeholder="Order ID (optional, e.g. SN45872)"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
          />
        </div>
        <textarea
          required
          rows={2}
          placeholder="Describe your request clearly..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
        />
        <button
          type="submit"
          className="rounded-xl bg-violet-600 px-5 py-2 text-xs font-bold text-white hover:bg-violet-700"
        >
          Submit Ticket
        </button>
      </form>

      <div className="space-y-3">
        {complaints.map((c) => (
          <div key={c.complaintId} className="shopnest-card flex flex-wrap items-start justify-between gap-4 p-5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono-num font-bold text-[#171632]">{c.complaintId}</span>
                {c.orderId && <span>· Order #{c.orderId}</span>}
                <span>· {c.customerName}</span>
              </div>
              <h3 className="mt-1 font-display text-sm font-bold text-[#171632]">{c.subject}</h3>
              <p className="mt-1 text-xs text-slate-600">{c.message}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize ${
                c.status === 'resolved'
                  ? 'bg-emerald-50 text-emerald-700'
                  : c.status === 'in_review'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
              }`}>
                {c.status.replace('_', ' ')}
              </span>
              {isAdmin && c.status !== 'resolved' && (
                <button
                  type="button"
                  onClick={() => updateComplaintStatus(c.complaintId, 'resolved')}
                  className="rounded-lg bg-[#171637] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#242352]"
                >
                  Resolve
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const NotificationsView: React.FC = () => {
  const { notifications, markAllNotificationsRead, markNotificationRead } = useShopNest();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171632]">Notifications</h1>
          <p className="text-xs text-slate-500">Order, payment, shipping, delivery, and offer alerts</p>
        </div>
        <button
          type="button"
          onClick={() => markAllNotificationsRead()}
          className="rounded-xl bg-violet-50 px-4 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100"
        >
          Mark all read
        </button>
      </div>
      <div className="shopnest-card divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">You are all caught up.</p>
        ) : (
          notifications.map((n) => (
            <button
              key={n.notificationId}
              type="button"
              onClick={() => markNotificationRead(n.notificationId)}
              className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50 ${!n.read ? 'bg-violet-50/40' : ''}`}
            >
              <div>
                <div className="text-sm font-bold text-[#171632]">{n.title}</div>
                <div className="mt-0.5 text-xs text-slate-500">{n.message}</div>
              </div>
              <span className="text-[11px] font-semibold capitalize text-violet-600">{n.kind}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    profile,
    settings,
    updateProfile,
    saveSettings,
    isAdmin,
    isLiveCloud,
    signInWithGoogle,
    exportBackupJson,
    syncStarterDataToCloud,
    categories,
    addCategory,
    toggleCategory,
  } = useShopNest();

  const [name, setName] = useState(profile.name);
  const [mobile, setMobile] = useState(profile.mobile);
  const [address, setAddress] = useState(profile.address);
  const [city, setCity] = useState(profile.city);
  const [pincode, setPincode] = useState(profile.pincode);

  const [commission, setCommission] = useState(String(settings.defaultCommissionRate));
  const [freeThreshold, setFreeThreshold] = useState(String(settings.freeDeliveryThreshold));
  const [deliveryCharge, setDeliveryCharge] = useState(String(settings.standardDeliveryCharge));
  const [newCatName, setNewCatName] = useState('');

  React.useEffect(() => {
    setName(profile.name);
    setMobile(profile.mobile);
    setAddress(profile.address);
    setCity(profile.city);
    setPincode(profile.pincode);
  }, [profile]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171632]">Settings & Account</h1>
        <p className="text-xs text-slate-500">Manage profile details, delivery rules, categories, and database backups</p>
      </div>

      {/* Cloud Sync & Backup Card */}
      <div className="shopnest-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-display text-base font-bold text-[#171632]">
            {isLiveCloud ? 'Connected to Firebase Firestore' : 'Preview Mode (Local Workspace)'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {isLiveCloud
              ? 'Your products, orders, reviews, and private account details sync in real time with hardened security rules.'
              : 'Sign in with Google to persist all changes directly to your SHOPKARO cloud database.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isLiveCloud ? (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700"
            >
              Sign in with Google
            </button>
          ) : (
            isAdmin && (
              <button
                type="button"
                onClick={() => syncStarterDataToCloud()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-4 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100"
              >
                <CloudUpload className="h-4 w-4" />
                Seed Starter Catalog
              </button>
            )
          )}
          <button
            type="button"
            onClick={exportBackupJson}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#171637] px-4 py-2 text-xs font-semibold text-white hover:bg-[#242352]"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>
        </div>
      </div>

      {/* User Profile Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateProfile({ name, mobile, address, city, pincode });
        }}
        className="shopnest-card space-y-4 p-5"
      >
        <h2 className="font-display text-base font-bold text-[#171632]">Personal Profile & Default Address</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-[#171632]">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#171632]">Mobile</label>
            <input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#171632]">Address</label>
            <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#171632]">City</label>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#171632]">Pincode</label>
            <input type="text" value={pincode} onChange={(e) => setPincode(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono-num text-sm" />
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-violet-600 px-5 py-2 text-xs font-bold text-white hover:bg-violet-700">
          Save Profile
        </button>
      </form>

      {/* Platform & Category Settings */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSettings({
                defaultCommissionRate: Number(commission),
                freeDeliveryThreshold: Number(freeThreshold),
                standardDeliveryCharge: Number(deliveryCharge),
              });
            }}
            className="shopnest-card space-y-4 p-5"
          >
            <h2 className="font-display text-base font-bold text-[#171632]">Platform & Delivery Rules</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#171632]">Default Seller Commission (%)</label>
                <input type="number" min={0} max={50} value={commission} onChange={(e) => setCommission(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono-num text-sm" />
              </div>
              <div>
                <label className="font-semibold text-[#171632]">Free Delivery Threshold (Rs.)</label>
                <input type="number" min={0} value={freeThreshold} onChange={(e) => setFreeThreshold(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono-num text-sm" />
              </div>
              <div>
                <label className="font-semibold text-[#171632]">Standard Delivery Charge (Rs.)</label>
                <input type="number" min={0} value={deliveryCharge} onChange={(e) => setDeliveryCharge(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono-num text-sm" />
              </div>
            </div>
            <button type="submit" className="rounded-xl bg-[#171637] px-5 py-2 text-xs font-bold text-white hover:bg-[#242352]">
              Update Platform Rules
            </button>
          </form>

          <div className="shopnest-card space-y-4 p-5">
            <h2 className="font-display text-base font-bold text-[#171632]">Manage Categories</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                addCategory(newCatName, '#EEF2FF', '#4F46E5');
                setNewCatName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700">
                Add
              </button>
            </form>
            <div className="space-y-2">
              {categories.map((c) => (
                <div key={c.categoryId} className="flex items-center justify-between rounded-xl px-3 py-2" style={{ backgroundColor: c.tint }}>
                  <span className="text-xs font-bold text-[#171632]">{c.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleCategory(c.categoryId)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${c.active ? 'bg-white text-emerald-700' : 'bg-white text-slate-400'}`}
                  >
                    {c.active ? 'Active' : 'Hidden'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
