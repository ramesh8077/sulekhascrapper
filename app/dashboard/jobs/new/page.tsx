"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Zap, ArrowLeft, MapPin, Loader2 } from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";

interface CitySuggestion {
  display_name: string;
  name: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
}

export default function NewJobPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    keyword: "",
    location_filter: "",
    leads_limit: 100,
  });

  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [fetchingSuggestions, setFetchingSuggestions] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      if (formData.location_filter.trim().length > 2 && showSuggestions) {
        setFetchingSuggestions(true);
        try {
          const query = encodeURIComponent(formData.location_filter);
          const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${query}&addressdetails=1&limit=5&featuretype=city&countrycodes=in`
          );
          const data = await response.json();
          setSuggestions(data);
        } catch (error) {
          console.error("Error fetching suggestions:", error);
        } finally {
          setFetchingSuggestions(false);
        }
      } else {
        setSuggestions([]);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.location_filter, showSuggestions]);

  const handleSuggestionClick = (suggestion: CitySuggestion) => {
    const cityName = suggestion.address.city || suggestion.address.town || suggestion.address.village || suggestion.name;
    setFormData({ ...formData, location_filter: cityName });
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const resp = await api.post("/jobs/create", formData);
      router.push(`/dashboard/jobs/${resp.data.job_id}`);
    } catch (e) {
      console.error(e);
      alert("Failed to create job. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto animate-in fade-in duration-400">
      <Link
        href="/dashboard/jobs"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Jobs
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                New extraction
              </h1>
              <p className="text-sm text-slate-500">Set category, city and leads limit.</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <input
                type="text"
                required
                placeholder="Enter Category"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                value={formData.keyword}
                onChange={(e) =>
                  setFormData({ ...formData, keyword: e.target.value })
                }
              />
            </div>
            <div className="relative" ref={suggestionRef}>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                City
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Enter City"
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors pr-10"
                  value={formData.location_filter}
                  onChange={(e) => {
                    setFormData({ ...formData, location_filter: e.target.value });
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                />
                {fetchingSuggestions && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                  </div>
                )}
              </div>

              {showSuggestions && (suggestions.length > 0 || fetchingSuggestions) && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden max-h-60 overflow-y-auto">
                  {fetchingSuggestions && suggestions.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
                       <Loader2 className="w-3 h-3 animate-spin" /> Fetching suggestions...
                    </div>
                  ) : (
                    suggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        type="button"
                        className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 transition-colors flex items-start gap-3 border-b border-slate-50 last:border-0"
                        onClick={() => handleSuggestionClick(suggestion)}
                      >
                        <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="font-medium text-slate-900">
                            {suggestion.address.city || suggestion.address.town || suggestion.address.village || suggestion.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[200px]">
                            {suggestion.address.state ? `${suggestion.address.state}, ` : ""}{suggestion.address.country}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-slate-700">
                Leads Limit (with phone number)
              </label>
              <span className="text-sm font-semibold text-emerald-600 tabular-nums bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-100">
                {formData.leads_limit.toLocaleString()} leads
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="5000"
              step="10"
              className="w-full h-2.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-emerald-500 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-emerald-500 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white"
              value={formData.leads_limit}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  leads_limit: parseInt(e.target.value, 10),
                })
              }
            />
            <div className="flex justify-between mt-1 text-xs text-slate-400">
              <span>Quick (10)</span>
              <span>Deep (5,000)</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <Spinner className="w-4 h-4" />
            ) : (
              <>
                <Zap className="w-4 h-4" />
                Start Campaign
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}