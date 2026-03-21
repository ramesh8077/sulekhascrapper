/**
 * Shared TypeScript types and interfaces for the Sulekha project.
 */

export interface SulekhaLead {
  id?: number;
  mobile: string | null;
  business: string;
  pin_code: string | null;
  address: string | null;
  category: string | null;
  rating?: string | null;
  reviews_count?: number | null;
  is_verified?: boolean;
  source_url: string;
  job_id: number;
  scraped_at?: Date | string;
  unique_key: string;
}

export interface ScrapeJob {
  id: number;
  campaign_name?: string;
  keyword?: string;
  location_filter?: string;
  total_urls_estimate: number;
  status: 'pending' | 'running' | 'completed' | 'cancelled' | 'failed';
  processed_urls: number;
  leads_collected: number;
  leads_limit: number;
  created_at: Date | string;
}

export interface JobProgress {
  job_id: number;
  status: string;
  processed_urls: number;
  total_urls: number;
  leads_collected: number;
  percent_complete: number;
  eta_minutes: number;
}

export interface AnalyticsStats {
  total_leads: number;
  jobs_today: number;
  success_rate: number;
  queue_size: number;
  leads_today: number;
  active_jobs: number;
  completed_jobs: number;
  failed_jobs: number;
}

export interface ChartData {
  by_category: { name: string; value: number }[];
  by_category_reviews: { name: string; value: number }[];
  by_pin_code: { name: string; value: number }[];
  by_city: { name: string; value: number }[];
  leads_over_time: { date: string; count: number }[];
  total_leads: number;
}
