import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../firebase';
import {
  DEFAULT_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_COMPLAINTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOTIONS,
  INITIAL_REVIEWS,
  INITIAL_SELLERS,
  INITIAL_TRANSACTIONS,
} from '../data/seedCatalog';
import {
  AppSettings,
  CartItem,
  CategoryItem,
  ComplaintItem,
  NotificationItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  ProductItem,
  ProductReview,
  PromotionItem,
  SellerProfile,
  TransactionRecord,
  UserProfile,
  UserRole,
} from '../types/shopnest';
import {
  calculateCartTotals,
  getDiscountedPrice,
  maskPaymentRef,
  sanitizeId,
} from '../utils/commerce';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface CheckoutInput {
  customerName: string;
  mobile: string;
  address: string;
  city: string;
  pincode: string;
  paymentMethod: PaymentMethod;
  paymentDetail: string;
  promo: PromotionItem | null;
}

interface ShopNestContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile;
  role: UserRole;
  activeViewRole: UserRole;
  setActiveViewRole: (r: UserRole) => void;
  isLiveCloud: boolean;
  isAdmin: boolean;
  loadingData: boolean;
  categories: CategoryItem[];
  products: ProductItem[];
  sellers: SellerProfile[];
  orders: OrderRecord[];
  transactions: TransactionRecord[];
  promotions: PromotionItem[];
  notifications: NotificationItem[];
  complaints: ComplaintItem[];
  reviews: ProductReview[];
  settings: AppSettings;
  cart: CartItem[];
  wishlist: string[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  addToCart: (product: ProductItem, quantity?: number, size?: string, color?: string) => void;
  updateCartQty: (productId: string, selectedSize: string, delta: number) => void;
  removeFromCart: (productId: string, selectedSize: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  addProduct: (input: Omit<ProductItem, 'productId' | 'createdAt' | 'updatedAt' | 'rating' | 'reviewCount' | 'soldCount' | 'sellerId' | 'sellerUid'>) => Promise<void>;
  updateProduct: (productId: string, updates: Partial<ProductItem>) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  placeOrder: (input: CheckoutInput) => Promise<OrderRecord[]>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus, trackingId?: string, deliveryPartner?: string) => Promise<void>;
  submitReview: (productId: string, rating: number, comment: string) => Promise<void>;
  addPromotion: (input: Pick<PromotionItem, 'code' | 'title' | 'discountPercent' | 'minOrderAmount' | 'expiresAt'>) => Promise<void>;
  togglePromotion: (promoId: string) => Promise<void>;
  deletePromotion: (promoId: string) => Promise<void>;
  addCategory: (name: string, tint: string, accent: string) => Promise<void>;
  toggleCategory: (categoryId: string) => Promise<void>;
  submitComplaint: (subject: string, message: string, orderId?: string) => Promise<void>;
  updateComplaintStatus: (complaintId: string, status: ComplaintItem['status']) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateProfile: (updates: Pick<UserProfile, 'name' | 'mobile' | 'address' | 'city' | 'pincode'>) => Promise<void>;
  saveSettings: (updates: Partial<AppSettings>) => Promise<void>;
  updateSellerStatus: (sellerId: string, verificationStatus: SellerProfile['verificationStatus'], payoutStatus: SellerProfile['payoutStatus']) => Promise<void>;
  syncStarterDataToCloud: () => Promise<void>;
  exportBackupJson: () => void;
}

const PREVIEW_PROFILE: UserProfile = {
  userId: 'preview',
  name: 'Isha Manzoor',
  email: 'isha@shopkaro.store',
  mobile: '+91 98765 43210',
  profilePhoto: '',
  address: '14 Palm Grove, Indiranagar',
  city: 'Bengaluru',
  pincode: '560038',
  role: 'admin',
  accountStatus: 'active',
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-04-27T10:30:00.000Z',
};

const STORAGE_CART = 'shopnest_cart_v1';
const STORAGE_WISHLIST = 'shopnest_wishlist_v1';

