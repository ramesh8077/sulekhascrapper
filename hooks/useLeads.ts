"use client";

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { SulekhaLead } from '@/types';

/**
 * Hook to manage leads search and pagination.
 */
export function useLeads() {
  const [leads, setLeads] = useState<SulekhaLead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, size: 20 };
      if (query?.trim()) params.q = query.trim();
      if (category?.trim()) params.category = category.trim();
      if (city?.trim()) params.city = city.trim();
      const resp = await api.get('/leads/search', { params });
      setLeads(resp.data.results ?? []);
      setTotal(resp.data.total ?? 0);
    } catch (error) {
      console.error('Leads Fetch Error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [page, category, city]);

  useEffect(() => {
    // If search text is cleared, auto-load full results again.
    if (query.trim() !== '') return;
    if (page !== 1) {
      setPage(1);
      return;
    }
    fetchLeads();
  }, [query]);

  const search = () => {
    setPage(1);
    fetchLeads();
  };

  const applyFilters = (cat: string, c: string) => {
    setCategory(cat);
    setCity(c);
    setPage(1);
  };

  return {
    leads,
    total,
    loading,
    page,
    setPage,
    query,
    setQuery,
    category,
    setCategory,
    city,
    setCity,
    search,
    applyFilters,
  };
}
