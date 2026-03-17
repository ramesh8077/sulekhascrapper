"use client";

import { SulekhaLead } from "@/types";
import { Copy, MapPin, Phone, Tag, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface LeadsTableProps {
  leads: SulekhaLead[];
}

/**
 * [UI] High-performance table for lead data.
 */
export function LeadsTable({ leads }: LeadsTableProps) {
  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
          <Tag className="w-8 h-8 opacity-20" />
        </div>
        <p className="font-medium">No leads found matching your criteria</p>
      </div>
    );
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // You could add a toast notification here
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead className="bg-slate-50/80 border-b border-slate-200 sticky top-0 z-20 backdrop-blur-md">
          <tr>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Business</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Contact Info</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Location</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Category</th>
            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Source</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {leads.map((lead) => (
            <tr key={lead.unique_key} className="hover:bg-slate-50/50 transition-colors group">
              <td className="px-6 py-4 max-w-xs">
                <div className="flex flex-col">
                  <span className="font-bold text-slate-900 line-clamp-1">{lead.business}</span>
                  <span className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-tighter">ID: {lead.unique_key.slice(0, 8)}...</span>
                </div>
              </td>
              <td className="px-6 py-4">
                {lead.mobile ? (
                  <div className="flex items-center gap-2 group/contact">
                    <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                      {lead.mobile}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(lead.mobile!)}
                      className="p-1 hover:bg-slate-100 rounded text-slate-400 opacity-0 group-hover/contact:opacity-100 transition-all"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 italic">No mobile</span>
                )}
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2 max-w-xs overflow-hidden">
                  <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                  <span className="text-xs text-slate-600 line-clamp-1">{lead.address || 'N/A'}</span>
                  {lead.pin_code && (
                    <Badge variant="pending" className="bg-slate-100 border-none px-1.5 py-0">
                      {lead.pin_code}
                    </Badge>
                  )}
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                  <Tag className="w-3 h-3 text-indigo-400" />
                  <span className="text-xs font-medium text-slate-600">{lead.category?.split(',')[0]}</span>
                </div>
              </td>
              <td className="px-6 py-4 text-right">
                <a 
                  href={lead.source_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
