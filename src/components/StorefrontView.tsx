import React, { useMemo, useState } from 'react';
import {
  Check,
  Heart,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { useShopNest } from '../context/ShopNestContext';
import { ProductItem } from '../types/shopnest';
import {
  filterAndSortProducts,
  formatCurrency,
  getDiscountedPrice,
  SortOption,
} from '../utils/commerce';
import { BrandLogoMark, ProductMedia } from './CategoryArt';

interface StorefrontViewProps {
  searchQuery: string;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  onOpenCart: () => void;
  initialProduct?: ProductItem | null;
  onClearInitialProduct?: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  searchQuery,
  selectedCategory,
  onCategoryChange,
  onOpenCart,
  initialProduct,
  onClearInitialProduct,
}) => {
  const {
    products,
    categories,
    wishlist,
    toggleWishlist,
    addToCart,
    reviews,
    submitReview,
    promotions,
  } = useShopNest();

  const [sort, setSort] = useState<SortOption>('popular');
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(initialProduct || null);
  const [chosenSize, setChosenSize] = useState('');
  const [chosenColor, setChosenColor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewError, setReviewError] = useState('');

  React.useEffect(() => {
    if (initialProduct) {
      setActiveProduct(initialProduct);
      setChosenSize(initialProduct.sizes[0] || 'Standard');
      setChosenColor(initialProduct.colors[0] || 'Default');
    }
  }, [initialProduct]);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        search: searchQuery,
        category: selectedCategory,
        maxPrice,
        inStockOnly,
        sort,
      }),
    [products, searchQuery, selectedCategory, maxPrice, inStockOnly, sort],
  );

  const activeOffer = promotions.find((p) => p.active);

  const openDetail = (p: ProductItem) => {
    setActiveProduct(p);
    setChosenSize(p.sizes[0] || 'Standard');
    setChosenColor(p.colors[0] || 'Default');
    setReviewError('');
  };

  const closeDetail = () => {
    setActiveProduct(null);
    onClearInitialProduct?.();
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct) return;
    if (reviewText.trim().length < 4) {
      setReviewError('Please write at least 4 characters for your review.');
      return;
    }
    setReviewError('');
    await submitReview(activeProduct.productId, reviewRating, reviewText);
    setReviewText('');
    setReviewRating(5);
  };

  const productReviews = activeProduct
    ? reviews.filter((r) => r.productId === activeProduct.productId)
    : [];

  return (
    <div className="space-y-5">
      {/* Slim campaign strip */}
      <div className="shopnest-hero-gradient flex flex-wrap items-center justify-between gap-4 rounded-2xl px-6 py-5 text-white shadow-md">
        <div className="flex items-center gap-3.5">
          <BrandLogoMark className="h-12 w-12 shrink-0 rounded-2xl ring-2 ring-white/40" />
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              SHOPKARO Marketplace
            </h1>
            <p className="mt-0.5 text-sm text-white/90">
              Free delivery on orders above Rs. 999 · Verified sellers · Easy returns
            </p>
          </div>
        </div>
        {activeOffer && (
          <div className="rounded-xl bg-white/18 px-4 py-2.5 text-right backdrop-blur-sm">
            <div className="text-[11px] font-semibold text-pink-100">Active Coupon</div>
            <div className="font-mono-num text-sm font-bold">
              {activeOffer.code} · {activeOffer.discountPercent}% OFF
            </div>
          </div>
        )}
      </div>

      {/* Category & Filter Bar */}
      <div className="shopnest-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCategoryChange('All')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-[#171637] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          {categories.filter((c) => c.active).map((c) => (
            <button
              key={c.categoryId}
              type="button"
              onClick={() => onCategoryChange(c.name)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                selectedCategory === c.name
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 font-medium text-slate-600">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Max {formatCurrency(maxPrice)}</span>
            <input
              type="range"
              min={1000}
              max={15000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-24 accent-violet-600"
            />
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded accent-violet-600"
            />
            In stock only
          </label>
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#171632] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
          >
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="shopnest-card p-12 text-center">
          <p className="font-display text-base font-bold text-[#171632]">No products match your filters</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing the search query or widening the price range.</p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('All');
              setMaxPrice(15000);
              setInStockOnly(false);
            }}
            className="mt-4 rounded-full bg-violet-600 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((prod) => {
            const finalPrice = getDiscountedPrice(prod.price, prod.discount);
            const wished = wishlist.includes(prod.productId);
            return (
              <article key={prod.productId} className="shopnest-card shopnest-card-hover flex flex-col overflow-hidden">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50">
                  <button
                    type="button"
                    onClick={() => openDetail(prod)}
                    aria-label={`View details for ${prod.productName}`}
                    className="h-full w-full"
                  >
                    <ProductMedia
                      imageUrl={prod.imageUrl}
                      category={prod.category}
                      alt={prod.productName}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(prod.productId)}
                    aria-label={wished ? `Remove ${prod.productName} from wishlist` : `Save ${prod.productName} to wishlist`}
                    className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 ${
                      wished ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
                    }`}
                  >
                    <Heart className="h-4 w-4" fill={wished ? 'currentColor' : 'none'} />
                  </button>
                  {prod.discount > 0 && (
                    <span className="absolute left-3 top-3 rounded-md bg-rose-600 px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                      -{prod.discount}%
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-[11.5px] text-slate-500">
                    <span>
                      {prod.brand} · {prod.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {prod.rating || 4.8}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDetail(prod)}
                    className="mt-1.5 text-left font-display text-[15.5px] font-bold text-[#171632] hover:text-violet-700"
                  >
                    {prod.productName}
                  </button>

                  <p className="mt-1 line-clamp-2 text-[12.5px] text-slate-500">{prod.description}</p>

                  <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-num text-[16px] font-extrabold text-[#171632]">
                        {formatCurrency(finalPrice)}
                      </span>
                      {prod.discount > 0 && (
                        <span className="ml-2 font-mono-num text-[12px] text-slate-400 line-through">
                          {formatCurrency(prod.price)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={prod.stock <= 0}
                      onClick={() => addToCart(prod, 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {prod.stock > 0 ? 'Add' : 'Out'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      {activeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101129]/60 p-4 backdrop-blur-[2px]">
          <div className="shopnest-scrollbar max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
              <span className="text-xs font-semibold text-slate-500">
                {activeProduct.brand} · {activeProduct.category}
              </span>
              <button
                type="button"
                aria-label="Close product detail"
                onClick={closeDetail}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
              <ProductMedia
                imageUrl={activeProduct.imageUrl}
                category={activeProduct.category}
                alt={activeProduct.productName}
                className="aspect-square w-full rounded-2xl bg-slate-50"
              />

              <div className="flex flex-col">
                <h2 className="font-display text-2xl font-extrabold text-[#171632]">
                  {activeProduct.productName}
                </h2>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {activeProduct.rating || 4.8}
                  </span>
                  <span>{activeProduct.soldCount} sold</span>
                  <span className={activeProduct.stock > 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-600'}>
                    {activeProduct.stock > 0 ? `${activeProduct.stock} in stock` : 'Out of stock'}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline gap-2.5">
                  <span className="font-mono-num text-2xl font-extrabold text-[#171632]">
                    {formatCurrency(getDiscountedPrice(activeProduct.price, activeProduct.discount))}
                  </span>
                  {activeProduct.discount > 0 && (
                    <>
                      <span className="font-mono-num text-sm text-slate-400 line-through">
                        {formatCurrency(activeProduct.price)}
                      </span>
                      <span className="text-xs font-bold text-rose-600">
                        Save {activeProduct.discount}%
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-600">{activeProduct.description}</p>

                {activeProduct.sizes.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-1.5 text-xs font-bold text-[#171632]">Size</div>
                    <div className="flex flex-wrap gap-2">
                      {activeProduct.sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setChosenSize(s)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                            chosenSize === s
                              ? 'bg-[#171637] text-white ring-[#171637]'
                              : 'bg-white text-slate-700 ring-slate-200 hover:ring-violet-400'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeProduct.colors.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-1.5 text-xs font-bold text-[#171632]">Color</div>
                    <div className="flex flex-wrap gap-2">
                      {activeProduct.colors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setChosenColor(c)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                            chosenColor === c
                              ? 'bg-violet-50 text-violet-800 ring-violet-500'
                              : 'bg-white text-slate-700 ring-slate-200 hover:ring-violet-300'
                          }`}
                        >
                          {chosenColor === c && <Check className="h-3 w-3" />}
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    disabled={activeProduct.stock <= 0}
                    onClick={() => {
                      addToCart(activeProduct, 1, chosenSize, chosenColor);
                      closeDetail();
                      onOpenCart();
                    }}
                    className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50"
                  >
                    Buy Now
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(activeProduct.productId)}
                    aria-label="Toggle wishlist"
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 transition ${
                      wishlist.includes(activeProduct.productId)
                        ? 'bg-rose-50 text-rose-600 ring-rose-200'
                        : 'text-slate-600 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Heart className="h-5 w-5" fill={wishlist.includes(activeProduct.productId) ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>
            </div>

            {/* Reviews Section */}
            <div className="border-t border-slate-100 px-6 py-5">
              <h3 className="font-display text-base font-bold text-[#171632]">
                Customer Reviews ({productReviews.length})
              </h3>
              <form onSubmit={handleReviewSubmit} className="mt-3 space-y-2.5 rounded-xl bg-[#F4F5FA] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <span>Your Rating:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewRating(n)}
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`h-4 w-4 ${n <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  rows={2}
                  maxLength={600}
                  placeholder="Share your honest experience with this product..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#171632] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
                />
                {reviewError && <p className="text-xs font-medium text-rose-600">{reviewError}</p>}
                <button
                  type="submit"
                  className="rounded-lg bg-[#171637] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#242352]"
                >
                  Post Review
                </button>
              </form>

              <div className="mt-4 space-y-3">
                {productReviews.length === 0 ? (
                  <p className="text-xs text-slate-500">No reviews yet. Be the first to review this product!</p>
                ) : (
                  productReviews.map((rev) => (
                    <div key={rev.reviewId} className="rounded-xl border border-slate-100 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#171632]">{rev.userName}</span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
