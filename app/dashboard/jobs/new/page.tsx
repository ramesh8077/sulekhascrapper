"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Zap, ArrowLeft, Info } from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";

export default function NewJobPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    keyword: "",
    location_filter: "",
    leads_limit: 100,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const resp = await api.post('/jobs/create', formData);
      router.push(`/dashboard/jobs/${resp.data.job_id}`);
    } catch (e) {
      console.error(e);
      alert('Failed to create job. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Link 
        href="/dashboard/jobs"
        className="text-slate-500 hover:text-indigo-600 flex items-center gap-1 mb-6 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to Jobs
      </Link>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Zap className="w-6 h-6 text-white fill-current" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Configure New Extraction</h1>
              <p className="text-sm text-slate-500 mt-0.5">Define your lead generation target</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 ml-1">Target Category</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Packers and Movers"
                  className="w-full px-4 py-3 bg-slate-50 border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 transition-all outline-none"
                  value={formData.keyword}
                  onChange={(e) => setFormData({...formData, keyword: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 ml-1">Target City</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Bangalore, Mumbai"
                  className="w-full px-4 py-3 bg-slate-50 border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 transition-all outline-none"
                  value={formData.location_filter}
                  onChange={(e) => setFormData({...formData, location_filter: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <label className="text-sm font-bold text-slate-700">Leads Limit (with phone number)</label>
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 italic">
                  {formData.leads_limit.toLocaleString()} leads
                </span>
              </div>
              <input 
                type="range"
                min="10"
                max="5000"
                step="10"
                className="w-full h-3 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600 hover:accent-indigo-500 transition-all"
                value={formData.leads_limit}
                onChange={(e) => setFormData({...formData, leads_limit: parseInt(e.target.value)})}
              />
              <div className="flex justify-between text-[10px] font-bold text-slate-400 px-1 uppercase tracking-wider">
                <span>Quick (10)</span>
                <span>Deep (5,000)</span>
              </div>
            </div>

            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex gap-3">
              <Info className="w-5 h-5 text-indigo-500 shrink-0" />
              <p className="text-xs text-indigo-700 leading-relaxed font-medium">
                Only businesses with a valid phone number will be saved as leads. 
                The system will keep searching until it finds the requested number of leads or runs out of listings.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-xl shadow-indigo-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Spinner className="w-5 h-5" /> : (
                <>
                  <Zap className="w-5 h-5 fill-white" />
                  Initiate Scraper
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}