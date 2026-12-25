import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  Crown,
  LogIn,
  LogOut,
  Menu,
  Search,
  Settings,
  ShoppingCart,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import { useShopNest } from '../context/ShopNestContext';
import { UserRole, WorkspaceSection } from '../types/shopnest';
import { BrandLogoMark } from './CategoryArt';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: () => void;
  onOpenMobileMenu: () => void;
  onOpenCart: () => void;
  onNavigate: (section: WorkspaceSection) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenMobileMenu,
  onOpenCart,
  onNavigate,
}) => {
  const {
    profile,
    firebaseUser,
    isLiveCloud,
    role,
    setActiveViewRole,
    cart,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    signInWithGoogle,
    signOutUser,
  } = useShopNest();

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setActiveViewRole(nextRole);
    setMenuOpen(false);
    if (nextRole === 'customer') onNavigate('storefront');
    else onNavigate('dashboard');
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200/70 bg-white/95 px-4 py-3 backdrop-blur-md lg:px-7">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex shrink-0 items-center gap-2 lg:hidden"
        >
          <BrandLogoMark className="h-8 w-8 rounded-lg ring-1 ring-slate-200 shadow-sm" />
          <span className="hidden font-display text-sm font-extrabold tracking-tight text-[#171632] sm:inline">
            SHOPKARO
          </span>
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="relative w-full max-w-[540px]"
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search for products, orders, or customers..."
            aria-label="Search for products, orders, or customers"
            className="w-full rounded-full bg-[#F1F3F9] py-2.5 pl-10 pr-4 text-[13.5px] text-[#171632] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/35"
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Cart shortcut */}
        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Shopping cart with ${cartCount} items`}
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100"
        >
          <ShoppingCart className="h-[19px] w-[19px]" />
          {cartCount > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 font-mono-num text-[10px] font-bold text-white">
              {cartCount}
            </span>
          )}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setMenuOpen(false);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100"
          >
            <Bell className="h-[19px] w-[19px]" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D48] px-1 font-mono-num text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200/80 z-40">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="font-display text-sm font-bold text-[#171632]">Notifications</span>
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead()}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-700"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-500">No notifications yet.</p>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <button
                      key={n.notificationId}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.notificationId);
                        setNotifOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                        !n.read ? 'bg-violet-50/40' : ''
                      }`}
                    >
                      <div className="text-[13px] font-semibold text-[#171632]">{n.title}</div>
                      <div className="mt-0.5 text-[12px] text-slate-500">{n.message}</div>
                    </button>
                  ))
                )}
              </div>
              <div className="border-t border-slate-100 px-4 py-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate('notifications');
                  }}
                  className="text-xs font-semibold text-violet-600 hover:underline"
                >
                  View all alerts
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile / Auth menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition hover:bg-slate-100"
          >
            {profile.profilePhoto ? (
              <img
                src={profile.profilePhoto}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover ring-2 ring-violet-100"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-pink-500 font-display text-sm font-bold text-white">
                {profile.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="hidden text-left leading-tight sm:block">
              <div className="flex items-center gap-1 text-[13px] font-semibold text-[#171632] whitespace-nowrap">
                <span className="max-w-[120px] truncate">{profile.name}</span>
                {role === 'admin' && <Crown className="h-3.5 w-3.5 text-amber-500" />}
              </div>
              <div className="text-[11px] text-slate-500 whitespace-nowrap">
                {isLiveCloud ? `Cloud · ${role}` : `Preview · ${role}`}
              </div>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-200/80 z-40">
              <div className="px-3 py-2">
                <p className="text-xs font-semibold text-[#171632] truncate">{profile.name}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {firebaseUser ? firebaseUser.email : 'Preview workspace (not synced)'}
                </p>
              </div>

              {!isLiveCloud && (
                <>
                  <div className="my-1 border-t border-slate-100" />
                  <div className="px-3 py-1 text-[11px] font-semibold text-slate-400">
                    Switch Preview Role
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('customer')}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                      role === 'customer' ? 'bg-violet-50 text-violet-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <User className="h-4 w-4" />
                    Customer Storefront
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('seller')}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                      role === 'seller' ? 'bg-violet-50 text-violet-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Store className="h-4 w-4" />
                    Seller Center
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('admin')}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                      role === 'admin' ? 'bg-violet-50 text-violet-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Dashboard
                  </button>
                </>
              )}

              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('settings');
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Settings className="h-4 w-4" />
                Account & Settings
              </button>

              {firebaseUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    signOutUser();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    signInWithGoogle();
                  }}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-xs font-semibold text-white hover:brightness-110"
                >
                  <LogIn className="h-4 w-4" />
                  Sign in with Google
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
