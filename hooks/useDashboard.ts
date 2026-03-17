"use client";

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { AnalyticsStats, ScrapeJob } from '@/types';

/**
 * Hook to fetch dashboard overview data.
 */
export function useDashboard() {
  const [stats, setStats] = useState<AnalyticsStats | null>(null);
  const [jobs, setJobs] = useState<ScrapeJob[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [statsResp, jobsResp] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/jobs?size=5')
      ]);
      setStats(statsResp.data);
      setJobs(jobsResp.data.jobs);
    } catch (error) {
      console.error('Dashboard Data Error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  return { stats, jobs, loading, refresh: fetchData };
}
