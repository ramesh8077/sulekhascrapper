"use client";

import { useEffect, useRef, useState } from "react";
import { X, MapPin, Tag, Loader2 } from "lucide-react";
import { createPortal } from "react-dom";
import { api } from "@/lib/api";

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
  const [mounted, setMounted] = useState(false);
  const [catSuggestions, setCatSuggestions] = useState<string[]>([]);
  const [citySuggestions, setCitySuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState<"category" | "city" | null>(null);
  
  const overlayRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLDivElement>(null);
  const cityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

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

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCatSuggestions([]);
      }
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setCitySuggestions([]);
      }
    };
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  // Debounced fetch for suggestions
  useEffect(() => {
    const q = localCategory.trim();
    if (q.length < 2 || q === category) {
      setCatSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingSuggestions("category");
      try {
        const resp = await api.get("/leads/filter-suggest", { params: { type: "category", q } });
        setCatSuggestions(resp.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSuggestions(null);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [localCategory]);

  useEffect(() => {
    const q = localCity.trim();
    if (q.length < 2 || q === city) {
      setCitySuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingSuggestions("city");
      try {
        const resp = await api.get("/leads/filter-suggest", { params: { type: "city", q } });
        setCitySuggestions(resp.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSuggestions(null);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [localCity]);

  if (!open || !mounted) return null;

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

  return createPortal(
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-[2px] animate-in fade-in duration-200"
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
            <div className="relative" ref={catRef}>
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={localCategory}
                  onChange={(e) => setLocalCategory(e.target.value)}
                  placeholder="e.g. Packers and Movers"
                  className="w-full pl-9 pr-8 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                {loadingSuggestions === "category" && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
                )}

                {catSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-lg shadow-xl py-1 max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
                    {catSuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setLocalCategory(s);
                          setCatSuggestions([]);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                City / Location
              </label>
              <div className="relative" ref={cityRef}>
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={localCity}
                  onChange={(e) => setLocalCity(e.target.value)}
                  placeholder="e.g. Bangalore, Mumbai"
                  className="w-full pl-9 pr-8 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                {loadingSuggestions === "city" && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
                )}

                {citySuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-lg shadow-xl py-1 max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
                    {citySuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setLocalCity(s);
                          setCitySuggestions([]);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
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
    </div>,
    document.body
  );
}
