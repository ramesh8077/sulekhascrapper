import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type AssistantIntent =
  | "greeting"
  | "thanks"
  | "intro"
  | "capabilities"
  | "total_leads"
  | "top_categories"
  | "top_cities"
  | "city_leads"
  | "category_leads"
  | "with_phone_city"
  | "without_phone"
  | "latest_by_category"
  | "jobs_total"
  | "jobs_status"
  | "jobs_recent"
  | "jobs_top_keywords"
  | "jobs_avg_leads"
  | "recent_leads"
  | "phone_coverage"
  | "help";

function detectIntent(message: string): AssistantIntent {
  const text = message.toLowerCase();

  if (!text.trim()) return "help";
  if (text === "hi" || text === "hello" || text === "hey" || text.includes("good morning") || text.includes("good evening")) {
    return "greeting";
  }
  if (text.includes("thank") || text === "thanks") return "thanks";
  if (text.includes("who are you") || text.includes("about you")) return "intro";
  if (text.includes("what can you do") || text.includes("help me") || text.includes("capabilities")) {
    return "capabilities";
  }
  if ((text.includes("with phone") || text.includes("with number")) && extractRequestedCity(message)) {
    return "with_phone_city";
  }
  if (text.includes("without phone") || text.includes("no phone") || text.includes("without number")) {
    return "without_phone";
  }
  if ((text.includes("total") || text.includes("count") || text.includes("how many")) && text.includes("job")) {
    return "jobs_total";
  }
  if ((text.includes("status") || text.includes("running") || text.includes("completed") || text.includes("failed")) && text.includes("job")) {
    return "jobs_status";
  }
  if ((text.includes("recent") || text.includes("latest")) && text.includes("job")) {
    return "jobs_recent";
  }
  if ((text.includes("top") || text.includes("best")) && (text.includes("keyword") || text.includes("campaign")) && text.includes("job")) {
    return "jobs_top_keywords";
  }
  if ((text.includes("average") || text.includes("avg")) && text.includes("lead") && text.includes("job")) {
    return "jobs_avg_leads";
  }
  if ((text.includes("latest") || text.includes("recent")) && extractCategoryFromMessage(message)) {
    return "latest_by_category";
  }
  if (extractCategoryFromMessage(message) && (text.includes("category") || text.includes("for") || text.includes("of"))) {
    return "category_leads";
  }
  if (text.includes("mobile") || text.includes("phone") || text.includes("number")) return "phone_coverage";
  if (extractRequestedCity(message)) return "city_leads";
  if (text.includes("total") || text.includes("count") || text.includes("how many")) return "total_leads";
  if (text.includes("categor")) return "top_categories";
  if (text.includes("cit") || text.includes("location") || text.includes("address")) return "top_cities";
  if (text.includes("recent") || text.includes("latest") || text.includes("new")) return "recent_leads";

  return "help";
}

