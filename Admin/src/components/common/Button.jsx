import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

const VARIANTS = {
  primary:
    "bg-emerald-deep text-white hover:bg-forest focus-visible:outline-emerald-deep shadow-sm shadow-emerald-900/10",
  secondary:
    "bg-white text-forest border border-slate-200 hover:border-emerald-deep/40 hover:bg-emerald-50",
  gold: "bg-gold text-white hover:bg-[#9d7634] shadow-sm",
  ghost: "text-forest hover:bg-emerald-50",
  danger: "bg-red-600 text-white hover:bg-red-700",
  outlineDanger: "border border-red-200 text-red-600 hover:bg-red-50",
  subtle: "bg-ivory-200 text-forest hover:bg-[#e4e2d6]",
};

const SIZES = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
  icon: "h-9 w-9 justify-center",
};

export function Button({
  as: Tag = "button",
  variant = "primary",
  size = "md",
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  disabled,
  ...props
}) {
  return (
    <Tag
      className={cn(
        "inline-flex items-center rounded-lg font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      disabled={Tag === "button" ? disabled || loading : undefined}
      {...props}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" />
      )}
      {children}
      {IconRight && <IconRight size={16} aria-hidden="true" />}
    </Tag>
  );
}

export default Button;
