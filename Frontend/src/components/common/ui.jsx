import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Loader2,
  AlertTriangle,
  Inbox,
  ChevronLeft,
  ChevronRight,
  ChevronRight as BreadcrumbArrow,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
} from 'lucide-react';
import { cn } from '../../utils/cn.js';

// ── Button ──────────────────────────────────────────────────
const buttonVariants = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-sm hover:shadow-md',
  gold: 'bg-gold-400 text-brand-950 hover:bg-gold-500 shadow-sm hover:shadow-md',
  outline: 'border border-brand-700/30 text-brand-800 hover:bg-brand-50 hover:border-brand-700/50',
  'outline-light':
    'border border-white/40 text-white hover:bg-white/10 hover:border-white/70',
  ghost: 'text-brand-800 hover:bg-brand-50',
  light: 'bg-white text-brand-800 hover:bg-ivory shadow-sm hover:shadow-md',
  dark: 'bg-brand-950 text-ivory hover:bg-brand-900 shadow-sm hover:shadow-md',
};

const buttonSizes = {
  sm: 'text-sm px-4 py-2 gap-1.5',
  md: 'text-sm px-6 py-2.5 gap-2',
  lg: 'text-base px-8 py-3.5 gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  to,
  href,
  className,
  children,
  ...props
}) {
  const cls = cn(
    'inline-flex items-center justify-center font-semibold rounded-full transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
    buttonVariants[variant],
    buttonSizes[size],
    className
  );
  if (to) {
    return (
      <Link to={to} className={cls} {...props}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={cls} {...props}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} {...props}>
      {children}
    </button>
  );
}

// ── Badge ───────────────────────────────────────────────────
const badgeVariants = {
  default: 'bg-brand-50 text-brand-800 border border-brand-200',
  gold: 'bg-gold-100 text-gold-600 border border-gold-200',
  light: 'bg-white/10 text-white border border-white/20',
  outline: 'bg-transparent text-muted border border-line',
  dark: 'bg-brand-900/80 text-ivory border border-brand-700/60',
};

