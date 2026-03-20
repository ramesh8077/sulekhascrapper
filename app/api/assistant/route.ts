import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { CONFIG } from "@/config";
import IORedis from "ioredis";

type AssistantIntent =
  | "greeting" | "thanks" | "intro" | "capabilities" | "project_info" | "tech_stack"
  | "how_it_works" | "scraping_process" | "data_storage" | "architecture" | "about_sulekha"
  | "total_leads" | "top_categories" | "top_cities" | "city_leads" | "category_leads"
  | "with_phone_city" | "without_phone" | "latest_by_category" | "jobs_total" | "jobs_status"
  | "jobs_recent" | "jobs_top_keywords" | "jobs_avg_leads" | "recent_leads" | "phone_coverage"
  | "verified_leads" | "high_rated" | "most_reviewed" | "job_yield" | "job_fail_diagnosis"
  | "business_search" | "feature_help" | "system_health" | "trend_analysis" | "competitive_metrics"
  | "help" | "off_topic";

interface AssistantContext {
  lastCity?: string;
  lastCategory?: string;
  lastJobId?: string;
}

const CATEGORY_KEYWORDS = ["packers", "movers", "interior", "designer", "designers", "cleaning", "catering", "service", "professionals", "pest control", "yoga", "web", "app", "marketing"];
const CITY_KEYWORDS = ["mumbai", "delhi", "bangalore", "lucknow", "chennai", "kolkata", "pune", "hyderabad", "noida", "gurgaon", "ahmedabad", "patna", "jaipur", "surat"];

const INTENT_RULES: { intent: AssistantIntent; keywords: string[]; wholeWord?: boolean; weight?: number }[] = [
  { intent: "total_leads", keywords: ["total leads", "how many leads", "lead count", "database size", "all leads", "leads total"] },
  { intent: "system_health", keywords: ["health", "status", "stable", "running", "working", "okay"] },
  { intent: "trend_analysis", keywords: ["today", "yesterday", "week", "growth", "trend", "daily", "compare"] },
  { intent: "competitive_metrics", keywords: ["tough", "competitive", "market", "density", "saturated"] },
  { intent: "greeting", keywords: ["hi", "hello", "hey", "hola", "namaste"], wholeWord: true },
  { intent: "thanks", keywords: ["thank", "thanks", "ty"], wholeWord: true },
  { intent: "intro", keywords: ["who are you", "your name", "about you", "your identity"] },
  { intent: "tech_stack", keywords: ["tech stack", "technology", "technoloy", "built with", "language", "framework", "nextjs", "next.js", "prisma", "mysql"] },
  { intent: "architecture", keywords: ["architecture", "structure", "design", "component", "backend", "frontend"] },
  { intent: "how_it_works", keywords: ["how does it work", "workflow", "process", "pipeline"] },
  { intent: "scraping_process", keywords: ["scraper", "scraping", "crawler", "crawler bot", "playwright", "puppeteer", "headless"] },
  { intent: "data_storage", keywords: ["storage", "database", "mysql", "elasticsearch", "redis", "persist"] },
  { intent: "verified_leads", keywords: ["verified", "authentic", "trust", "genuine"] },
  { intent: "high_rated", keywords: ["rating", "best rated", "top rated", "stars", "highest rated"] },
  { intent: "most_reviewed", keywords: ["review", "most reviewed", "popular", "reputation"] },
  { intent: "job_yield", keywords: ["yield", "efficiency", "success rate", "leads per", "best job", "effective job"] },
  { intent: "job_fail_diagnosis", keywords: ["fail", "error", "stuck", "problem", "crash", "stopped"] },
  { intent: "business_search", keywords: ["search for", "find details", "tell me about business", "search company", "lookup"] },
  { intent: "feature_help", keywords: ["how do i", "how to", "guide", "manual", "tutorial", "instructions", "export", "csv", "excel"] },
  { intent: "capabilities", keywords: ["what can you do", "capability", "features", "help me"] },
];

