export function Card({ children, className = '', onClick, interactive = false }) {
  return (
    <div
      className={`bg-bg-surface border border-bg-border rounded-2xl p-6 ${interactive ? 'hover:border-fire-600/40 cursor-pointer transition-colors' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const base = 'rounded-xl px-6 py-3 font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-fire-500 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-fire-600 hover:bg-fire-500 text-white',
    ghost: 'border border-bg-border hover:border-fire-600 text-text-primary',
    danger: 'bg-danger-500 hover:bg-danger-500/80 text-white',
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input({ label, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm text-text-secondary mb-1.5">{label}</label>}
      <input
        className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary focus:border-fire-500 focus:ring-1 focus:ring-fire-500 outline-none transition-colors"
        {...props}
      />
    </div>
  );
}

export function Select({ label, options, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm text-text-secondary mb-1.5">{label}</label>}
      <select
        className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary focus:border-fire-500 focus:ring-1 focus:ring-fire-500 outline-none transition-colors"
        {...props}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

export function Slider({ label, value, onChange, min, max, step = 1, suffix = '', className = '' }) {
  return (
    <div className={className}>
      {label && (
        <div className="flex justify-between mb-1.5">
          <label className="text-sm text-text-secondary">{label}</label>
          <span className="text-sm font-mono text-fire-400">{value}{suffix}</span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-fire-500"
      />
    </div>
  );
}

export function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {title && <h2 className="text-lg font-semibold mb-4">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
