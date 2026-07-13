import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

export function ToastContainer() {
  const { state, dispatch } = useApp();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {state.toasts.map(toast => (
        <Toast key={toast.id} toast={toast} onDismiss={() => dispatch({ type: 'REMOVE_TOAST', id: toast.id })} />
      ))}
    </div>
  );
}

function Toast({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const colors = {
    success: 'border-wealth-600 bg-wealth-600/10',
    error: 'border-danger-500 bg-danger-500/10',
    info: 'border-info-500 bg-info-500/10',
  };

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${colors[toast.toastType] || colors.info} bg-bg-surface backdrop-blur-sm animate-[slideUp_0.3s_ease-out]`}>
      <span className="text-sm text-text-primary">{toast.message}</span>
      <button onClick={onDismiss} className="text-text-muted hover:text-text-primary">
        <X size={14} />
      </button>
    </div>
  );
}
