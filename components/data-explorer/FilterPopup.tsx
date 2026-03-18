"use client";

import { useEffect, useRef, useState } from "react";
import { X, MapPin, Tag } from "lucide-react";

const QUICK_CATEGORIES = [
  "Packers and Movers",
  "Pest Control Services",
  "Home Cleaning Services",
  "AC Repair & Services",
  "Electricians",
  "Plumbers",
  "Painters",
  "Catering Services",
];

interface FilterPopupProps {
  open: boolean;
  onClose: () => void;
  category: string;
  city: string;
  onApply: (category: string, city: string) => void;
}

/**
 * Popup modal to filter leads by category and city.
 */
export function FilterPopup({ open, onClose, category, city, onApply }: FilterPopupProps) {
  const [localCategory, setLocalCategory] = useState(category);
  const [localCity, setLocalCity] = useState(city);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalCategory(category);
    setLocalCity(city);
  }, [category, city, open]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  if (!open) return null;

  const handleApply = () => {
    onApply(localCategory.trim(), localCity.trim());
    onClose();
  };

  const handleClear = () => {
    setLocalCategory("");
    setLocalCity("");
    onApply("", "");
    onClose();
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-title"
        className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md animate-in zoom-in-95 fade-in duration-200"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <h2 id="filter-title" className="text-lg font-semibold text-slate-900">
            Filter leads
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Category
            </label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={localCategory}
                onChange={(e) => setLocalCategory(e.target.value)}
                placeholder="e.g. Packers and Movers"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLocalCategory(localCategory === cat ? "" : cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                    localCategory === cat
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              City / Location
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={localCity}
                onChange={(e) => setLocalCity(e.target.value)}
                placeholder="e.g. Bangalore, Mumbai"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 p-4 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl">
          <button
            type="button"
            onClick={handleClear}
            className="flex-1 py-2.5 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
