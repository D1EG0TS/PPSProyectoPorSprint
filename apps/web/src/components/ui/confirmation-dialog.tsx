"use client";

import { useState, useEffect } from "react";

interface ChildItem {
  id: string;
  name: string;
  code: string;
}

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "danger" | "cascade";
  children?: ChildItem[];
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  message,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  variant = "default",
  children,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(open);
  }, [open]);

  if (!isVisible) return null;

  const getVariantStyles = () => {
    switch (variant) {
      case "danger":
        return {
          bg: "bg-red-50",
          border: "border-red-200",
          title: "text-red-800",
          message: "text-red-600",
          confirmBtn: "bg-red-600 hover:bg-red-700 text-white",
        };
      case "cascade":
        return {
          bg: "bg-amber-50",
          border: "border-amber-200",
          title: "text-amber-800",
          message: "text-amber-600",
          confirmBtn: "bg-amber-600 hover:bg-amber-700 text-white",
        };
      default:
        return {
          bg: "bg-white",
          border: "border-gray-200",
          title: "text-gray-900",
          message: "text-gray-600",
          confirmBtn: "bg-gray-900 hover:bg-gray-800 text-white",
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onCancel} />
      <div
        className={`relative z-10 w-full max-w-md p-6 rounded-lg shadow-xl border ${styles.bg} ${styles.border}`}
      >
        <h3 className={`text-lg font-semibold mb-2 ${styles.title}`}>
          {title}
        </h3>
        <p className={`mb-4 ${styles.message}`}>{message}</p>

        {children && children.length > 0 && (
          <div className="mb-4 max-h-40 overflow-y-auto border border-gray-200 rounded bg-white">
            <ul className="py-2 px-3">
              {children.map((child) => (
                <li key={child.id} className="text-sm text-gray-600 py-1">
                  <span className="font-medium">{child.name}</span>
                  <span className="text-gray-400 ml-2">({child.code})</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-md transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-md transition-colors ${styles.confirmBtn}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