function detectIntent(message: string, context: AssistantContext): AssistantIntent {
  const text = message.toLowerCase().trim();
  if (!text) return "help";

  const words = text.split(/\s+/);

  // 1. Scoring Logic
  let bestIntent: AssistantIntent | null = null;
  let maxScore = 0;

  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (rule.wholeWord) {
        if (words.includes(kw)) score += 15;
      } else {
        if (text.includes(kw)) score += kw.length;
      }
    }
    if (score > maxScore) {
      maxScore = score;
      bestIntent = rule.intent;
    }
  }

  // 2. High-Priority Phrasal Overrides
  if (text === "total leads" || text === "how many leads" || text === "all leads") return "total_leads";

  if (text.includes("with phone") || text.includes("number") || text.includes("mobile")) {
    const city = extractRequestedCity(message) || context.lastCity;
    if (city) return "with_phone_city";
    return "phone_coverage";
  }

  if (text.includes("job") || text.includes("task")) {
    if (text.includes("total") || text.includes("how many")) return "jobs_total";
    if (text.includes("status") || text.includes("running")) return "jobs_status";
    if (text.includes("recent") || text.includes("latest")) return "jobs_recent";
    if (text.includes("top") || text.includes("keyword")) return "jobs_top_keywords";
    if (text.includes("average") || text.includes("avg")) return "jobs_avg_leads";
    if (text.includes("yield") || text.includes("success") || text.includes("successful")) return "job_yield";
  }

  // 3. Extraction-Based Refinement
  const detectedCity = extractRequestedCity(message);
  const detectedCat = extractCategoryFromMessage(message);

  // If a specific filter is detected, it should usually override a generic intent like 'total_leads'
  if (detectedCity && (bestIntent === null || bestIntent === "total_leads" || maxScore < 5)) return "city_leads";
  if (detectedCat && (bestIntent === null || bestIntent === "total_leads" || maxScore < 5)) return "category_leads";

  // Re-evaluation for misleading keywords (e.g., "designers" matching "architecture")
  if (bestIntent === "architecture" && detectedCat) return "category_leads";

  if (bestIntent) return bestIntent;

  // 4. Generic Fallbacks
  if (text.includes("total") || text.includes("count") || text.includes("how many")) return "total_leads";
  if (text.includes("categor")) return "top_categories";
  if (text.includes("cit") || text.includes("location")) return "top_cities";
  if (text.includes("latest") || text.includes("recent") || text.includes("newest")) return "recent_leads";

  // 5. Context-based sub-intents
  if (context.lastCity || context.lastCategory) {
    if (text.includes("verified")) return "verified_leads";
    if (text.includes("rating")) return "high_rated";
  }

  const projectKeywords = ["lead", "job", "scrape", "scraping", "sulekha", "data", "city", "category", "phone", "mobile", "tech", "stack", "architecture", "rating", "review", "verified", "yield", "health", "trend", "growth", "database", "crawler", "bot", "error", "fail", "search"];
  if (!projectKeywords.some(kw => text.includes(kw)) && text.length > 5) return "off_topic";

  return "help";
}

function extractRequestedCity(message: string) {
  const normalized = message.toLowerCase().replace(/[?.,!]/g, " ").replace(/\s+/g, " ").trim();
  for (const city of CITY_KEYWORDS) {
    if (normalized.includes(city)) return city.charAt(0).toUpperCase() + city.slice(1);
  }
  const match = normalized.match(/\b(?:from|in|at|near|of|for)\s+([a-zA-Z ]{2,40})/i);
  let raw = match?.[1]?.trim() || null;
  if (raw && CATEGORY_KEYWORDS.some(kw => raw?.toLowerCase() === kw)) return null;
  return raw;
}