const ShopNestContext = createContext<ShopNestContextValue | null>(null);

export const ShopNestProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAdminClaim, setIsAdminClaim] = useState(false);
  const [activeViewRole, setActiveViewRole] = useState<UserRole>('seller');
  const [profile, setProfile] = useState<UserProfile>(PREVIEW_PROFILE);
  const [loadingData, setLoadingData] = useState(false);

  const [categories, setCategories] = useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [sellers, setSellers] = useState<SellerProfile[]>(INITIAL_SELLERS);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [promotions, setPromotions] = useState<PromotionItem[]>(INITIAL_PROMOTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [complaints, setComplaints] = useState<ComplaintItem[]>(INITIAL_COMPLAINTS);
  const [reviews, setReviews] = useState<ProductReview[]>(INITIAL_REVIEWS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CART);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_WISHLIST);
      return raw ? (JSON.parse(raw) as string[]) : ['prod-dress-01', 'prod-watch-03'];
    } catch {
      return [];
    }
  });

  const isLiveCloud = Boolean(firebaseUser);
  const isAdmin = isLiveCloud ? isAdminClaim : true;
  const role: UserRole = isLiveCloud
    ? isAdminClaim
      ? 'admin'
      : profile.role
    : activeViewRole;

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WISHLIST, JSON.stringify(wishlist));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsAdminClaim(false);
        setProfile(PREVIEW_PROFILE);
        setCategories(INITIAL_CATEGORIES);
        setProducts(INITIAL_PRODUCTS);
        setSellers(INITIAL_SELLERS);
        setOrders(INITIAL_ORDERS);
        setTransactions(INITIAL_TRANSACTIONS);
        setPromotions(INITIAL_PROMOTIONS);
        setNotifications(INITIAL_NOTIFICATIONS);
        setComplaints(INITIAL_COMPLAINTS);
        setReviews(INITIAL_REVIEWS);
        setSettings(DEFAULT_SETTINGS);
        setAuthReady(true);
        return;
      }

      const verifiedBootAdmin =
        user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL;
      let adminFlag = verifiedBootAdmin;
      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          adminFlag = adminDoc.exists();
        } catch {
          adminFlag = false;
        }
      }
      setIsAdminClaim(adminFlag);

      const now = new Date().toISOString();
      const userRef = doc(db, 'users', user.uid);
      const privateRef = doc(db, 'users', user.uid, 'private', 'info');
      try {
        const snap = await getDoc(userRef);
        const privSnap = await getDoc(privateRef);
        const baseRole: UserRole = adminFlag ? 'admin' : snap.exists() ? (snap.data().role as UserRole) : 'customer';

        if (!snap.exists() && user.emailVerified) {
          await setDoc(userRef, {
            userId: user.uid,
            name: (user.displayName || 'SHOPKARO Member').slice(0, 100),
            profilePhoto: (user.photoURL || '').slice(0, 500),
            role: 'customer',
            accountStatus: 'active',
            createdAt: now,
            updatedAt: now,
          });
        }
        if (!privSnap.exists() && user.emailVerified && user.email) {
          await setDoc(privateRef, {
            userId: user.uid,
            email: user.email.slice(0, 150),
            mobile: '',
            address: '',
            city: '',
            pincode: '',
            updatedAt: now,
          });
        }
        const pData = privSnap.exists() ? privSnap.data() : {};
        setProfile({
          userId: user.uid,
          name: snap.exists() ? String(snap.data().name || user.displayName || 'Member') : (user.displayName || 'Member'),
          email: user.email || String(pData.email || ''),
          mobile: String(pData.mobile || ''),
          profilePhoto: user.photoURL || '',
          address: String(pData.address || ''),
          city: String(pData.city || ''),
          pincode: String(pData.pincode || ''),
          role: baseRole,
          accountStatus: snap.exists() ? (snap.data().accountStatus as 'active' | 'suspended') : 'active',
          createdAt: snap.exists() ? String(snap.data().createdAt || now) : now,
          updatedAt: now,
        });
      } catch (err) {
        console.error('Profile hydration notice:', err);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Real-time Firestore subscriptions when signed in
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    setLoadingData(true);
    const uid = firebaseUser.uid;
    const unsubs: Array<() => void> = [];

    const bind = <T,>(
      path: string,
      q: ReturnType<typeof query>,
      setter: (items: T[]) => void,
      fallback: T[],
    ) => {
      const unsub = onSnapshot(
        q,
        (snap) => {
          if (snap.empty) {
            setter(fallback);
          } else {
            setter(snap.docs.map((d) => d.data() as T));
          }
          setLoadingData(false);
        },
        (err) => {
          setLoadingData(false);
          handleFirestoreError(err, OperationType.LIST, path);
        },
      );
      unsubs.push(unsub);
    };

    try {
      bind<ProductItem>('products', query(collection(db, 'products'), limit(50)), setProducts, []);
      bind<CategoryItem>('categories', query(collection(db, 'categories'), limit(30)), setCategories, INITIAL_CATEGORIES);
      bind<SellerProfile>('sellers', query(collection(db, 'sellers'), limit(50)), setSellers, []);
      bind<PromotionItem>('promotions', query(collection(db, 'promotions'), limit(30)), setPromotions, []);

      if (isAdminClaim) {
        bind<OrderRecord>('orders', query(collection(db, 'orders'), limit(50)), setOrders, []);
        bind<TransactionRecord>('transactions', query(collection(db, 'transactions'), limit(50)), setTransactions, []);
        bind<ComplaintItem>('complaints', query(collection(db, 'complaints'), limit(50)), setComplaints, []);
        bind<NotificationItem>('notifications', query(collection(db, 'notifications'), limit(50)), setNotifications, []);
      } else {
        bind<OrderRecord>('orders', query(collection(db, 'orders'), where('userId', '==', uid), limit(50)), setOrders, []);
        bind<TransactionRecord>('transactions', query(collection(db, 'transactions'), where('userId', '==', uid), limit(50)), setTransactions, []);
        bind<ComplaintItem>('complaints', query(collection(db, 'complaints'), where('userId', '==', uid), limit(50)), setComplaints, []);
        bind<NotificationItem>('notifications', query(collection(db, 'notifications'), where('userId', '==', uid), limit(50)), setNotifications, []);
      }

      getDoc(doc(db, 'settings', 'global'))
        .then((s) => {
          if (s.exists()) setSettings(s.data() as AppSettings);
        })
        .catch(() => {
          // keep defaults
        });
    } catch (err) {
      setLoadingData(false);
      console.error('Subscription error:', err);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, isAdminClaim]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in with Google. Live database sync is active.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      notify(`Could not sign in: ${msg}`, 'error');
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      notify('Signed out. Returned to preview mode.', 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-out failed.';
      notify(msg, 'error');
    }
  }, [notify]);

  const addToCart = useCallback(
    (product: ProductItem, quantity = 1, size?: string, color?: string) => {
      if (product.stock <= 0) {
        notify('This product is currently out of stock.', 'error');
        return;
      }
      const chosenSize = size || product.sizes[0] || 'Standard';
      const chosenColor = color || product.colors[0] || 'Default';
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.product.productId === product.productId && i.selectedSize === chosenSize,
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(product.stock, next[idx].quantity + quantity),
          };
          return next;
        }
        return [...prev, { product, quantity, selectedSize: chosenSize, selectedColor: chosenColor }];
      });
      notify(`Added "${product.productName}" to cart.`, 'success');
    },
    [notify],
  );

  const updateCartQty = useCallback((productId: string, selectedSize: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.productId === productId && item.selectedSize === selectedSize) {
            const nextQty = Math.min(Math.max(1, item.product.stock), item.quantity + delta);
            return delta < 0 && item.quantity + delta <= 0 ? null : { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter((x): x is CartItem => x !== null),
    );
  }, []);

  const removeFromCart = useCallback((productId: string, selectedSize: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.product.productId === productId && i.selectedSize === selectedSize)),
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        notify(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [notify],
  );

  const addProduct = useCallback<ShopNestContextValue['addProduct']>(
    async (input) => {
      const now = new Date().toISOString();
      const newProduct: ProductItem = {
        ...input,
        productId: sanitizeId(input.productName, 'prod'),
        sellerId: sellers[0]?.sellerId || 'seller-luxe-01',
        sellerUid: firebaseUser?.uid || 'demo-seller-1',
        rating: 0,
        reviewCount: 0,
        soldCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'products', newProduct.productId), newProduct);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `products/${newProduct.productId}`);
        }
      } else {
        setProducts((prev) => [newProduct, ...prev]);
      }
      notify(`"${newProduct.productName}" published to SHOPKARO.`, 'success');
    },
    [firebaseUser, sellers, notify],
  );

  const updateProduct = useCallback<ShopNestContextValue['updateProduct']>(
    async (productId, updates) => {
      const now = new Date().toISOString();
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'products', productId), {
            ...updates,
            updatedAt: now,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
        }
      } else {
        setProducts((prev) =>
          prev.map((p) => (p.productId === productId ? { ...p, ...updates, updatedAt: now } : p)),
        );
      }
      notify('Product updated.', 'success');
    },
    [firebaseUser, notify],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (firebaseUser) {
        try {
          await deleteDoc(doc(db, 'products', productId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
        }
      } else {
        setProducts((prev) => prev.filter((p) => p.productId !== productId));
      }
      notify('Product deleted.', 'info');
    },
    [firebaseUser, notify],
  );

  const placeOrder = useCallback<ShopNestContextValue['placeOrder']>(
    async (input) => {
      if (cart.length === 0) {
        throw new Error('Your cart is empty.');
      }
      const now = new Date().toISOString();
      const totals = calculateCartTotals(
        cart.map((c) => ({ price: c.product.price, discount: c.product.discount, quantity: c.quantity })),
        input.promo,
        settings.freeDeliveryThreshold,
        settings.standardDeliveryCharge,
      );
      const createdOrders: OrderRecord[] = [];
      const createdTxs: TransactionRecord[] = [];
      const fullAddress = `${input.address.trim()}, ${input.city.trim()} ${input.pincode.trim()}`.slice(0, 320);
      const maskedRef = maskPaymentRef(input.paymentMethod, input.paymentDetail);

      for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        const codeNum = `${Math.floor(46000 + Math.random() * 50000)}`;
        const orderId = `SN${codeNum}`;
        const lineSubtotal = getDiscountedPrice(item.product.price, item.product.discount) * item.quantity;
        const shareDiscount =
          totals.subtotal > 0 ? Math.round((lineSubtotal / totals.subtotal) * totals.couponDiscount) : 0;
        const shareDelivery = i === 0 ? totals.deliveryCharge : 0;
        const totalAmount = Math.max(0, lineSubtotal - shareDiscount + shareDelivery);

        const order: OrderRecord = {
          orderId,
          userId: firebaseUser?.uid || 'preview',
          customerName: input.customerName.trim().slice(0, 100),
          sellerId: item.product.sellerId,
          sellerUid: item.product.sellerUid,
          productId: item.product.productId,
          productName: item.product.productName.slice(0, 140),
          productImage: item.product.imageUrl || '',
          category: item.product.category,
          quantity: item.quantity,
          unitPrice: getDiscountedPrice(item.product.price, item.product.discount),
          discount: shareDiscount,
          deliveryCharge: shareDelivery,
          totalAmount,
          paymentMethod: input.paymentMethod,
          paymentStatus: input.paymentMethod === 'COD' ? 'cod_due' : 'paid',
          orderStatus: 'Processing',
          deliveryAddress: fullAddress,
          deliveryPartner: 'Delhivery Express',
          trackingId: `DLV-${Math.floor(1000000 + Math.random() * 8999999)}`,
          invoiceNumber: `INV-2026-${codeNum}`,
          selectedSize: item.selectedSize,
          selectedColor: item.selectedColor,
          createdAt: now,
          updatedAt: now,
        };

        const tx: TransactionRecord = {
          txId: `TXN-${codeNum}-${i}`,
          orderId,
          userId: order.userId,
          sellerUid: order.sellerUid,
          amount: totalAmount,
          method: input.paymentMethod,
          maskedRef,
          type: 'payment',
          status: input.paymentMethod === 'COD' ? 'pending' : 'completed',
          createdAt: now,
        };

        createdOrders.push(order);
        createdTxs.push(tx);
      }

      if (firebaseUser) {
        try {
          const batch = writeBatch(db);
          for (const ord of createdOrders) {
            batch.set(doc(db, 'orders', ord.orderId), ord);
          }
          for (const tx of createdTxs) {
            batch.set(doc(db, 'transactions', tx.txId), tx);
          }
          const notifId = sanitizeId(`ord-${createdOrders[0].orderId}`, 'notif');
          batch.set(doc(db, 'notifications', notifId), {
            notificationId: notifId,
            userId: firebaseUser.uid,
            title: `Order #${createdOrders[0].orderId} Confirmed`,
            message: `${createdOrders.length} item(s) · ${maskedRef} · ${new Date().toLocaleDateString('en-IN')}`,
            kind: 'order',
            read: false,
            createdAt: now,
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'orders');
        }
      } else {
        setOrders((prev) => [...createdOrders, ...prev]);
        setTransactions((prev) => [...createdTxs, ...prev]);
        setProducts((prev) =>
          prev.map((p) => {
            const match = cart.find((c) => c.product.productId === p.productId);
            if (!match) return p;
            const nextStock = Math.max(0, p.stock - match.quantity);
            return {
              ...p,
              stock: nextStock,
              soldCount: p.soldCount + match.quantity,
              status: nextStock === 0 ? 'out_of_stock' : p.status,
            };
          }),
        );
        setNotifications((prev) => [
          {
            notificationId: sanitizeId(createdOrders[0].orderId, 'notif'),
            userId: 'preview',
            title: `New order #${createdOrders[0].orderId}`,
            message: `Rs. ${totals.total.toLocaleString('en-IN')} · ${maskedRef}`,
            kind: 'order',
            read: false,
            createdAt: now,
          },
          ...prev,
        ]);
      }

      setCart([]);
      notify(`Order #${createdOrders[0].orderId} placed successfully!`, 'success');
      return createdOrders;
    },
    [cart, firebaseUser, notify, settings.freeDeliveryThreshold, settings.standardDeliveryCharge],
  );

  const updateOrderStatus = useCallback<ShopNestContextValue['updateOrderStatus']>(
    async (orderId, nextStatus, trackingId, deliveryPartner) => {
      const now = new Date().toISOString();
      const target = orders.find((o) => o.orderId === orderId);
      const patch: Partial<OrderRecord> = {
        orderStatus: nextStatus,
        updatedAt: now,
      };
      if (trackingId !== undefined) patch.trackingId = trackingId;
      if (deliveryPartner !== undefined) patch.deliveryPartner = deliveryPartner;

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'orders', orderId), patch);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.orderId === orderId
              ? {
                  ...o,
                  ...patch,
                  paymentStatus:
                    nextStatus === 'Cancelled' && o.paymentStatus === 'paid'
                      ? 'refunded'
                      : nextStatus === 'Delivered' && o.paymentMethod === 'COD'
                        ? 'paid'
                        : o.paymentStatus,
                }
              : o,
          ),
        );
        if (target && nextStatus === 'Cancelled' && target.paymentStatus === 'paid') {
          setTransactions((prev) => [
            {
              txId: sanitizeId(orderId, 'REF'),
              orderId,
              userId: target.userId,
              sellerUid: target.sellerUid,
              amount: target.totalAmount,
              method: target.paymentMethod,
              maskedRef: `Refund for #${orderId}`,
              type: 'refund',
              status: 'refunded',
              createdAt: now,
            },
            ...prev,
          ]);
        }
      }
      notify(`Order #${orderId} marked as ${nextStatus}.`, 'success');
    },
    [firebaseUser, notify, orders],
  );

  const submitReview = useCallback(
    async (productId: string, rating: number, comment: string) => {
      const now = new Date().toISOString();
      const review: ProductReview = {
        reviewId: sanitizeId(productId, 'rev'),
        productId,
        userId: firebaseUser?.uid || 'preview',
        userName: profile.name,
        rating,
        comment: comment.trim().slice(0, 600),
        createdAt: now,
      };

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'products', productId, 'reviews', review.reviewId), review);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `products/${productId}/reviews`);
        }
      }
      setReviews((prev) => [review, ...prev]);
      notify('Thank you! Your review has been published.', 'success');
    },
    [firebaseUser, notify, profile.name],
  );

  const addPromotion = useCallback<ShopNestContextValue['addPromotion']>(
    async (input) => {
      const now = new Date().toISOString();
      const promo: PromotionItem = {
        promoId: sanitizeId(input.code, 'promo'),
        code: input.code.toUpperCase().trim().slice(0, 24),
        title: input.title.trim().slice(0, 100),
        discountPercent: Math.min(80, Math.max(1, Number(input.discountPercent))),
        minOrderAmount: Math.max(0, Number(input.minOrderAmount)),
        active: true,
        ownerUid: firebaseUser?.uid || 'demo-seller-1',
        expiresAt: input.expiresAt,
        createdAt: now,
      };
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'promotions', promo.promoId), promo);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `promotions/${promo.promoId}`);
        }
      } else {
        setPromotions((prev) => [promo, ...prev]);
      }
      notify(`Offer code ${promo.code} created.`, 'success');
    },
    [firebaseUser, notify],
  );

  const togglePromotion = useCallback(
    async (promoId: string) => {
      const current = promotions.find((p) => p.promoId === promoId);
      if (!current) return;
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'promotions', promoId), { active: !current.active });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `promotions/${promoId}`);
        }
      } else {
        setPromotions((prev) =>
          prev.map((p) => (p.promoId === promoId ? { ...p, active: !p.active } : p)),
        );
      }
      notify(`${current.code} ${current.active ? 'paused' : 'activated'}.`, 'info');
    },
    [firebaseUser, notify, promotions],
  );

  const deletePromotion = useCallback(
    async (promoId: string) => {
      if (firebaseUser) {
        try {
          await deleteDoc(doc(db, 'promotions', promoId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `promotions/${promoId}`);
        }
      } else {
        setPromotions((prev) => prev.filter((p) => p.promoId !== promoId));
      }
      notify('Promotion removed.', 'info');
    },
    [firebaseUser, notify],
  );

  const addCategory = useCallback(
    async (name: string, tint: string, accent: string) => {
      const now = new Date().toISOString();
      const categoryId = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'cat';
      const item: CategoryItem = { categoryId, name: name.trim().slice(0, 60), tint, accent, active: true, updatedAt: now };
      if (firebaseUser && isAdminClaim) {
        try {
          await setDoc(doc(db, 'categories', categoryId), item);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `categories/${categoryId}`);
        }
      } else {
        setCategories((prev) => [...prev, item]);
      }
      notify(`Category "${item.name}" added.`, 'success');
    },
    [firebaseUser, isAdminClaim, notify],
  );

  const toggleCategory = useCallback(
    async (categoryId: string) => {
      const target = categories.find((c) => c.categoryId === categoryId);
      if (!target) return;
      const now = new Date().toISOString();
      if (firebaseUser && isAdminClaim) {
        try {
          await updateDoc(doc(db, 'categories', categoryId), { active: !target.active, updatedAt: now });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `categories/${categoryId}`);
        }
      } else {
        setCategories((prev) =>
          prev.map((c) => (c.categoryId === categoryId ? { ...c, active: !c.active, updatedAt: now } : c)),
        );
      }
    },
    [categories, firebaseUser, isAdminClaim],
  );

  const submitComplaint = useCallback(
    async (subject: string, message: string, orderId = '') => {
      const now = new Date().toISOString();
      const ticket: ComplaintItem = {
        complaintId: sanitizeId('ticket', 'CMP'),
        userId: firebaseUser?.uid || 'preview',
        customerName: profile.name,
        orderId: orderId.trim().slice(0, 128),
        subject: subject.trim().slice(0, 140),
        message: message.trim().slice(0, 800),
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'complaints', ticket.complaintId), ticket);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `complaints/${ticket.complaintId}`);
        }
      } else {
        setComplaints((prev) => [ticket, ...prev]);
      }
      notify('Support request submitted.', 'success');
    },
    [firebaseUser, notify, profile.name],
  );

  const updateComplaintStatus = useCallback(
    async (complaintId: string, status: ComplaintItem['status']) => {
      const now = new Date().toISOString();
      if (firebaseUser && isAdminClaim) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), { status, updatedAt: now });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `complaints/${complaintId}`);
        }
      } else {
        setComplaints((prev) =>
          prev.map((c) => (c.complaintId === complaintId ? { ...c, status, updatedAt: now } : c)),
        );
      }
      notify(`Complaint marked ${status.replace('_', ' ')}.`, 'success');
    },
    [firebaseUser, isAdminClaim, notify],
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'notifications', notificationId), { read: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
        }
      } else {
        setNotifications((prev) =>
          prev.map((n) => (n.notificationId === notificationId ? { ...n, read: true } : n)),
        );
      }
    },
    [firebaseUser],
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (firebaseUser && unread.length > 0) {
      try {
        const batch = writeBatch(db);
        unread.forEach((n) => batch.update(doc(db, 'notifications', n.notificationId), { read: true }));
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'notifications');
      }
    } else {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
    notify('All notifications marked read.', 'info');
  }, [firebaseUser, notifications, notify]);

  const updateProfile = useCallback(
    async (updates: Pick<UserProfile, 'name' | 'mobile' | 'address' | 'city' | 'pincode'>) => {
      const now = new Date().toISOString();
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            name: updates.name.trim().slice(0, 100),
            updatedAt: now,
          });
          await updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'info'), {
            email: profile.email,
            mobile: updates.mobile.trim().slice(0, 20),
            address: updates.address.trim().slice(0, 300),
            city: updates.city.trim().slice(0, 80),
            pincode: updates.pincode.trim().slice(0, 12),
            updatedAt: now,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }
      setProfile((prev) => ({ ...prev, ...updates, updatedAt: now }));
      notify('Profile details saved.', 'success');
    },
    [firebaseUser, notify, profile.email],
  );

  const saveSettings = useCallback(
    async (updates: Partial<AppSettings>) => {
      const next: AppSettings = {
        ...settings,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      if (firebaseUser && isAdminClaim) {
        try {
          await setDoc(doc(db, 'settings', 'global'), next);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'settings/global');
        }
      }
      setSettings(next);
      notify('Platform settings saved.', 'success');
    },
    [firebaseUser, isAdminClaim, notify, settings],
  );

  const updateSellerStatus = useCallback(
    async (
      sellerId: string,
      verificationStatus: SellerProfile['verificationStatus'],
      payoutStatus: SellerProfile['payoutStatus'],
    ) => {
      const now = new Date().toISOString();
      if (firebaseUser && isAdminClaim) {
        try {
          await updateDoc(doc(db, 'sellers', sellerId), {
            verificationStatus,
            payoutStatus,
            updatedAt: now,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `sellers/${sellerId}`);
        }
      } else {
        setSellers((prev) =>
          prev.map((s) =>
            s.sellerId === sellerId ? { ...s, verificationStatus, payoutStatus, updatedAt: now } : s,
          ),
        );
      }
      notify('Seller status updated.', 'success');
    },
    [firebaseUser, isAdminClaim, notify],
  );

  const syncStarterDataToCloud = useCallback(async () => {
    if (!firebaseUser || !isAdminClaim) {
      notify('Sign in as Admin to seed starter catalog to Firestore.', 'error');
      return;
    }
    try {
      const existingProds = await getDocs(query(collection(db, 'products'), limit(1)));
      if (!existingProds.empty) {
        notify('Cloud catalog already contains products.', 'info');
        return;
      }
      const batch = writeBatch(db);
      const now = new Date().toISOString();
      INITIAL_CATEGORIES.forEach((cat) => batch.set(doc(db, 'categories', cat.categoryId), { ...cat, updatedAt: now }));
      INITIAL_PRODUCTS.slice(0, 6).forEach((p) =>
        batch.set(doc(db, 'products', p.productId), {
          ...p,
          sellerUid: firebaseUser.uid,
          createdAt: now,
          updatedAt: now,
        }),
      );
      batch.set(doc(db, 'settings', 'global'), { ...DEFAULT_SETTINGS, updatedAt: now });
      await batch.commit();
      notify('Starter catalog synced to Firestore.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  }, [firebaseUser, isAdminClaim, notify]);

  const exportBackupJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: settings.platformName,
      categories,
      products,
      sellers,
      orders,
      transactions,
      promotions,
      complaints,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shopkaro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('JSON backup downloaded.', 'success');
  }, [categories, complaints, notify, orders, products, promotions, sellers, settings, transactions]);

  const value = useMemo<ShopNestContextValue>(
    () => ({
      authReady,
      firebaseUser,
      profile,
      role,
      activeViewRole,
      setActiveViewRole,
      isLiveCloud,
      isAdmin,
      loadingData,
      categories,
      products,
      sellers,
      orders,
      transactions,
      promotions,
      notifications,
      complaints,
      reviews,
      settings,
      cart,
      wishlist,
      toasts,
      dismissToast,
      notify,
      signInWithGoogle,
      signOutUser,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      addProduct,
      updateProduct,
      deleteProduct,
      placeOrder,
      updateOrderStatus,
      submitReview,
      addPromotion,
      togglePromotion,
      deletePromotion,
      addCategory,
      toggleCategory,
      submitComplaint,
      updateComplaintStatus,
      markNotificationRead,
      markAllNotificationsRead,
      updateProfile,
      saveSettings,
      updateSellerStatus,
      syncStarterDataToCloud,
      exportBackupJson,
    }),
    [
      authReady,
      firebaseUser,
      profile,
      role,
      activeViewRole,
      isLiveCloud,
      isAdmin,
      loadingData,
      categories,
      products,
      sellers,
      orders,
      transactions,
      promotions,
      notifications,
      complaints,
      reviews,
      settings,
      cart,
      wishlist,
      toasts,
      dismissToast,
      notify,
      signInWithGoogle,
      signOutUser,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      addProduct,
      updateProduct,
      deleteProduct,
      placeOrder,
      updateOrderStatus,
      submitReview,
      addPromotion,
      togglePromotion,
      deletePromotion,
      addCategory,
      toggleCategory,
      submitComplaint,
      updateComplaintStatus,
      markNotificationRead,
      markAllNotificationsRead,
      updateProfile,
      saveSettings,
      updateSellerStatus,
      syncStarterDataToCloud,
      exportBackupJson,
    ],
  );

  return <ShopNestContext.Provider value={value}>{children}</ShopNestContext.Provider>;
};

export function useShopNest(): ShopNestContextValue {
  const ctx = useContext(ShopNestContext);
  if (!ctx) throw new Error('useShopNest must be used within ShopNestProvider');
  return ctx;
}
