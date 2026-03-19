import { pool, queryWithRetry } from '../lib/mysqlPool';

/**
 * Checks if a job is still active and should continue processing.
 * Returns false if the job was deleted, cancelled, or reached its limit.
 */
export async function isJobActive(jobId: number | string): Promise<boolean> {
  if (!jobId) return true; // Default to true if no jobId (one-off tasks)

  try {
    const [rows]: any = await queryWithRetry(
      'SELECT status, leads_collected, leads_limit FROM scraping_jobs WHERE id = ?',
      [jobId]
    );

    if (rows.length === 0) {
      console.log(`[Job ${jobId}] Job not found in database (likely deleted). Stopping.`);
      return false;
    }

    const { status, leads_collected, leads_limit } = rows[0];

    if (status === 'cancelled') {
      console.log(`[Job ${jobId}] Job status is CANCELLED. Stopping.`);
      return false;
    }

    if (status === 'completed' || status === 'failed') {
      console.log(`[Job ${jobId}] Job status is ${status}. Stopping.`);
      return false;
    }

    if (leads_limit > 0 && leads_collected >= leads_limit) {
      console.log(`[Job ${jobId}] Leads limit reached (${leads_collected}/${leads_limit}). Stopping.`);
      return false;
    }

    return true;
  } catch (error) {
    console.error(`[Job ${jobId}] Error checking job status:`, error);
    return true; // Assume active on error to avoid silent failures? Or return false to be safe?
  }
}
