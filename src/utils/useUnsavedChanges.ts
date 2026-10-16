import { useState, useEffect, useRef, useCallback } from "react";

export function useUnsavedChanges(isDirty: boolean, title: string, message: string) {
  const [showConfirm, setShowConfirm] = useState(false);
  const navigateToRef = useRef<string | null>(null);
  const origPushRef = useRef<typeof window.history.pushState | null>(null);
  const origReplaceRef = useRef<typeof window.history.replaceState | null>(null);
  const handlerRef = useRef<((e: BeforeUnloadEvent) => void) | null>(null);
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  // Función para saltar temporalmente la protección (usada tras guardar exitoso)
  const skipOnce = useCallback(() => {
    if (origPushRef.current) {
      window.history.pushState = origPushRef.current;
      window.history.replaceState = origReplaceRef.current!;
      if (handlerRef.current) window.removeEventListener("beforeunload", handlerRef.current);
      origPushRef.current = null;
      origReplaceRef.current = null;
      handlerRef.current = null;
    }
  }, []);

  const markSaved = useCallback(() => {
    isDirtyRef.current = false;
    setShowConfirm(false);
    navigateToRef.current = null;
    if (origPushRef.current) {
      window.history.pushState = origPushRef.current;
      window.history.replaceState = origReplaceRef.current!;
      if (handlerRef.current) window.removeEventListener("beforeunload", handlerRef.current);
      origPushRef.current = null;
      origReplaceRef.current = null;
      handlerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isDirty && !origPushRef.current) {
      return;
    }

    if (isDirty && !origPushRef.current) {
      origPushRef.current = window.history.pushState.bind(window.history);
      origReplaceRef.current = window.history.replaceState.bind(window.history);

      window.history.pushState = function (data: any, unused: string, url?: string | URL | null) {
        if (!isDirtyRef.current) {
          return origPushRef.current!(data, unused, url);
        }
        const urlStr = url ? (typeof url === "string" ? url : url.toString()) : null;
        if (!urlStr) {
          return origPushRef.current!(data, unused, url);
        }
        const currentPath = window.location.pathname + window.location.search;
        const newPath = urlStr.startsWith("http") ? new URL(urlStr).pathname + new URL(urlStr).search : urlStr;
        if (newPath === currentPath) {
          return origPushRef.current!(data, unused, url);
        }
        navigateToRef.current = urlStr;
        setShowConfirm(true);
      };

      window.history.replaceState = function (data: any, unused: string, url?: string | URL | null) {
        return origReplaceRef.current!(data, unused, url);
      };

      handlerRef.current = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
      window.addEventListener("beforeunload", handlerRef.current);
    }

    if (!isDirty && origPushRef.current) {
      window.history.pushState = origPushRef.current;
      window.history.replaceState = origReplaceRef.current!;
      if (handlerRef.current) window.removeEventListener("beforeunload", handlerRef.current);
      origPushRef.current = null;
      origReplaceRef.current = null;
      handlerRef.current = null;
    }

    return () => {
      if (origPushRef.current) {
        window.history.pushState = origPushRef.current;
        window.history.replaceState = origReplaceRef.current!;
        if (handlerRef.current) window.removeEventListener("beforeunload", handlerRef.current);
        origPushRef.current = null;
        origReplaceRef.current = null;
        handlerRef.current = null;
      }
    };
  }, [isDirty]);

  const handleConfirm = () => {
    setShowConfirm(false);
    skipOnce();
    if (navigateToRef.current) {
      window.location.href = navigateToRef.current;
    }
  };

  const handleCancel = () => {
    setShowConfirm(false);
    navigateToRef.current = null;
  };

  return { showConfirm, confirmTitle: title, confirmMessage: message, handleConfirm, handleCancel, skipOnce, markSaved };
}
