"use client";
import * as React from "react"

type ToastAction = { type: 'ADD_TOAST'|'UPDATE_TOAST'|'DISMISS_TOAST'|'REMOVE_TOAST'; toast?: ToastRecord; toastId?: string };
type ToastRecord = { id: string; title?: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void } & Record<string, any>;

const TOAST_LIMIT = 1;
const TOAST_REMOVE_DELAY = 1000000;

const toastTimeouts = new Map<string, any>();

let count = 0;
function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER;
  return count.toString();
}

function addToRemoveQueue(toastId: string) {
  if (toastTimeouts.has(toastId)) return;
  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId);
    dispatch({ type: 'REMOVE_TOAST', toastId });
  }, TOAST_REMOVE_DELAY);
  toastTimeouts.set(toastId, timeout);
}

export const reducer = (state: { toasts: ToastRecord[] }, action: ToastAction) => {
  switch (action.type) {
    case 'ADD_TOAST':
      return { ...state, toasts: [action.toast!, ...state.toasts].slice(0, TOAST_LIMIT) };
    case 'UPDATE_TOAST':
      return { ...state, toasts: state.toasts.map(t => t.id === action.toast!.id ? { ...t, ...action.toast } : t) };
    case 'DISMISS_TOAST': {
      const { toastId } = action;
      if (toastId) addToRemoveQueue(toastId); else state.toasts.forEach(t => addToRemoveQueue(t.id));
      return { ...state, toasts: state.toasts.map(t => (t.id === toastId || toastId === undefined) ? { ...t, open: false } : t) };
    }
    case 'REMOVE_TOAST':
      if (action.toastId === undefined) return { ...state, toasts: [] };
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.toastId) };
  }
};

const listeners: Array<(state: { toasts: ToastRecord[] }) => void> = [];
let memoryState: { toasts: ToastRecord[] } = { toasts: [] };

function dispatch(action: ToastAction) {
  // @ts-ignore exhaustive switch handled
  memoryState = reducer(memoryState, action);
  listeners.forEach(l => l(memoryState));
}

function toast(props: Omit<ToastRecord, 'id'>) {
  const id = genId();
  const update = (props: Partial<ToastRecord>) => dispatch({ type: 'UPDATE_TOAST', toast: { ...props, id } });
  const dismiss = () => dispatch({ type: 'DISMISS_TOAST', toastId: id });
  dispatch({ type: 'ADD_TOAST', toast: { ...props, id, open: true, onOpenChange: (open) => { if (!open) dismiss(); } } });
  return { id, dismiss, update };
}

function useToast() {
  const [state, setState] = React.useState(memoryState);
  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) listeners.splice(index, 1);
    };
  }, []);
  return { ...state, toast, dismiss: (toastId?: string) => dispatch({ type: 'DISMISS_TOAST', toastId }) };
}

export { useToast, toast }


