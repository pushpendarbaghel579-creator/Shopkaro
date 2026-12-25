import React from 'react';
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Crown,
  Heart,
  Home,
  MessageSquareWarning,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { WorkspaceSection } from '../types/shopnest';
import { BrandLogoMark, SidebarPromoArt } from './CategoryArt';
import { useShopNest } from '../context/ShopNestContext';

interface SidebarProps {
  active: WorkspaceSection;
  onSelect: (section: WorkspaceSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onSelect,
  mobileOpen,
  onCloseMobile,
}) => {
  const { orders, wishlist, role } = useShopNest();
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'Processing').length;

  const navItems: Array<{
    id: WorkspaceSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'storefront', label: 'Shop Store', icon: ShoppingBag },
    { id: 'products', label: 'My Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ClipboardList, badge: pendingOrdersCount || orders.length },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'sellers', label: 'Sellers', icon: Store },
    { id: 'promotions', label: 'Promotions', icon: Tag },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'finance', label: 'Finance', icon: Wallet },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlist.length || undefined },
    { id: 'complaints', label: 'Support', icon: MessageSquareWarning },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNav = (id: WorkspaceSection) => {
    onSelect(id);
    onCloseMobile();
  };

  const content = (
    <aside className="shopnest-sidebar-bg flex h-full w-[240px] flex-col text-white select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 pt-5 pb-4">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-3 text-left focus:outline-none group"
        >
          <BrandLogoMark className="h-11 w-11 shrink-0 transition-transform duration-150 group-hover:scale-105" />
          <div className="leading-tight">
            <div className="font-display text-[17.5px] font-extrabold tracking-tight text-white">
              SHOPKARO
            </div>
            <div className="text-[11px] font-medium text-indigo-200/80 capitalize">
              {role === 'admin' ? 'Admin Center' : role === 'seller' ? 'Seller Center' : 'Marketplace'}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav links */}
      <nav aria-label="Main Navigation" className="shopnest-scrollbar flex-1 space-y-1 overflow-y-auto px-3 py-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-150 ${
                isActive
                  ? 'shopnest-active-pill text-white'
                  : 'text-indigo-100/80 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-white' : 'text-indigo-200/80 group-hover:text-white'}`} />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-num text-[11px] font-semibold ${
                    item.id === 'orders'
                      ? 'bg-[#E11D74] text-white'
                      : isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-white/12 text-indigo-100'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Promo Card matching reference */}
      <div className="mt-3 px-3">
        <div
          className="rounded-2xl p-4 text-white"
          style={{
            background: 'linear-gradient(155deg, rgba(139,61,255,0.45) 0%, rgba(223,43,159,0.28) 55%, rgba(29,20,64,0.8) 100%)',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <div className="mb-1.5 flex items-center gap-2 text-amber-300">
            <Crown className="h-5 w-5" />
          </div>
          <h3 className="font-display text-[15px] font-bold leading-snug">
            Boost Your Sales
          </h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-indigo-100/80">
            Launch offers & track revenue to grow faster.
          </p>
          <button
            type="button"
            onClick={() => handleNav('promotions')}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF3D8E] to-[#E11D74] px-3.5 py-2 text-[12px] font-semibold text-white shadow-lg shadow-pink-600/25 transition hover:brightness-110 whitespace-nowrap"
          >
            <span>Explore Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-1 overflow-hidden">
        <SidebarPromoArt />
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop rail */}
      <div className="hidden lg:block lg:h-screen lg:sticky lg:top-0 lg:shrink-0">
        {content}
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss menu backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#101129]/60 backdrop-blur-[2px]"
          />
          <div className="relative z-10 h-full shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
};
