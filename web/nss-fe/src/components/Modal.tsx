import React from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-slide-up">
      <div className="relative w-full max-w-[90%] sm:max-w-md md:max-w-lg bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-gradient-to-r from-primary/5 to-primary/10 py-2 px-3 sm:px-4">
          <button
            onClick={onClose}
            className="absolute right-2 sm:right-3 top-2 p-1.5 sm:p-2 rounded-full text-gray-500 hover:text-gray-700 hover:bg-white/80 transition-colors"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
