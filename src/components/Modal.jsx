import { useEffect, useRef } from "react";

export default function Modal({
  className = "",
  labelId,
  onClose,
  children,
  closeOnBackdrop = true,
  closeOnCancel = true,
}) {
  const dialogRef = useRef(null);
  const closeRequestedRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`dialog ${className}`}
      aria-labelledby={labelId}
      onCancel={(event) => {
        event.preventDefault();
        if (closeOnCancel && !closeRequestedRef.current) {
          closeRequestedRef.current = true;
          onClose();
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !closeOnCancel) return;
        event.preventDefault();
        event.stopPropagation();
        if (!closeRequestedRef.current) {
          closeRequestedRef.current = true;
          onClose();
        }
      }}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
