export default function Switch({
  checked = false,
  onChange,
  disabled = false,
  id,
  ariaLabel,
  size = 'md',
}) {
  const trackSize = size === 'sm' ? 'h-[15px] w-[26px]' : 'h-5 w-9';
  const thumbSize = size === 'sm' ? 'h-[11px] w-[11px]' : 'h-4 w-4';
  const translate =
    size === 'sm'
      ? checked
        ? 'translate-x-[13px]'
        : 'translate-x-[2px]'
      : checked
      ? 'translate-x-4'
      : 'translate-x-0.5';

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${trackSize} ${
        disabled
          ? 'bg-slate-200 cursor-not-allowed opacity-60'
          : checked
          ? 'bg-blue-600 cursor-pointer'
          : 'bg-slate-300 cursor-pointer hover:bg-slate-400'
      }`}
    >
      <span
        className={`inline-block rounded-full bg-white shadow-xs transition-transform ${thumbSize} ${translate}`}
      />
    </button>
  );
}
