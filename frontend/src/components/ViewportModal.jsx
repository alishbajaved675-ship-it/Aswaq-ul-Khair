import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ViewportModal({ children, className = 'viewport-modal-overlay', onClose }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => event.key === 'Escape' && onClose?.();
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return createPortal(
    <div className={className} role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}>
      {children}
    </div>,
    document.body,
  );
}
