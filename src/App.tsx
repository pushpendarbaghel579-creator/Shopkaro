/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ShopNestProvider, useShopNest } from './context/ShopNestContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { StorefrontView } from './components/StorefrontView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { ProductFormModal } from './components/ProductFormModal';
import { OrderDetailModal } from './components/OrderDetailModal';
import {
  AnalyticsView,
  ComplaintsView,
  CustomersView,
  FinanceView,
  NotificationsView,
  OrdersView,
  ProductsView,
  PromotionsView,
  SellersView,
  SettingsView,
  WishlistView,
} from './components/ManagementViews';
import { OrderRecord, ProductItem, WorkspaceSection } from './types/shopnest';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useShopNest();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold shadow-lg ring-1 ${
            t.tone === 'success'
              ? 'bg-white text-emerald-800 ring-emerald-200'
              : t.tone === 'error'
                ? 'bg-white text-rose-700 ring-rose-200'
                : 'bg-white text-[#171632] ring-slate-200'
          }`}
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : t.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-violet-600" />
          )}
          <span className="flex-1">{t.text}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(t.id)}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

const ShopNestShell: React.FC = () => {
  const [section, setSection] = useState<WorkspaceSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [detailProduct, setDetailProduct] = useState<ProductItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const handleSelectCategory = (catName: string) => {
    setSelectedCategory(catName);
    setSection('storefront');
  };

  const handleSelectProduct = (prod: ProductItem) => {
    setDetailProduct(prod);
    setSection('storefront');
  };

  const handleSearchSubmit = () => {
    if (section === 'dashboard') {
      setSection('storefront');
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-[#F4F5FA] text-[#171632]">
      <Sidebar
        active={section}
        onSelect={setSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCart={() => setCartOpen(true)}
          onNavigate={setSection}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">
          {section === 'dashboard' && (
            <DashboardView
              onOpenAddProduct={handleOpenAddProduct}
              onSelectOrder={setSelectedOrder}
              onSelectCategory={handleSelectCategory}
              onNavigate={setSection}
              onSelectProduct={handleSelectProduct}
            />
          )}
          {section === 'storefront' && (
            <StorefrontView
              searchQuery={searchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              onOpenCart={() => setCartOpen(true)}
              initialProduct={detailProduct}
              onClearInitialProduct={() => setDetailProduct(null)}
            />
          )}
          {section === 'products' && (
            <ProductsView
              searchQuery={searchQuery}
              onAdd={handleOpenAddProduct}
              onEdit={(prod) => {
                setEditingProduct(prod);
                setProductModalOpen(true);
              }}
            />
          )}
          {section === 'orders' && (
            <OrdersView
              searchQuery={searchQuery}
              onSelectOrder={setSelectedOrder}
            />
          )}
          {section === 'customers' && <CustomersView />}
          {section === 'sellers' && <SellersView />}
          {section === 'promotions' && <PromotionsView />}
          {section === 'analytics' && <AnalyticsView />}
          {section === 'finance' && <FinanceView />}
          {section === 'wishlist' && <WishlistView onOpenStore={() => setSection('storefront')} />}
          {section === 'complaints' && <ComplaintsView />}
          {section === 'notifications' && <NotificationsView />}
          {section === 'settings' && <SettingsView />}
        </main>
      </div>

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onOrderComplete={(order) => {
          setSelectedOrder(order);
          setSection('orders');
        }}
      />

      <ProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        onClose={() => setProductModalOpen(false)}
      />

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />

      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ShopNestProvider>
        <ShopNestShell />
      </ShopNestProvider>
    </ErrorBoundary>
  );
}
