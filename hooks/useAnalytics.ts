"use client";

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { ChartData } from '@/types';

/**
 * Hook to fetch analytics data for visualization.
 */
export function useAnalytics() {
  const [data, setData] = useState<ChartData | null>(null);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [chartsResp, summaryResp] = await Promise.all([
          api.get('/analytics/charts'),
          api.get('/analytics/summary')
        ]);
        setData(chartsResp.data);
        setSummary(summaryResp.data);
      } catch (error) {
        console.error('Analytics Fetch Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return { data, summary, loading };
}
