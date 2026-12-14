import { create } from 'zustand';

/**
 * Global modal queue store replacing native window.alert, window.confirm, and window.prompt.
 * Each helper returns a Promise so callers can `await showPrompt(...)` cleanly.
 */
const useModalStore = create((set, get) => ({
  activeModal: null,

  showAlert: ({
    title = 'Notice',
    message = '',
    variant = 'info',
    confirmText = 'OK',
  } = {}) =>
    new Promise((resolve) => {
      set({
        activeModal: {
          mode: 'alert',
          title,
          message,
          variant,
          confirmText,
          resolve,
        },
      });
    }),

  showConfirm: ({
    title = 'Confirm Action',
    message = '',
    variant = 'warning',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
  } = {}) =>
    new Promise((resolve) => {
      set({
        activeModal: {
          mode: 'confirm',
          title,
          message,
          variant,
          confirmText,
          cancelText,
          resolve,
        },
      });
    }),

  showPrompt: ({
    title = 'Enter Details',
    message = '',
    placeholder = '',
    defaultValue = '',
    confirmText = 'Submit',
    cancelText = 'Cancel',
    required = false,
  } = {}) =>
    new Promise((resolve) => {
      set({
        activeModal: {
          mode: 'prompt',
          title,
          message,
          placeholder,
          defaultValue,
          confirmText,
          cancelText,
          required,
          resolve,
        },
      });
    }),

  closeWithResult: (result) => {
    const current = get().activeModal;
    if (current?.resolve) {
      current.resolve(result);
    }
    set({ activeModal: null });
  },
}));

export const showAlert = (options) => {
  const normalized =
    typeof options === 'string' ? { message: options } : options;
  return useModalStore.getState().showAlert(normalized);
};

export const showConfirm = (options) => {
  const normalized =
    typeof options === 'string' ? { message: options } : options;
  return useModalStore.getState().showConfirm(normalized);
};

export const showPrompt = (options) => {
  const normalized =
    typeof options === 'string' ? { message: options } : options;
  return useModalStore.getState().showPrompt(normalized);
};

export default useModalStore;
