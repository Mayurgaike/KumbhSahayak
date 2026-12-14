import React, { useEffect, useState } from 'react';
import {
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
  HelpCircle,
} from 'lucide-react';
import { Button } from './Button';
import useModalStore from '../../store/useModalStore';

const SIZE_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

const VARIANT_META = {
  info: {
    Icon: Info,
    badgeClass: 'bg-amber-50 text-brand-maroon border-amber-200',
    headerClass: 'bg-brand-maroon text-white',
    buttonVariant: 'primary',
  },
  success: {
    Icon: CheckCircle2,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    headerClass: 'bg-emerald-800 text-white',
    buttonVariant: 'primary',
  },
  warning: {
    Icon: AlertTriangle,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    headerClass: 'bg-brand-maroon text-white',
    buttonVariant: 'primary',
  },
  danger: {
    Icon: AlertTriangle,
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    headerClass: 'bg-red-800 text-white',
    buttonVariant: 'danger',
  },
  prompt: {
    Icon: HelpCircle,
    badgeClass: 'bg-amber-50 text-brand-maroon border-amber-200',
    headerClass: 'bg-brand-maroon text-white',
    buttonVariant: 'primary',
  },
};

/**
 * Reusable themed Modal dialog for declarative and imperative popups across KumbhSahayak.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'md',
  variant = 'info',
  children,
  footer,
  closeOnBackdrop = true,
  hideCloseButton = false,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && onClose) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const meta = VARIANT_META[variant] || VARIANT_META.info;
  const Icon = meta.Icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kumbh-modal-title"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full ${SIZE_CLASSES[size] || SIZE_CLASSES.md} bg-[#FFFDF9] border border-[#E6D9C5] rounded-2xl shadow-2xl overflow-hidden text-text-primary`}
      >
        <div
          className={`px-5 py-3.5 flex items-center justify-between border-b border-[#E6D9C5]/60 ${meta.headerClass}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon className="w-5 h-5 shrink-0 text-accent-gold" />
            <div className="min-w-0">
              <h3
                id="kumbh-modal-title"
                className="font-serif font-bold text-base truncate text-white"
              >
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-amber-100/85 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          {!hideCloseButton && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1 rounded-lg hover:bg-black/15 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 text-sm text-text-primary space-y-3">
          {children}
        </div>

        {footer && (
          <div className="px-5 py-3.5 bg-[#FAF5EB] border-t border-[#E6D9C5] flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Global host mounted at the app root that renders alerts, confirmations, and prompts
 * queued through useModalStore (showAlert, showConfirm, showPrompt).
 */
export function GlobalModalHost() {
  const activeModal = useModalStore((state) => state.activeModal);
  const closeWithResult = useModalStore((state) => state.closeWithResult);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (activeModal?.mode === 'prompt') {
      setInputValue(activeModal.defaultValue ?? '');
    } else {
      setInputValue('');
    }
  }, [activeModal]);

  if (!activeModal) return null;

  const isPrompt = activeModal.mode === 'prompt';
  const isConfirm = activeModal.mode === 'confirm';
  const variant = isPrompt ? 'prompt' : activeModal.variant || 'info';
  const meta = VARIANT_META[variant] || VARIANT_META.info;

  const handleCancel = () => {
    if (isPrompt) closeWithResult(null);
    else if (isConfirm) closeWithResult(false);
    else closeWithResult(true);
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (isPrompt) {
      if (activeModal.required && !inputValue.trim()) return;
      closeWithResult(inputValue);
    } else {
      closeWithResult(true);
    }
  };

  return (
    <Modal
      isOpen={Boolean(activeModal)}
      onClose={handleCancel}
      title={activeModal.title}
      subtitle="KumbhSahayak — Nashik Simhastha 2027–28"
      variant={variant}
      size="md"
      footer={
        <>
          {(isPrompt || isConfirm) && (
            <Button type="button" variant="outline" size="sm" onClick={handleCancel}>
              {activeModal.cancelText || 'Cancel'}
            </Button>
          )}
          <Button
            type="button"
            variant={meta.buttonVariant}
            size="sm"
            onClick={handleSubmit}
          >
            {activeModal.confirmText || 'OK'}
          </Button>
        </>
      }
    >
      {activeModal.message && (
        <p className="text-sm text-text-primary leading-relaxed whitespace-pre-line">
          {activeModal.message}
        </p>
      )}

      {isPrompt && (
        <form onSubmit={handleSubmit} className="pt-1">
          <input
            type="text"
            autoFocus
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={activeModal.placeholder || 'Enter value...'}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6D9C5] rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-saffron/40 focus:border-brand-maroon text-text-primary"
          />
        </form>
      )}
    </Modal>
  );
}

export default Modal;
