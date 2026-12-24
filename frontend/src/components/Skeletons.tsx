import React from 'react';

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => (
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="cs-card overflow-hidden">
        <div className="aspect-[4/3] w-full cs-skeleton" />
        <div className="space-y-3 p-4">
          <div className="h-4 w-3/4 rounded-md cs-skeleton" />
          <div className="space-y-1.5">
            <div className="h-3 w-full rounded-md cs-skeleton" />
            <div className="h-3 w-2/3 rounded-md cs-skeleton" />
          </div>
          <div className="flex items-center justify-between border-t border-border-subtle/70 pt-3">
            <div className="h-6 w-20 rounded-md cs-skeleton" />
            <div className="h-8 w-20 rounded-full cs-skeleton" />
          </div>
        </div>
      </div>
    ))}
  </div>
);
