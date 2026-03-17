"use client";

import { useLeads } from "@/hooks/useLeads";
import { SearchBar } from "@/components/data-explorer/SearchBar";
import { FilterPanel } from "@/components/data-explorer/FilterPanel";
import { LeadsTable } from "@/components/data-explorer/LeadsTable";
import { ExportButton } from "@/components/data-explorer/ExportButton";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { Database, Filter } from "lucide-react";
import { useState } from "react";

/**
 * [UI-DATA-EXPLORER] Data Explorer page.
 * Real-time search and filter interface for extracted leads.
 */
export default function DataExplorerPage() {
  const { 
    leads, 
    total, 
    loading, 
    page, 
    setPage, 
    query, 
    setQuery, 
    category, 
    setCategory, 
    search 
  } = useLeads();
  
  const [showFilters, setShowFilters] = useState(false);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Database className="w-8 h-8 text-indigo-600" />
            Lead Explorer
          </h1>
          <p className="text-slate-500 mt-1">Search through {total.toLocaleString()} enterprise leads</p>
        </div>
        
        <div className="flex items-center gap-3">
          <ExportButton category={category} />
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <SearchBar value={query} onChange={setQuery} onSearch={search} />
        </div>
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 py-2 rounded-xl border flex items-center gap-2 transition-all ${
            showFilters || category 
              ? "bg-indigo-50 border-indigo-200 text-indigo-700" 
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Filter className="w-4 h-4" />
          Filters {category && <span className="w-2 h-2 rounded-full bg-indigo-500" />}
        </button>
      </div>

      {showFilters && (
        <div className="animate-in slide-in-from-top-2 duration-300">
          <FilterPanel 
            category={category} 
            setCategory={(val) => { setCategory(val); setPage(1); }} 
          />
        </div>
      )}

      {/* Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px] relative">
        {loading && (
          <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <Spinner className="w-10 h-10 text-indigo-600" />
          </div>
        )}
        
        <LeadsTable leads={leads} />
        
        {leads.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <Pagination 
              current={page} 
              total={Math.ceil(total / 20)} 
              onChange={setPage} 
            />
          </div>
        )}
      </div>
    </div>
  );
}
