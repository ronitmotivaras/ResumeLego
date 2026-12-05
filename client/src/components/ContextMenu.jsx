import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ContextMenu({ isOpen, x, y, items = [], onClose }) {
  const menuRef = useRef(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    if (!isOpen || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 8;
    let left = x;
    let top = y;
    if (left + rect.width + pad > window.innerWidth) {
      left = Math.max(pad, x - rect.width);
    }
    if (top + rect.height + pad > window.innerHeight) {
      top = Math.max(pad, y - rect.height);
    }
    setPos({ left, top });
  }, [isOpen, x, y]);

  useEffect(() => {
    if (!isOpen) return;
    const firstBtn = menuRef.current?.querySelector('[role="menuitem"]');
    firstBtn?.focus();

    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const menuItems = Array.from(
        menuRef.current?.querySelectorAll('[role="menuitem"]') || []
      );
      if (menuItems.length === 0) return;
      const idx = menuItems.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        menuItems[(idx + 1) % menuItems.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        menuItems[(idx - 1 + menuItems.length) % menuItems.length]?.focus();
      }
    };
    const handleClose = () => onClose();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      style={{ left: pos.left, top: pos.top }}
      className="fixed z-50 w-[180px] rounded-lg bg-white border border-slate-200 shadow-lg py-1"
    >
      {items.map((item, idx) =>
        item.divider ? (
          <div key={`div-${idx}`} className="my-1 border-t border-slate-100" />
        ) : (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            onClick={() => {
              item.onClick();
              onClose();
            }}
            className={`w-full h-9 px-3 flex items-center gap-2 text-[13px] font-medium text-left transition-colors focus:outline-none focus:bg-slate-100 cursor-pointer ${item.danger
              ? 'text-red-600 hover:bg-red-50 focus:bg-red-50'
              : 'text-slate-700 hover:bg-slate-100'
              }`}
          >
            {item.icon && <item.icon className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{item.label}</span>
          </button>
        )
      )}
    </div>,
    document.body
  );
}
