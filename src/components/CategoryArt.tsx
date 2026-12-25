import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/seedCatalog';

export const SHOPKARO_LOGO_URL = '/src/assets/images/shopkaro_logo_mark_1798187194994.jpg';

export const BrandLogoMark: React.FC<{ className?: string }> = ({ className = 'h-10 w-10' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="sk-bag-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF9E44" />
            <stop offset="50%" stopColor="#F03D9D" />
            <stop offset="100%" stopColor="#7B3BFF" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#sk-bag-grad)" />
        <path
          d="M10 13H13.5L16 25H28.5L31 16H15"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17.5" cy="29.5" r="2" fill="#FFFFFF" />
        <circle cx="27" cy="29.5" r="2" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <div className={`overflow-hidden rounded-xl ring-2 ring-white/25 shadow-lg shadow-fuchsia-600/30 bg-gradient-to-br from-violet-600 via-pink-500 to-orange-400 ${className}`}>
      <img
        src={SHOPKARO_LOGO_URL}
        alt="SHOPKARO shopping logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover scale-[1.08]"
      />
    </div>
  );
};

export const TeddyIllustration: React.FC<{ className?: string }> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
    <circle cx="28" cy="24" r="11" fill="#C97D38" />
    <circle cx="28" cy="24" r="6" fill="#E8B074" />
    <circle cx="68" cy="24" r="11" fill="#C97D38" />
    <circle cx="68" cy="24" r="6" fill="#E8B074" />
    <ellipse cx="48" cy="64" rx="23" ry="21" fill="#D48842" />
    <ellipse cx="48" cy="66" rx="13" ry="12" fill="#F2CA9B" />
    <ellipse cx="26" cy="57" rx="8" ry="13" transform="rotate(20 26 57)" fill="#C97D38" />
    <ellipse cx="70" cy="57" rx="8" ry="13" transform="rotate(-20 70 57)" fill="#C97D38" />
    <ellipse cx="34" cy="80" rx="10" ry="7.5" fill="#BE7330" />
    <ellipse cx="62" cy="80" rx="10" ry="7.5" fill="#BE7330" />
    <circle cx="48" cy="36" r="20" fill="#D88E46" />
    <ellipse cx="48" cy="42" rx="9" ry="7.5" fill="#F4CE9E" />
    <circle cx="41" cy="33" r="2.8" fill="#2A1B12" />
    <circle cx="55" cy="33" r="2.8" fill="#2A1B12" />
    <circle cx="40.2" cy="32.2" r="0.9" fill="#FFFFFF" />
    <circle cx="54.2" cy="32.2" r="0.9" fill="#FFFFFF" />
    <ellipse cx="48" cy="39.5" rx="3.8" ry="2.6" fill="#3B2316" />
    <path d="M44 43.8Q48 47 52 43.8" fill="none" stroke="#3B2316" strokeWidth="1.8" strokeLinecap="round" />
    <rect x="37" y="51" width="22" height="5" rx="2.5" fill="#E11D74" opacity="0.9" />
  </svg>
);

export const SidebarPromoArt: React.FC = () => (
  <svg viewBox="0 0 220 96" className="w-full h-24 select-none" aria-hidden="true">
    <defs>
      <linearGradient id="gift-purple" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#9333EA" />
        <stop offset="100%" stopColor="#4F46E5" />
      </linearGradient>
      <linearGradient id="gift-pink" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FF7A45" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
      <linearGradient id="wave-glow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#7C3AED" />
        <stop offset="50%" stopColor="#EC4899" />
        <stop offset="100%" stopColor="#A855F7" />
      </linearGradient>
    </defs>
    <path d="M0 78Q55 44 115 68T220 56V96H0Z" fill="url(#wave-glow)" opacity="0.85" />
    <path d="M0 86Q70 60 140 80T220 72V96H0Z" fill="#EC4899" opacity="0.45" />
    <rect x="44" y="34" width="38" height="44" rx="5" fill="url(#gift-pink)" transform="rotate(-8 63 56)" />
    <path d="M54 34C54 24 68 24 68 34" fill="none" stroke="#FDBA74" strokeWidth="2.5" transform="rotate(-8 63 56)" />
    <rect x="86" y="42" width="48" height="40" rx="5" fill="url(#gift-purple)" />
    <rect x="106" y="42" width="8" height="40" fill="#FDE047" opacity="0.85" />
    <rect x="82" y="37" width="56" height="10" rx="3" fill="#A855F7" />
    <rect x="142" y="50" width="30" height="32" rx="4" fill="#FB923C" transform="rotate(8 157 66)" />
    <path d="M150 50C150 42 162 42 162 50" fill="none" stroke="#FFF7ED" strokeWidth="2" transform="rotate(8 157 66)" />
  </svg>
);

export const ProductMedia: React.FC<{
  imageUrl?: string;
  category: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}> = ({ imageUrl, category, alt, className = '', imgClassName = 'h-full w-full object-cover' }) => {
  const [failed, setFailed] = useState(false);
  const resolved = imageUrl || CATEGORY_IMAGES[category] || '';

  if (category === 'Toys & Games' && !imageUrl) {
    return (
      <div className={`flex items-center justify-center bg-[#FFEBF0] ${className}`}>
        <TeddyIllustration className="h-[78%] w-[78%] drop-shadow-sm" />
      </div>
    );
  }

  if (!resolved || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-violet-50 via-pink-50 to-amber-50 text-violet-400 ${className}`}>
        <Package className="h-7 w-7" />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <img
        src={resolved}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
};