export function Badge({ variant = 'default', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]',
        badgeVariants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

// ── Card ────────────────────────────────────────────────────
export function Card({ className, children, hover = false, ...props }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-white shadow-[0_1px_3px_rgba(13,42,36,0.06)]',
        hover &&
          'transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_-16px_rgba(13,42,36,0.18)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ── SectionHeading ──────────────────────────────────────────
export function SectionHeading({ eyebrow, title, description, align = 'left', light = false }) {
  const alignCls = align === 'center' ? 'text-center mx-auto' : 'text-left';
  return (
    <div className={cn('max-w-2xl', alignCls)}>
      {eyebrow && (
        <p
          className={cn(
            'mb-3 text-[11px] font-semibold uppercase tracking-[0.22em]',
            light ? 'text-gold-300' : 'text-gold-500'
          )}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          'font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.1] tracking-tight',
          light ? 'text-white' : 'text-ink'
        )}
      >
        {title}
      </h2>
      {description && (
        <p className={cn('mt-4 text-base leading-relaxed', light ? 'text-white/70' : 'text-muted')}>
          {description}
        </p>
      )}
    </div>
  );
}

// ── Spinner / PageLoader ────────────────────────────────────
export function Spinner({ className }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin', className)} aria-hidden="true" />;
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4" role="status">
      <Spinner className="h-8 w-8 text-brand-600" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

// ── EmptyState / ErrorState ─────────────────────────────────
export function EmptyState({ icon, title, description, action }) {
  const Icon = icon || Inbox;
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50/50 px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

// ── Form controls ───────────────────────────────────────────
export function Field({ label, error, required, children, htmlFor, hint }) {
  return (
    <div>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
          {label} {required && <span className="text-gold-600">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600" role="alert">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
}

const inputBase =
  'w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400';

export function Input({ error, className, ...props }) {
  return (
    <input
      className={cn(inputBase, error ? 'border-red-300' : 'border-line', className)}
      aria-invalid={Boolean(error)}
      {...props}
    />
  );
}

export function Textarea({ error, className, ...props }) {
  return (
    <textarea
      className={cn(inputBase, 'min-h-[120px] resize-y', error ? 'border-red-300' : 'border-line', className)}
      aria-invalid={Boolean(error)}
      {...props}
    />
  );
}

export function Select({ error, className, children, ...props }) {
  return (
    <select
      className={cn(inputBase, 'appearance-none bg-no-repeat pr-10', error ? 'border-red-300' : 'border-line', className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235b6962' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundPosition: 'right 0.9rem center',
      }}
      aria-invalid={Boolean(error)}
      {...props}
    >
      {children}
    </select>
  );
}

// ── Modal ───────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-brand-950/55 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-scale-in sm:rounded-3xl',
          sizes[size]
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-brand-50 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-line bg-parchment px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

// ── Tabs ────────────────────────────────────────────────────
export function Tabs({ tabs, active, onChange, className }) {
  return (
    <div
      role="tablist"
      aria-label="Categories"
      className={cn('inline-flex flex-wrap items-center gap-1 rounded-full border border-line bg-white p-1.5', className)}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === active || tab === active;
        const id = typeof tab === 'string' ? tab : tab.id;
        const label = typeof tab === 'string' ? tab : tab.label;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onChange(id)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-medium transition-all duration-300',
              isActive ? 'bg-brand-700 text-white shadow-sm' : 'text-muted hover:bg-brand-50 hover:text-ink'
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

// ── Pagination ──────────────────────────────────────────────
export function Pagination({ page, totalPages, onChange, className }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <nav aria-label="Pagination" className={cn('flex items-center justify-center gap-2', className)}>
      <Button
        variant="outline"
        size="sm"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Previous</span>
      </Button>
      <div className="hidden items-center gap-1 md:flex">
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium transition-colors',
              p === page
                ? 'bg-brand-700 text-white'
                : 'text-muted hover:bg-brand-50 hover:text-ink'
            )}
          >
            {p}
          </button>
        ))}
      </div>
      <span className="text-sm text-muted md:hidden">
        Page {page} of {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </nav>
  );
}

// ── Breadcrumb ──────────────────────────────────────────────
export function Breadcrumb({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-1.5">
              {item.to && !isLast ? (
                <Link to={item.to} className="transition-colors hover:text-brand-700">
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? 'font-medium text-ink' : ''} aria-current={isLast ? 'page' : undefined}>
                  {item.label}
                </span>
              )}
              {!isLast && <BreadcrumbArrow className="h-3.5 w-3.5 text-line" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ── Reveal (scroll-in animation) ────────────────────────────
export function Reveal({ children, className, delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(className, visible ? 'animate-fade-up' : 'opacity-0')}
      style={visible ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

// ── MediaPlaceholder (visual placeholder for media library) ─
const palette = [
  ['bg-brand-700', 'text-gold-300'],
  ['bg-brand-800', 'text-gold-200'],
  ['bg-brand-600', 'text-gold-100'],
  ['bg-brand-900', 'text-gold-300'],
];

export function MediaPlaceholder({ type, index = 0, className, iconClassName, label }) {
  const [bg, fg] = palette[index % palette.length];
  const Icon = type === 'video' ? VideoIcon : type === 'audio' ? Music : ImageIcon;
  return (
    <div
      className={cn(
        'pattern-stars-light relative flex items-center justify-center overflow-hidden',
        bg,
        className
      )}
      role="img"
      aria-label={label || 'Media placeholder'}
    >
      <Icon className={cn('h-10 w-10 opacity-70', fg, iconClassName)} aria-hidden="true" />
    </div>
  );
}

// ── PageHeader (shared inner-page hero) ─────────────────────
export function PageHeader({ title, description, children, pattern = true }) {
  return (
    <header className="relative overflow-hidden bg-brand-950 pattern-stars-light">
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">{description}</p>
        )}
        {children && <div className="mt-8">{children}</div>}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/5" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/10" aria-hidden="true" />
      </div>
    </header>
  );
}

// ── Avatar (initials) ───────────────────────────────────────
export function InitialsAvatar({ name, className }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-brand-100 font-display text-sm font-semibold text-brand-800',
        className
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
