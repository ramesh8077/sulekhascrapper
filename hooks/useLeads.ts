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

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const resp = await api.get('/leads/search', {
        params: { q: query, category, page, size: 20 }
      });
      setLeads(resp.data.results);
      setTotal(resp.data.total);
    } catch (error) {
      console.error('Leads Fetch Error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [page, category]); // Fetch on page/category change

  const search = () => {
    setPage(1);
    fetchLeads();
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
    search
  };
}
