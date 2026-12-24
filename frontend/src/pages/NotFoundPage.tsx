import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => (
  <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-16 text-center">
    <div className="cs-card w-full space-y-5 p-12">
      <Compass className="mx-auto h-12 w-12 text-gold" />
      <h1 className="font-display text-4xl font-extrabold text-white">404</h1>
      <p className="text-sm text-slate-400">The page you are looking for does not exist.</p>
      <Link to="/" className="cs-btn-primary">Return Home</Link>
    </div>
  </div>
);
