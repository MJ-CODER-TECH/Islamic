import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn.js';

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('h-10 w-10', className)} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-brand-900" />
      <path
        d="M32 10l7.5 14.5L54 32l-14.5 7.5L32 54l-7.5-14.5L10 32l14.5-7.5z"
        fill="none"
        strokeWidth="2.5"
        className="stroke-gold-400"
      />
      <circle cx="32" cy="32" r="5" className="fill-ivory" />
    </svg>
  );
}

export default function Logo({ light = false, className }) {
  return (
    <Link to="/" className={cn('group flex items-center gap-3', className)} aria-label="Sunni Dawate Islami — Home">
      <LogoMark className="transition-transform duration-300 group-hover:scale-105" />
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            'font-display text-lg font-semibold tracking-tight sm:text-xl',
            light ? 'text-white' : 'text-ink'
          )}
        >
          Sunni Dawate Islami
        </span>
        <span className={cn('font-arabic text-sm', light ? 'text-white/60' : 'text-muted')} dir="rtl" lang="ar">
          سنی دعوت اسلامی
        </span>
      </span>
    </Link>
  );
}
