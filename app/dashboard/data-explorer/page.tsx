"use client";

import { useLeads } from "@/hooks/useLeads";
import { SearchBar } from "@/components/data-explorer/SearchBar";
import { FilterPopup } from "@/components/data-explorer/FilterPopup";
import { LeadsTable } from "@/components/data-explorer/LeadsTable";
import { ExportButton } from "@/components/data-explorer/ExportButton";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { Database, Filter } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const PAGE_SIZE = 20;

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
    city,
    search,
    applyFilters,
  } = useLeads();

  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [selectedViaAll, setSelectedViaAll] = useState(false);
  const [excludedKeys, setExcludedKeys] = useState<string[]>([]);
  const hasActiveFilters = !!(category?.trim() || city?.trim());

  // When "All" is on and user moves to another page, auto-select all rows on that page
  useEffect(() => {
    if (!selectedViaAll || leads.length === 0) return;
    const pageKeys = leads.map((l) => l.unique_key);
    setSelectedKeys((prev) => [...new Set([...prev, ...pageKeys])]);
  }, [selectedViaAll, leads]);

  const toggleKey = useCallback((uniqueKey: string) => {
    if (selectedViaAll) {
      // In "all mode", single-row toggles are tracked as exclusions.
      setExcludedKeys((prev) =>
        prev.includes(uniqueKey)
          ? prev.filter((k) => k !== uniqueKey)
          : [...prev, uniqueKey]
      );
      return;
    }
    setSelectedKeys((prev) =>
      prev.includes(uniqueKey)
        ? prev.filter((k) => k !== uniqueKey)
        : [...prev, uniqueKey]
    );
  }, [selectedViaAll]);

  const toggleAllVisible = useCallback(() => {
    const allCurrentlySelected = selectedViaAll;
    if (allCurrentlySelected) {
      setSelectedViaAll(false);
      setSelectedKeys([]);
      setExcludedKeys([]);
      return;
    }
    const pageKeys = leads.map((l) => l.unique_key);
    if (pageKeys.length === 0) return;
    setSelectedViaAll(true);
    setExcludedKeys([]);
    setSelectedKeys((prev) => [...new Set([...prev, ...pageKeys])]);
  }, [leads, selectedViaAll]);

  const exportAllFromDb =
    selectedViaAll;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-indigo-100">
              <Database className="w-7 h-7 text-indigo-600" />
            </span>
            <span className="text-indigo-500">Lead Explorer</span> 
          </h1>
          <p className="text-slate-500 mt-2">
            Search through{" "}
            <span className="font-semibold text-slate-700">
              {total.toLocaleString()}
            </span>{" "}
            enterprise leads
          </p>
        </div>

        <div className="flex shrink-0 items-center justify-end sm:justify-end">
          <ExportButton
            selectedKeys={selectedKeys}
            exportAllFromDb={exportAllFromDb}
            excludedKeys={excludedKeys}
            category={category}
            city={city}
          />
        </div>
      </div>

      {/* SEARCH + FILTER */}
      <div className="bg-white/80 backdrop-blur-lg p-5 rounded-2xl border border-slate-200 shadow-md flex flex-col md:flex-row gap-4 transition-all hover:shadow-lg">

        {/* Search */}
        <div className="flex-1">
          <SearchBar value={query} onChange={setQuery} onSearch={search} />
        </div>

        {/* Filter Button */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className={`relative px-5 py-2.5 rounded-xl border flex items-center gap-2 font-medium transition-all duration-300 ${
            hasActiveFilters
              ? "bg-gradient-to-r from-indigo-50 to-indigo-100 border-indigo-200 text-indigo-700 shadow-sm"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:shadow-sm"
          }`}
        >
          <Filter className="w-4 h-4" />
          Filters

          {/* Active dot */}
          {hasActiveFilters && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* FILTER POPUP */}
      <FilterPopup
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        category={category}
        city={city}
        onApply={applyFilters}
      />

      {/* TABLE SECTION */}
      <div className="relative rounded-2xl border border-slate-200 bg-white/80 backdrop-blur-lg shadow-md overflow-hidden hover:shadow-lg transition-all">

        {/* top gradient bar */}
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-3">
            <Spinner className="w-10 h-10 text-indigo-600 animate-spin" />
            <p className="text-sm text-slate-500">Fetching leads...</p>
          </div>
        )}

        {/* Table */}
        <LeadsTable
          leads={leads}
          serialStart={(page - 1) * PAGE_SIZE}
          selectedKeys={selectedKeys}
          selectedViaAll={selectedViaAll}
          excludedKeys={excludedKeys}
          onToggleKey={toggleKey}
          onToggleAllVisible={toggleAllVisible}
        />

        {/* Empty state */}
        {!loading && leads.length === 0 && (
          <div className="py-20 text-center text-slate-500">
            <p className="text-lg font-medium">No leads found</p>
            <p className="text-sm mt-1">Try adjusting your filters or search</p>
          </div>
        )}

        {/* Pagination */}
        {leads.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50/60 backdrop-blur flex justify-end">
            <Pagination
              current={page}
              total={Math.ceil(total / PAGE_SIZE)}
              onChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );    
}