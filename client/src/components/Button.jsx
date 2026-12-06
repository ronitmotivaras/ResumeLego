export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer';

  const variants = {
    primary: 'bg-slate-900 text-white shadow-xs hover:bg-slate-800 focus-visible:ring-slate-900',
    secondary:
      'bg-white text-slate-700 border border-slate-300 shadow-2xs hover:bg-slate-50 hover:border-slate-400 focus-visible:ring-slate-400',
    danger: 'bg-red-600 text-white shadow-xs hover:bg-red-700 focus-visible:ring-red-600',
    dangerOutline:
      'bg-white text-red-600 border border-red-300 shadow-2xs hover:bg-red-50 hover:border-red-400 focus-visible:ring-red-400 disabled:text-slate-400 disabled:border-slate-200 disabled:bg-slate-50 disabled:opacity-100',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400',
  };

  const sizes = {
    sm: 'text-xs px-2.5 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-5 py-2.5',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
