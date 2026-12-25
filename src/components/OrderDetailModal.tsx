import React, { useState } from 'react';
import { Printer, Truck, X } from 'lucide-react';
import { useShopNest } from '../context/ShopNestContext';
import { DELIVERY_PARTNERS } from '../data/seedCatalog';
import { OrderRecord, OrderStatus } from '../types/shopnest';
import { canTransitionOrderStatus, formatCurrency } from '../utils/commerce';
import { ProductMedia } from './CategoryArt';

interface OrderDetailModalProps {
  order: OrderRecord | null;
  onClose: () => void;
}

const TIMELINE: OrderStatus[] = ['Processing', 'Shipped', 'Delivered'];

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({ order, onClose }) => {
  const { role, updateOrderStatus } = useShopNest();
  const [partner, setPartner] = useState(order?.deliveryPartner || DELIVERY_PARTNERS[0]);
  const [tracking, setTracking] = useState(order?.trackingId || '');

  React.useEffect(() => {
    if (order) {
      setPartner(order.deliveryPartner || DELIVERY_PARTNERS[0]);
      setTracking(order.trackingId);
    }
  }, [order]);

  if (!order) return null;

  const activeIdx = TIMELINE.indexOf(order.orderStatus);
  const canShip = canTransitionOrderStatus(role, order.orderStatus, 'Shipped');
  const canDeliver = canTransitionOrderStatus(role, order.orderStatus, 'Delivered');
  const canCancel = canTransitionOrderStatus(role, order.orderStatus, 'Cancelled');
  const canReturn = canTransitionOrderStatus(role, order.orderStatus, 'Return Requested');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101129]/60 p-4 backdrop-blur-[2px]">
      <div className="shopnest-scrollbar max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="no-print sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#171632]">
              Order #{order.orderId}
            </h2>
            <p className="text-xs text-slate-500">Invoice {order.invoiceNumber}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Invoice
            </button>
            <button
              type="button"
              aria-label="Close order details"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {/* Status tracker */}
          <div className="rounded-2xl bg-[#F4F5FA] p-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-[#171632]">
                <Truck className="h-4 w-4 text-violet-600" />
                {order.deliveryPartner} · <span className="font-mono-num">{order.trackingId}</span>
              </span>
              <span className="text-violet-700">{order.orderStatus}</span>
            </div>
            {order.orderStatus !== 'Cancelled' && order.orderStatus !== 'Return Requested' && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {TIMELINE.map((step, i) => {
                  const done = i <= activeIdx;
                  return (
                    <div key={step}>
                      <div className={`h-2 rounded-full ${done ? 'bg-violet-600' : 'bg-slate-200'}`} />
                      <p className={`mt-1.5 text-[11px] font-semibold ${done ? 'text-[#171632]' : 'text-slate-400'}`}>
                        {step}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product line item */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-100 p-4">
            <ProductMedia
              imageUrl={order.productImage}
              category={order.category}
              alt={order.productName}
              className="h-16 w-16 shrink-0 rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <div className="font-display text-sm font-bold text-[#171632]">{order.productName}</div>
              <div className="text-xs text-slate-500">
                Qty {order.quantity} · {order.selectedSize} · {order.selectedColor}
              </div>
            </div>
            <div className="font-mono-num text-base font-extrabold text-[#171632]">
              {formatCurrency(order.totalAmount)}
            </div>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 p-4 space-y-1">
              <div className="font-bold text-[#171632]">Customer & Delivery</div>
              <div className="text-slate-700 font-medium">{order.customerName}</div>
              <div className="text-slate-500">{order.deliveryAddress}</div>
            </div>
            <div className="rounded-xl border border-slate-100 p-4 space-y-1">
              <div className="font-bold text-[#171632]">Payment Summary</div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method</span>
                <span className="font-semibold text-[#171632]">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="font-semibold capitalize text-[#171632]">{order.paymentStatus.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery</span>
                <span className="font-mono-num">{order.deliveryCharge === 0 ? 'Free' : formatCurrency(order.deliveryCharge)}</span>
              </div>
            </div>
          </div>

          {/* Seller/Admin shipping editor */}
          {(role === 'seller' || role === 'admin') && (canShip || canDeliver) && (
            <div className="no-print rounded-xl bg-violet-50/60 p-4 space-y-3 ring-1 ring-violet-100">
              <div className="text-xs font-bold text-[#171632]">Update Fulfillment & Tracking</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  aria-label="Delivery partner"
                  value={partner}
                  onChange={(e) => setPartner(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  {DELIVERY_PARTNERS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <input
                  type="text"
                  aria-label="Tracking ID"
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value)}
                  placeholder="Tracking ID"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-num text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {canShip && (
                  <button
                    type="button"
                    onClick={async () => {
                      await updateOrderStatus(order.orderId, 'Shipped', tracking, partner);
                      onClose();
                    }}
                    className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    Mark as Shipped
                  </button>
                )}
                {canDeliver && (
                  <button
                    type="button"
                    onClick={async () => {
                      await updateOrderStatus(order.orderId, 'Delivered', tracking, partner);
                      onClose();
                    }}
                    className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Mark as Delivered
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Cancel / Return buttons */}
          <div className="no-print flex flex-wrap justify-end gap-2">
            {canReturn && (
              <button
                type="button"
                onClick={async () => {
                  await updateOrderStatus(order.orderId, 'Return Requested');
                  onClose();
                }}
                className="rounded-xl bg-purple-50 px-4 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-100"
              >
                Request Return
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={async () => {
                  await updateOrderStatus(order.orderId, 'Cancelled');
                  onClose();
                }}
                className="rounded-xl bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
