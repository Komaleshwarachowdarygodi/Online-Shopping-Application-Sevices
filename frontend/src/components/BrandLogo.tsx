import React from 'react';
import { ShoppingBag } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-gold-ink shadow-gold">
        <ShoppingBag className="h-5 w-5 stroke-[2.3]" />
      </span>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight text-white">
          Cart<span className="text-gold">Sphere</span>
        </span>
      )}
    </span>
  );
};
