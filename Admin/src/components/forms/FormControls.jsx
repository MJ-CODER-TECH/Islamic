import { useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "../../utils/cn";

const baseField =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm text-forest-900 placeholder:text-slate-400 transition focus:border-emerald-deep focus:outline-none focus:ring-2 focus:ring-emerald-deep/15 disabled:bg-slate-50 disabled:text-slate-400";

export function Field({ label, htmlFor, required, error, hint, children, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-slate-400">{hint}</p>
      )}
    </div>
  );
}

export function Input({ label, error, hint, required, className, id, ...props }) {
  const fieldId = id || props.name;
  return (
    <Field label={label} htmlFor={fieldId} required={required} error={error} hint={hint} className={className}>
      <input
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={cn(baseField, error ? "border-red-300" : "border-slate-200")}
        {...props}
      />
    </Field>
  );
}

export function Textarea({ label, error, hint, required, rows = 4, className, id, ...props }) {
  const fieldId = id || props.name;
  return (
    <Field label={label} htmlFor={fieldId} required={required} error={error} hint={hint} className={className}>
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={cn(baseField, "resize-y", error ? "border-red-300" : "border-slate-200")}
        {...props}
      />
    </Field>
  );
}

export function Select({ label, error, hint, required, options = [], placeholder, className, id, ...props }) {
  const fieldId = id || props.name;
  return (
    <Field label={label} htmlFor={fieldId} required={required} error={error} hint={hint} className={className}>
      <div className="relative">
        <select
          id={fieldId}
          aria-invalid={Boolean(error)}
          className={cn(baseField, "appearance-none pr-9", error ? "border-red-300" : "border-slate-200")}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const value = typeof opt === "string" ? opt : opt.value;
            const text = typeof opt === "string" ? opt : opt.label;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
      </div>
    </Field>
  );
}

export function MultiSelect({ label, options = [], value = [], onChange, error, hint, className }) {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((opt) => {
          const v = typeof opt === "string" ? opt : opt.value;
          const text = typeof opt === "string" ? opt : opt.label;
          const active = value.includes(v);
          return (
            <button
              type="button"
              key={v}
              aria-pressed={active}
              onClick={() => toggle(v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                active
                  ? "border-emerald-deep bg-emerald-50 text-emerald-deep"
                  : "border-slate-200 bg-white text-slate-600 hover:border-emerald-deep/40"
              )}
            >
              {active && <Check size={12} aria-hidden="true" />}
              {text}
            </button>
          );
        })}
      </div>
    </Field>
  );
}

export function TagInput({ label, value = [], onChange, placeholder = "Type and press Enter", hint, error }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const tag = draft.trim();
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setDraft("");
  };
  return (
    <Field label={label} hint={hint} error={error}>
      <div className={cn(baseField, "flex flex-wrap items-center gap-1.5 border-slate-200 py-1.5")}>
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-deep"
          >
            {tag}
            <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))}>
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          className="min-w-[120px] flex-1 border-0 bg-transparent p-1 text-sm outline-none"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          aria-label={label || "Tags"}
        />
      </div>
    </Field>
  );
}

export function Toggle({ label, description, checked = false, onChange, disabled }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      <span className="flex-1">
        <span className="block text-sm font-medium text-forest-900">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
        />
        <span className="h-5 w-9 rounded-full bg-slate-300 transition peer-checked:bg-emerald-deep peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-deep/30" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

export function Checkbox({ label, checked, onChange, className, ...props }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700", className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-emerald-deep accent-[#05603a]"
        {...props}
      />
      {label}
    </label>
  );
}

export function DateInput(props) {
  return <Input type="date" {...props} />;
}

export function TimeInput(props) {
  return <Input type="time" {...props} />;
}

export function FormGrid({ cols = 2, children, className }) {
  return (
    <div className={cn("grid gap-4", cols === 2 ? "sm:grid-cols-2" : cols === 3 ? "sm:grid-cols-3" : "", className)}>
      {children}
    </div>
  );
}

export function FormSection({ title, description, children }) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-forest-900">{title}</h3>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}
