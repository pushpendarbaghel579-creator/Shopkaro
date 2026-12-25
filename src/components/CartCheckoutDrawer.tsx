import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useShopNest } from '../context/ShopNestContext';
import { OrderRecord, PaymentMethod, PromotionItem } from '../types/shopnest';
import { calculateCartTotals, formatCurrency, getDiscountedPrice } from '../utils/commerce';
import { ProductMedia } from './CategoryArt';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  onOrderComplete: (order: OrderRecord) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  onClose,
  onOrderComplete,
}) => {
  const {
    cart,
    updateCartQty,
    removeFromCart,
    promotions,
    settings,
    profile,
    placeOrder,
  } = useShopNest();

  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromotionItem | null>(null);
  const [couponMsg, setCouponMsg] = useState('');

  const [customerName, setCustomerName] = useState(profile.name);
  const [mobile, setMobile] = useState(profile.mobile);
  const [address, setAddress] = useState(profile.address);
  const [city, setCity] = useState(profile.city);
  const [pincode, setPincode] = useState(profile.pincode);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [paymentDetail, setPaymentDetail] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrders, setConfirmedOrders] = useState<OrderRecord[]>([]);

  const totals = useMemo(
    () =>
      calculateCartTotals(
        cart.map((c) => ({ price: c.product.price, discount: c.product.discount, quantity: c.quantity })),
        appliedPromo,
        settings.freeDeliveryThreshold,
        settings.standardDeliveryCharge,
      ),
    [cart, appliedPromo, settings.freeDeliveryThreshold, settings.standardDeliveryCharge],
  );

  if (!open) return null;

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const match = promotions.find((p) => p.code.toUpperCase() === code && p.active);
    if (!match) {
      setCouponMsg('Coupon code not found or inactive.');
      setAppliedPromo(null);
      return;
    }
    if (totals.subtotal < match.minOrderAmount) {
      setCouponMsg(`Minimum order of ${formatCurrency(match.minOrderAmount)} required.`);
      setAppliedPromo(null);
      return;
    }
    setAppliedPromo(match);
    setCouponMsg(`Applied ${match.code} (${match.discountPercent}% off)!`);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !mobile.trim() || !address.trim() || !city.trim() || !pincode.trim()) {
      setFormError('Please fill in all required shipping address fields.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      const created = await placeOrder({
        customerName,
        mobile,
        address,
        city,
        pincode,
        paymentMethod,
        paymentDetail,
        promo: appliedPromo,
      });
      setConfirmedOrders(created);
      setStep('done');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('cart');
    setFormError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close cart backdrop"
        onClick={resetAndClose}
        className="fixed inset-0 bg-[#101129]/55 backdrop-blur-[2px]"
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-lg font-bold text-[#171632]">
            {step === 'cart' ? 'Shopping Cart' : step === 'checkout' ? 'Checkout' : 'Order Confirmed'}
          </h2>
          <button
            type="button"
            aria-label="Close cart drawer"
            onClick={resetAndClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shopnest-scrollbar flex-1 overflow-y-auto p-5">
          {step === 'done' ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#171632]">
                Thank you for your order!
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                {confirmedOrders.length > 0 && (
                  <>
                    Order <span className="font-mono-num font-bold">#{confirmedOrders[0].orderId}</span> is confirmed and preparing shipment.
                  </>
                )}
              </p>
              {confirmedOrders[0] && (
                <div className="mt-5 rounded-xl bg-[#F4F5FA] p-4 text-left text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tracking ID</span>
                    <span className="font-mono-num font-bold text-[#171632]">{confirmedOrders[0].trackingId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Invoice</span>
                    <span className="font-mono-num font-bold text-[#171632]">{confirmedOrders[0].invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment</span>
                    <span className="font-semibold text-[#171632]">{confirmedOrders[0].paymentMethod}</span>
                  </div>
                </div>
              )}
              <div className="mt-6 flex flex-col gap-2">
                {confirmedOrders[0] && (
                  <button
                    type="button"
                    onClick={() => {
                      const o = confirmedOrders[0];
                      resetAndClose();
                      onOrderComplete(o);
                    }}
                    className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
                  >
                    View Tracking & Invoice
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-500">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="font-display text-base font-bold text-[#171632]">Your cart is empty</p>
              <p className="mt-1 text-xs text-slate-500">Explore products and add favorites to get started.</p>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {cart.map((item) => {
                const unitPrice = getDiscountedPrice(item.product.price, item.product.discount);
                return (
                  <div key={`${item.product.productId}-${item.selectedSize}`} className="flex gap-3 rounded-xl border border-slate-100 p-3">
                    <ProductMedia
                      imageUrl={item.product.imageUrl}
                      category={item.product.category}
                      alt={item.product.productName}
                      className="h-16 w-16 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-bold text-[#171632]">
                        {item.product.productName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.selectedSize} · {item.selectedColor}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-1.5 py-0.5">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateCartQty(item.product.productId, item.selectedSize, -1)}
                            className="p-0.5 text-slate-600 hover:text-[#171632]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="font-mono-num text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateCartQty(item.product.productId, item.selectedSize, 1)}
                            className="p-0.5 text-slate-600 hover:text-[#171632]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-bold text-[#171632]">
                            {formatCurrency(unitPrice * item.quantity)}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${item.product.productName}`}
                            onClick={() => removeFromCart(item.product.productId, item.selectedSize)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Coupon box */}
              <div className="rounded-xl bg-[#F4F5FA] p-3.5">
                <label className="text-[11.5px] font-bold text-[#171632]">Have a Coupon Code?</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Try NEST10 or SPRING20"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-lg bg-[#171637] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#242352]"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className={`mt-1.5 text-[11px] font-medium ${appliedPromo ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {couponMsg}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form id="shopnest-checkout-form" onSubmit={handlePlaceOrder} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-[#171632]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#171632]">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#171632]">Delivery Address *</label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#171632]">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#171632]">Pincode *</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                  />
                </div>
              </div>

              <div className="pt-2">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#171632]">
                  <CreditCard className="h-4 w-4 text-violet-600" />
                  Payment Method
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['UPI', 'Card', 'Net Banking', 'COD'] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold ring-1 transition ${
                        paymentMethod === m
                          ? 'bg-violet-50 text-violet-700 ring-violet-500'
                          : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {m === 'COD' ? 'Cash on Delivery' : m}
                    </button>
                  ))}
                </div>

                {paymentMethod !== 'COD' && (
                  <div className="mt-3">
                    <label className="text-[11.5px] font-medium text-slate-600">
                      {paymentMethod === 'UPI'
                        ? 'UPI ID (stored masked for record only)'
                        : paymentMethod === 'Card'
                          ? 'Card Number (only last 4 digits saved — never full card/CVV)'
                          : 'Select Bank Name'}
                    </label>
                    <input
                      type="text"
                      value={paymentDetail}
                      onChange={(e) => setPaymentDetail(e.target.value)}
                      placeholder={
                        paymentMethod === 'UPI'
                          ? 'name@upi'
                          : paymentMethod === 'Card'
                            ? '•••• •••• •••• 4242'
                            : 'HDFC / ICICI / SBI'
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                    />
                    <p className="mt-1 text-[10.5px] text-slate-500">
                      Demo checkout record — no live payment gateway charge is performed.
                    </p>
                  </div>
                )}
              </div>

              {formError && <p className="text-xs font-semibold text-rose-600">{formError}</p>}
            </form>
          )}
        </div>

        {/* Sticky footer summary */}
        {step !== 'done' && cart.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/70 p-5 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono-num font-semibold">{formatCurrency(totals.subtotal)}</span>
              </div>
              {totals.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount ({appliedPromo?.code})</span>
                  <span className="font-mono-num font-semibold">-{formatCurrency(totals.couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charges</span>
                <span className="font-mono-num font-semibold">
                  {totals.deliveryCharge === 0 ? 'Free' : formatCurrency(totals.deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-[#171632]">
                <span>Total Amount</span>
                <span className="font-mono-num">{formatCurrency(totals.total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="rounded-xl bg-slate-200 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-300"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="shopnest-checkout-form"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
                >
                  {submitting ? 'Placing Order...' : `Confirm Order · ${formatCurrency(totals.total)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