function extractCategoryFromMessage(message: string) {
  const normalized = message.toLowerCase().replace(/[?.,!]/g, " ").replace(/\s+/g, " ").trim();
  for (const cat of CATEGORY_KEYWORDS) {
    if (normalized.includes(cat)) return cat.charAt(0).toUpperCase() + cat.slice(1);
  }
  const match = normalized.match(/\b(?:in|from|category|for|of)\s+([a-zA-Z ]{2,50})/i);
  let raw = match?.[1]?.trim() || null;
  if (raw?.toLowerCase() === "leads" || raw?.toLowerCase() === "lead") return null;
  return raw;
}

function extractCity(address?: string | null) {
  if (!address) return null;
  const chunks = address.split(",").map(p => p.trim()).filter(Boolean);
  return chunks[chunks.length - 1] || null;
}

function extractBusinessName(message: string) {
  const match = message.match(/(?:search for|details for|find|about|who is|lookup)\s+["']?([a-zA-Z0-9 ]{3,60})["']?/i);
  return match?.[1]?.trim() || null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = String(body?.message ?? "");
    const context: AssistantContext = body?.context ?? {};
    const intent = detectIntent(message, context);

    // Update context
    const currentCity = extractRequestedCity(message);
    if (currentCity) context.lastCity = currentCity;
    const currentCategory = extractCategoryFromMessage(message);
    if (currentCategory) context.lastCategory = currentCategory;

    const suggestions = ["Is my system healthy?", "How many leads today?", "Which is the most competitive category?", "Show verified leads count", "Top rated businesses"];

    const responses: Record<AssistantIntent, any> = {
      greeting: { answer: "Hi! I am your Super Advanced AI Assistant. I can track lead volumes, evaluate market competition, and monitor system health. How can I assist you?", suggestions },
      thanks: { answer: "You're very welcome! Let me know if you need more insights.", suggestions },
      intro: { answer: "I'm a project-aware AI chatbot specializing in Sulekha Scrapper metrics, architectural insights, and troubleshooting support.", suggestions },
      capabilities: { answer: "I can help with:\n1. **Data Analytics**: Count, cities, categories, verification status, ratings.\n2. **System Health**: Database, Redis, and job success monitoring.\n3. **Trend Analysis**: Daily/weekly lead growth tracking.\n4. **Failure Diagnosis**: Identifying technical issues in scraping jobs.\n5. **Context Memory**: Remembering recent filters for follow-up questions.", suggestions },
      system_health: {
        answer: (async () => {
          let dbStatus = "Checking...";
          try { await prisma.$queryRaw`SELECT 1`; dbStatus = "Healthy ✅"; } catch (_) { dbStatus = "Unreachable ❌"; }
          let redisStatus = "Checking...";
          try { const r = new IORedis(CONFIG.REDIS); await r.ping(); r.disconnect(); redisStatus = "Connected ✅"; } catch (_) { redisStatus = "Disconnected ❌"; }
          const recentJobs = await prisma.scrapingJob.findMany({ take: 10, orderBy: { created_at: "desc" } });
          const successCount = recentJobs.filter(j => j.status === "completed").length;
          const failCount = recentJobs.filter(j => j.status === "failed").length;
          return `**System Health Diagnostic:**\n- **Database (MySQL)**: ${dbStatus}\n- **Redis/Queue**: ${redisStatus}\n- **Recent Jobs Success**: ${successCount}/10\n\n${failCount > 2 ? "⚠️ **Warning**: Job failure rate is higher than normal. Check Tor connection." : "System is operational and ready for more tasks."}`;
        })(),
        suggestions: ["Why is my job failing?", "Show job status summary"]
      },
      trend_analysis: {
        answer: (async () => {
          const now = new Date();
          const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          const yesterdayStart = new Date(todayStart); yesterdayStart.setDate(yesterdayStart.getDate() - 1);
          const [todayLeads, yesterdayLeads] = await Promise.all([
            prisma.sulekhaLead.count({ where: { scraped_at: { gte: todayStart } } }),
            prisma.sulekhaLead.count({ where: { scraped_at: { gte: yesterdayStart, lt: todayStart } } })
          ]);
          const growth = yesterdayLeads > 0 ? (((todayLeads - yesterdayLeads) / yesterdayLeads) * 100).toFixed(1) : "N/A";
          return `**Trend Analysis:**\n- **Collected Today**: ${todayLeads.toLocaleString()}\n- **Collected Yesterday**: ${yesterdayLeads.toLocaleString()}\n- **Daily Growth**: **${growth}%**\n\n${todayLeads >= yesterdayLeads ? "📈 Collection is outpacing yesterday's volume." : "📉 Collection is slightly lower than yesterday."}`;
        })(),
        suggestions: ["Which category is growing fastest?", "Top cities summary"]
      },
      competitive_metrics: {
        answer: (async () => {
          const categories = await prisma.sulekhaLead.groupBy({
            by: ["category"],
            _avg: { reviews_count: true },
            where: { category: { not: null }, reviews_count: { gt: 0 } },
            orderBy: { _avg: { reviews_count: "desc" } },
            take: 3
          });
          return categories.length
            ? "**Market Competitiveness (by review density):**\n" + categories.map(c => `- **${c.category}**: Avg ${Math.round(c._avg.reviews_count || 0)} reviews/bis`).join("\n")
            : "No data available for competitiveness analysis.";
        })(),
        suggestions: ["Top categories list", "Show verified leads count"]
      },
      verified_leads: {
        answer: (async () => {
          const city = currentCity || context.lastCity;
          const where = city ? { is_verified: true, address: { contains: city } } : { is_verified: true };
          const count = await prisma.sulekhaLead.count({ where });
          return `Found **${count.toLocaleString()} verified leads**${city ? ` in ${city}` : ""}. These are trusted businesses.`;
        })(),
        suggestions: ["Show high rated ones", "Leads with phone numbers"]
      },
      high_rated: {
        answer: (async () => {
          const city = currentCity || context.lastCity;
          const where = city ? { rating: { gt: "4.5" }, address: { contains: city } } : { rating: { gt: "4.5" } };
          const results = await prisma.sulekhaLead.findMany({ where, take: 5, orderBy: { rating: "desc" }, select: { business: true, rating: true } });
          return results.length
            ? `**Top Rated Businesses${city ? ` in ${city}` : ""}:**\n` + results.map(l => `- ${l.business} (${l.rating} ⭐)`).join("\n")
            : `No >4.5 star businesses found${city ? ` in ${city}` : ""} yet.`;
        })(),
        suggestions: ["Most reviewed businesses", "Show verified leads count"]
      },
      most_reviewed: {
        answer: (async () => {
          const results = await prisma.sulekhaLead.findMany({ where: { reviews_count: { gt: 0 } }, take: 5, orderBy: { reviews_count: "desc" }, select: { business: true, reviews_count: true } });
          return results.length ? "**Most Reviewed Businesses:**\n" + results.map(l => `- ${l.business} (${l.reviews_count} reviews)`).join("\n") : "Review data not available.";
        })(),
        suggestions: ["Top rated businesses", "Category competitiveness"]
      },
      city_leads: {
        answer: (async () => {
          const city = currentCity || context.lastCity;
          if (!city) return "Which city? (e.g., 'leads in Lucknow').";
          const count = await prisma.sulekhaLead.count({ where: { address: { contains: city } } });
          return `**${city}**: **${count.toLocaleString()} leads**. Should I filter for verified ones?`;
        })(),
        suggestions: ["How many are verified?", "Show top rated here"]
      },
      category_leads: {
        answer: (async () => {
          const cat = currentCategory || context.lastCategory;
          if (!cat) return "Which category? (e.g., 'Packers leads').";
          const count = await prisma.sulekhaLead.count({ where: { category: { contains: cat } } });
          return `**${cat}**: **${count.toLocaleString()} leads** in the database. Want to see the latest ones?`;
        })(),
        suggestions: ["Show latest for this", "Top cities for this category"]
      },
      with_phone_city: {
        answer: (async () => {
          const city = currentCity || context.lastCity;
          const where = city ? { address: { contains: city }, mobile: { not: null } } : { mobile: { not: null } };
          const count = await prisma.sulekhaLead.count({ where });
          return `Found **${count.toLocaleString()} leads with phone numbers**${city ? ` in ${city}` : ""}. These are direct contacts.`;
        })(),
        suggestions: ["Recent leads summary", "Average leads per job"]
      },
      without_phone: {
        answer: (async () => {
          const count = await prisma.sulekhaLead.count({ where: { mobile: null } });
          return `**${count.toLocaleString()} leads** are missing phone numbers. Consider re-scraping them.`;
        })(),
        suggestions: ["Show recent leads", "Jobs status summary"]
      },
      latest_by_category: {
        answer: (async () => {
          const cat = currentCategory || context.lastCategory;
          if (!cat) return "Which category's latest leads?";
          const res = await prisma.sulekhaLead.findMany({ where: { category: { contains: cat } }, take: 3, orderBy: { scraped_at: "desc" }, select: { business: true } });
          return res.length ? `**Latest in ${cat}:**\n` + res.map(l => `- ${l.business}`).join("\n") : `No recent activity in ${cat}.`;
        })(),
        suggestions: ["Total for this category", "Show verified ones"]
      },
      business_search: {
        answer: (async () => {
          const name = extractBusinessName(message);
          if (!name) return "Provide business name (e.g. 'Details for ABC Movers').";
          const l = await prisma.sulekhaLead.findFirst({ where: { business: { contains: name } } });
          if (!l) return `**${name}** not found. Check the spelling.`;
          return `**Result for ${l.business}:**\n- **Category**: ${l.category}\n- **Rating**: ${l.rating} ⭐\n- **Phone**: ${l.mobile || "N/A"}`;
        })(),
        suggestions
      },
      job_fail_diagnosis: {
        answer: (async () => {
          const f = await prisma.scrapingJob.findFirst({ where: { status: "failed" }, orderBy: { created_at: "desc" } });
          if (!f) return "No recent failures detected.";
          return `**Job Failure Diagnosis for Job #${f.id}:**\nThe job '${f.keyword}' may have failed due to:\n1. **IP Detection**: Sulekha blocked the current Tor exit node.\n2. **UI Update**: Page structure may have changed.\n3. **Timeout**: Scraper wait time was insufficient.`;
        })(),
        suggestions: ["System health", "How it works?"]
      },
      job_yield: {
        answer: (async () => {
          const res = await prisma.scrapingJob.findMany({ where: { status: "completed", processed_urls: { gt: 0 } }, take: 5, orderBy: { leads_collected: "desc" } });
          if (!res.length) return "Insufficient data.";
          const yld = res.map(j => ({ ...j, y: j.leads_collected / j.processed_urls })).sort((a,b) => b.y-a.y).slice(0,3);
          return "**Top Job Yields (efficiency):**\n" + yld.map(j => `- **${j.keyword}**: ${j.y.toFixed(2)} leads/url`).join("\n");
        })(),
        suggestions
      },
      feature_help: { answer: "**Dashboard Tips:**\n- **New Job**: Jobs > Create New\n- **Export**: Leads > Export CSV\n- **Health**: Check System Health shortcut.", suggestions },
      project_info: { answer: "Automated B2B lead generation tool for Sulekha.com profiles.", suggestions },
      tech_stack: { answer: "Next.js 15, Prisma (MySQL), Redis/BullMQ, Playwright, Tor, Elasticsearch.", suggestions },
      how_it_works: { answer: "pipeline: Discovery -> Scraping (Playwright) -> Storage (MySQL) -> Search (Elasticsearch).", suggestions },
      architecture: { answer: "Next.js UI + Standalone Worker sharing a MySQL lead database.", suggestions },
      scraping_process: { answer: "Playwright browser automation with Tor Proxy for IP rotation.", suggestions },
      data_storage: { answer: "MySQL (Data), Elasticsearch (Search), Redis (Queue).", suggestions },
      about_sulekha: { answer: "Service professional marketplace targeting Indian local businesses.", suggestions },
      total_leads: { answer: (async () => {
        const count = await prisma.sulekhaLead.count();
        return `**Total Database Size:** You have **${count.toLocaleString()} leads** in your database currently. 📊`;
      })() , suggestions },
      top_categories: {
        answer: (async () => {
          const g = await prisma.sulekhaLead.groupBy({ by: ["category"], _count: { category: true }, where: { category: { not: null } }, orderBy: { _count: { category: "desc" } }, take: 5 });
          return "**Top Categories by Count:**\n" + g.map(r => `- ${r.category} (${r._count.category})`).join("\n");
        })(),
        suggestions
      },
      top_cities: {
        answer: (async () => {
          const rows = await prisma.sulekhaLead.findMany({ select: { address: true }, take: 500 });
          const m = new Map<string, number>();
          rows.forEach(r => { const c = extractCity(r.address); if (c) m.set(c, (m.get(c) ?? 0) + 1); });
          return "**Top Regions:**\n" + [...m.entries()].sort((a,b) => b[1]-a[1]).slice(0, 5).map(([c, cnt]) => `- ${c} (${cnt})`).join("\n");
        })(),
        suggestions
      },
      jobs_total: { answer: (async () => `Current tasks: **${(await prisma.scrapingJob.count()).toLocaleString()} jobs**.`)() , suggestions },
      jobs_status: {
        answer: (async () => {
          const g = await prisma.scrapingJob.groupBy({ by: ["status"], _count: { status: true } });
          return "**Job Pipeline Summary:**\n" + g.map(r => `- ${r.status.toUpperCase()}: ${r._count.status}`).join("\n");
        })(),
        suggestions
      },
      jobs_recent: {
        answer: (async () => {
          const res = await prisma.scrapingJob.findMany({ take: 3, orderBy: { created_at: "desc" } });
          return "**Latest Tasks:**\n" + res.map(j => `- ${j.keyword} [${j.status}]`).join("\n");
        })(),
        suggestions
      },
      jobs_top_keywords: {
        answer: (async () => {
          const g = await prisma.scrapingJob.groupBy({ by: ["keyword"], _count: { keyword: true }, where: { keyword: { not: null } }, orderBy: { _count: { keyword: "desc" } }, take: 5 });
          return "**Most Searched:**\n" + g.map(r => `- ${r.keyword} (${r._count.keyword})`).join("\n");
        })(),
        suggestions
      },
      jobs_avg_leads: { answer: (async () => `Average: **${((await prisma.scrapingJob.aggregate({ _avg: { leads_collected: true } }))._avg.leads_collected || 0).toFixed(1)} leads per job**.`)() , suggestions },
      recent_leads: {
        answer: (async () => {
          const res = await prisma.sulekhaLead.findMany({ take: 3, orderBy: { scraped_at: "desc" } });
          return "**Recently Added:**\n" + res.map(l => `- ${l.business}`).join("\n");
        })(),
        suggestions
      },
      phone_coverage: {
        answer: (async () => {
          const [t, w] = await Promise.all([prisma.sulekhaLead.count(), prisma.sulekhaLead.count({ where: { mobile: { not: null } } })]);
          return `**Phone Coverage:** ${((w/t)*100).toFixed(1)}% (${w}/${t} leads have numbers).`;
        })(),
        suggestions
      },
      off_topic: { answer: "I can only help with Sulekha project data and health. I'm not a general assistant!", suggestions },
      help: { answer: "Monitor lead growth, analyze market competition, diagnose failures, and explore your Sulekha database with my help. Just ask!", suggestions }
    };

    let resp = responses[intent];
    // Await if answer is a promise
    let finalAnswer = typeof resp.answer === "string" ? resp.answer : await resp.answer;

    return NextResponse.json({ answer: finalAnswer, suggestions: resp.suggestions, context });

  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Unavailable." }, { status: 500 });
  }
}