function extractRequestedCity(message: string) {
  const normalized = message
    .replace(/[?.,!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return null;

  const fromOrInMatch = normalized.match(/\b(?:from|in)\s+([a-zA-Z ]{2,40})$/i);
  if (fromOrInMatch?.[1]) {
    return fromOrInMatch[1].trim();
  }

  return null;
}

function extractCategoryFromMessage(message: string) {
  const normalized = message
    .replace(/[?.,!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return null;

  const inCategory = normalized.match(/\b(?:in|from)\s+category\s+([a-zA-Z ]{2,50})$/i);
  if (inCategory?.[1]) return inCategory[1].trim();

  const categoryWord = normalized.match(/\bcategory\s+([a-zA-Z ]{2,50})$/i);
  if (categoryWord?.[1]) return categoryWord[1].trim();

  const leadsFor = normalized.match(/\bleads?\s+(?:for|of)\s+([a-zA-Z ]{2,50})$/i);
  if (leadsFor?.[1]) return leadsFor[1].trim();

  return null;
}

function extractCity(address?: string | null) {
  if (!address) return null;
  const chunks = address
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (chunks.length === 0) return null;
  return chunks[chunks.length - 1] || null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = String(body?.message ?? "");
    const intent = detectIntent(message);

    const suggestions = [
      "Hi",
      "What can you do?",
      "Show total leads",
      "Top categories",
      "Top cities",
      "Recent leads",
      "Phone coverage",
      "Any lead from Lucknow",
      "Leads in category Interior",
      "Leads with phone from Delhi",
      "Leads without phone",
      "Total jobs",
      "Jobs status summary",
      "Recent jobs",
      "Top job keywords",
      "Average leads per job",
    ];

    if (intent === "greeting") {
      return NextResponse.json({
        answer: "Hi! I am your AI assistant for leads and jobs insights. Select any query and I will fetch the answer from your tables.",
        suggestions,
      });
    }

    if (intent === "thanks") {
      return NextResponse.json({
        answer: "You are welcome. I am here whenever you need lead or job insights.",
        suggestions,
      });
    }

    if (intent === "intro") {
      return NextResponse.json({
        answer: "I am your table-aware AI assistant. I answer questions using your leads and scraping jobs data.",
        suggestions,
      });
    }

    if (intent === "capabilities") {
      return NextResponse.json({
        answer:
          "I can help with lead and job insights: total leads, top categories/cities, leads by city/category, phone coverage, recent leads, total jobs, job status summary, recent jobs, top job keywords, and average leads per job.",
        suggestions,
      });
    }

    if (intent === "total_leads") {
      const total = await prisma.sulekhaLead.count();
      return NextResponse.json({
        answer: `You currently have ${total.toLocaleString()} leads in your table.`,
        suggestions,
      });
    }

    if (intent === "top_categories") {
      const grouped = await prisma.sulekhaLead.groupBy({
        by: ["category"],
        _count: { category: true },
        where: { category: { not: null } },
        orderBy: { _count: { category: "desc" } },
        take: 5,
      });

      const readable = grouped
        .filter((row) => row.category)
        .map((row, idx) => `${idx + 1}. ${row.category} (${row._count.category})`);

      return NextResponse.json({
        answer: readable.length
          ? `Top categories from your leads table:\n${readable.join("\n")}`
          : "I could not find category data in your leads table yet.",
        suggestions,
      });
    }

    if (intent === "top_cities") {
      const rows = await prisma.sulekhaLead.findMany({
        select: { address: true },
        take: 500,
        orderBy: { scraped_at: "desc" },
      });

      const cityCount = new Map<string, number>();
      rows.forEach((row) => {
        const city = extractCity(row.address);
        if (!city) return;
        cityCount.set(city, (cityCount.get(city) ?? 0) + 1);
      });

      const topCities = [...cityCount.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([city, count], idx) => `${idx + 1}. ${city} (${count})`);

      return NextResponse.json({
        answer: topCities.length
          ? `Top cities (based on recent lead addresses):\n${topCities.join("\n")}`
          : "I could not identify city information from lead addresses yet.",
        suggestions,
      });
    }

    if (intent === "city_leads") {
      const requestedCity = extractRequestedCity(message);
      if (!requestedCity) {
        return NextResponse.json({
          answer: "Please tell me the city name, for example: leads from Lucknow.",
          suggestions,
        });
      }

      const results = await prisma.sulekhaLead.findMany({
        where: { address: { contains: requestedCity } },
        select: { business: true, category: true, mobile: true, address: true },
        take: 5,
        orderBy: { scraped_at: "desc" },
      });

      const totalMatches = await prisma.sulekhaLead.count({
        where: { address: { contains: requestedCity } },
      });

      if (totalMatches === 0) {
        return NextResponse.json({
          answer: `I could not find any leads from ${requestedCity}.`,
          suggestions,
        });
      }

      const lines = results.map((lead, idx) => {
        const business = lead.business || "Unknown business";
        const category = lead.category || "No category";
        const phone = lead.mobile || "No phone";
        return `${idx + 1}. ${business} - ${category} - ${phone}`;
      });

      return NextResponse.json({
        answer: `I found ${totalMatches.toLocaleString()} leads from ${requestedCity}.\n${lines.length ? `Examples:\n${lines.join("\n")}` : ""}`.trim(),
        suggestions,
      });
    }

    if (intent === "category_leads") {
      const requestedCategory = extractCategoryFromMessage(message);
      if (!requestedCategory) {
        return NextResponse.json({
          answer: "Please mention category name, for example: leads in category Interior.",
          suggestions,
        });
      }

      const [totalMatches, results] = await Promise.all([
        prisma.sulekhaLead.count({ where: { category: { contains: requestedCategory } } }),
        prisma.sulekhaLead.findMany({
          where: { category: { contains: requestedCategory } },
          select: { business: true, category: true, mobile: true },
          take: 5,
          orderBy: { scraped_at: "desc" },
        }),
      ]);

      if (totalMatches === 0) {
        return NextResponse.json({
          answer: `I could not find leads in category "${requestedCategory}".`,
          suggestions,
        });
      }

      const lines = results.map((lead, idx) => {
        const business = lead.business || "Unknown business";
        const category = lead.category || "No category";
        const phone = lead.mobile || "No phone";
        return `${idx + 1}. ${business} - ${category} - ${phone}`;
      });

      return NextResponse.json({
        answer: `I found ${totalMatches.toLocaleString()} leads in category "${requestedCategory}".\nExamples:\n${lines.join("\n")}`,
        suggestions,
      });
    }

    if (intent === "with_phone_city") {
      const requestedCity = extractRequestedCity(message);
      if (!requestedCity) {
        return NextResponse.json({
          answer: "Please mention city, for example: leads with phone from Lucknow.",
          suggestions,
        });
      }

      const whereClause = {
        address: { contains: requestedCity },
        mobile: { not: null as null | string },
      };

      const [totalMatches, results] = await Promise.all([
        prisma.sulekhaLead.count({ where: whereClause }),
        prisma.sulekhaLead.findMany({
          where: whereClause,
          select: { business: true, category: true, mobile: true },
          take: 5,
          orderBy: { scraped_at: "desc" },
        }),
      ]);

      if (totalMatches === 0) {
        return NextResponse.json({
          answer: `No leads with phone found from ${requestedCity}.`,
          suggestions,
        });
      }

      const lines = results.map((lead, idx) => {
        const business = lead.business || "Unknown business";
        const category = lead.category || "No category";
        return `${idx + 1}. ${business} - ${category} - ${lead.mobile}`;
      });

      return NextResponse.json({
        answer: `I found ${totalMatches.toLocaleString()} leads with phone numbers from ${requestedCity}.\nExamples:\n${lines.join("\n")}`,
        suggestions,
      });
    }

    if (intent === "without_phone") {
      const [totalWithoutPhone, examples] = await Promise.all([
        prisma.sulekhaLead.count({ where: { mobile: null } }),
        prisma.sulekhaLead.findMany({
          where: { mobile: null },
          select: { business: true, category: true, address: true },
          take: 5,
          orderBy: { scraped_at: "desc" },
        }),
      ]);

      if (totalWithoutPhone === 0) {
        return NextResponse.json({
          answer: "Great news: all leads currently have phone numbers.",
          suggestions,
        });
      }

      const lines = examples.map((lead, idx) => {
        const business = lead.business || "Unknown business";
        const category = lead.category || "No category";
        const city = extractCity(lead.address) || "Unknown city";
        return `${idx + 1}. ${business} - ${category} - ${city}`;
      });

      return NextResponse.json({
        answer: `${totalWithoutPhone.toLocaleString()} leads are missing phone numbers.\nExamples:\n${lines.join("\n")}`,
        suggestions,
      });
    }

    if (intent === "latest_by_category") {
      const requestedCategory = extractCategoryFromMessage(message);
      if (!requestedCategory) {
        return NextResponse.json({
          answer: "Please mention category, for example: latest leads for Interior.",
          suggestions,
        });
      }

      const latest = await prisma.sulekhaLead.findMany({
        where: { category: { contains: requestedCategory } },
        select: { business: true, category: true, mobile: true },
        take: 5,
        orderBy: { scraped_at: "desc" },
      });

      if (latest.length === 0) {
        return NextResponse.json({
          answer: `No recent leads found for category "${requestedCategory}".`,
          suggestions,
        });
      }

      const lines = latest.map((lead, idx) => {
        const business = lead.business || "Unknown business";
        const category = lead.category || "No category";
        const phone = lead.mobile || "No phone";
        return `${idx + 1}. ${business} - ${category} - ${phone}`;
      });

      return NextResponse.json({
        answer: `Latest leads for category "${requestedCategory}":\n${lines.join("\n")}`,
        suggestions,
      });
    }

    if (intent === "jobs_total") {
      const totalJobs = await prisma.scrapingJob.count();
      return NextResponse.json({
        answer: `You currently have ${totalJobs.toLocaleString()} jobs in the jobs table.`,
        suggestions,
      });
    }

    if (intent === "jobs_status") {
      const grouped = await prisma.scrapingJob.groupBy({
        by: ["status"],
        _count: { status: true },
      });

      if (grouped.length === 0) {
        return NextResponse.json({
          answer: "No jobs found in the jobs table yet.",
          suggestions,
        });
      }

      const lines = grouped
        .sort((a, b) => b._count.status - a._count.status)
        .map((row) => `${row.status}: ${row._count.status.toLocaleString()}`);

      return NextResponse.json({
        answer: `Jobs status summary:\n${lines.join("\n")}`,
        suggestions,
      });
    }

    if (intent === "jobs_recent") {
      const recentJobs = await prisma.scrapingJob.findMany({
        select: {
          id: true,
          keyword: true,
          location_filter: true,
          status: true,
          leads_collected: true,
          created_at: true,
        },
        take: 5,
        orderBy: { created_at: "desc" },
      });

      if (recentJobs.length === 0) {
        return NextResponse.json({
          answer: "No recent jobs found.",
          suggestions,
        });
      }

      const lines = recentJobs.map((job, idx) => {
        const keyword = job.keyword || "N/A";
        const city = job.location_filter || "N/A";
        return `${idx + 1}. #${job.id.toString()} - ${keyword} (${city}) - ${job.status} - ${job.leads_collected} leads`;
      });

      return NextResponse.json({
        answer: `Here are your latest jobs:\n${lines.join("\n")}`,
        suggestions,
      });
    }

    if (intent === "jobs_top_keywords") {
      const grouped = await prisma.scrapingJob.groupBy({
        by: ["keyword"],
        _count: { keyword: true },
        where: { keyword: { not: null } },
        orderBy: { _count: { keyword: "desc" } },
        take: 5,
      });

      if (grouped.length === 0) {
        return NextResponse.json({
          answer: "I could not find keyword data in jobs yet.",
          suggestions,
        });
      }

      const lines = grouped
        .filter((row) => row.keyword)
        .map((row, idx) => `${idx + 1}. ${row.keyword} (${row._count.keyword} jobs)`);

      return NextResponse.json({
        answer: `Top job keywords:\n${lines.join("\n")}`,
        suggestions,
      });
    }

    if (intent === "jobs_avg_leads") {
      const aggregate = await prisma.scrapingJob.aggregate({
        _avg: { leads_collected: true },
        _count: { id: true },
      });

      const totalJobs = aggregate._count.id || 0;
      const avg = aggregate._avg.leads_collected || 0;

      if (totalJobs === 0) {
        return NextResponse.json({
          answer: "No jobs available to calculate average leads per job.",
          suggestions,
        });
      }

      return NextResponse.json({
        answer: `Average leads collected per job: ${avg.toFixed(1)} (across ${totalJobs.toLocaleString()} jobs).`,
        suggestions,
      });
    }

    if (intent === "recent_leads") {
      const recent = await prisma.sulekhaLead.findMany({
        select: { business: true, category: true, mobile: true, scraped_at: true },
        take: 5,
        orderBy: { scraped_at: "desc" },
      });

      const lines = recent.map((lead, idx) => {
        const business = lead.business || "Unknown business";
        const category = lead.category || "No category";
        const phone = lead.mobile ? "Phone available" : "No phone";
        return `${idx + 1}. ${business} - ${category} (${phone})`;
      });

      return NextResponse.json({
        answer: lines.length
          ? `Here are your latest leads:\n${lines.join("\n")}`
          : "No recent leads were found.",
        suggestions,
      });
    }

    if (intent === "phone_coverage") {
      const [total, withPhone] = await Promise.all([
        prisma.sulekhaLead.count(),
        prisma.sulekhaLead.count({ where: { mobile: { not: null } } }),
      ]);

      const percent = total > 0 ? ((withPhone / total) * 100).toFixed(1) : "0.0";
      return NextResponse.json({
        answer: `${withPhone.toLocaleString()} out of ${total.toLocaleString()} leads have phone numbers (${percent}%).`,
        suggestions,
      });
    }

    return NextResponse.json({
      answer:
        "How may I help you? I can answer lead and job insights: total leads, top categories/cities, city/category lead filters, phone coverage, recent leads, total jobs, jobs status summary, recent jobs, top job keywords, and average leads per job.",
      suggestions,
    });
  } catch (error) {
    console.error("Assistant API Error:", error);
    return NextResponse.json(
      { error: "Assistant is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}
