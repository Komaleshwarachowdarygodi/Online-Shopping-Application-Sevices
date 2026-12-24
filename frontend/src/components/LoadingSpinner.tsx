import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
    <Loader2 className="h-7 w-7 animate-spin text-gold" />
    <p className="text-sm">{label}</p>
  </div>
);
