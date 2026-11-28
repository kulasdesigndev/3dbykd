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
        if (closeOnCancel) onClose();
        else event.preventDefault();
      }}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
