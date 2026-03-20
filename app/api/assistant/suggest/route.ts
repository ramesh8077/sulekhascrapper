import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

function extractCity(address?: string | null) {
  if (!address) return null;
  const chunks = address
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (chunks.length === 0) return null;
  return chunks[chunks.length - 1] || null;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    if (!q) return NextResponse.json({ suggestions: [] });

    const qLower = q.toLowerCase();
    const suggestions: string[] = [];

    const staticAnswerable = [
      "Hi",
      "Is my system healthy?",
      "How many leads did we get today?",
      "Which is the most competitive category?",
      "Show verified leads count",
      "Which businesses are best rated?",
      "Why is my scraping job failing?",
      "How do I export leads to Excel?",
      "What is this project?",
      "What tech stack is used?",
      "How does the scraper work?",
      "Tell me about the architecture",
      "Show total leads",
      "Top categories",
      "Recent jobs summary",
    ];

    const pushUnique = (value: string) => {
      if (!suggestions.includes(value)) suggestions.push(value);
    };

    // Alias handling so natural words still show valid selectable suggestions.
    if (["hello", "hey", "hi", "good morning", "good evening"].some((w) => qLower.includes(w))) {
      pushUnique("Hi");
    }
    if (["thank", "thanks", "thx"].some((w) => qLower.includes(w))) {
      pushUnique("Thanks");
    }
    if (["who are you", "about you"].some((w) => qLower.includes(w))) {
      pushUnique("Who are you?");
    }
    if (["help", "capability", "what can you do"].some((w) => qLower.includes(w))) {
      pushUnique("What can you do?");
    }

    for (const item of staticAnswerable) {
      if (item.toLowerCase().includes(qLower)) pushUnique(item);
      if (suggestions.length >= 5) break;
    }

    if (suggestions.length < 5) {
      const cityRows = await prisma.sulekhaLead.findMany({
        select: { address: true },
        where: { address: { contains: q } },
        take: 100,
        orderBy: { scraped_at: "desc" },
      });
      const citySet = new Set<string>();
      for (const row of cityRows) {
        const city = extractCity(row.address);
        if (!city) continue;
        if (!city.toLowerCase().includes(qLower)) continue;
        citySet.add(city);
        if (citySet.size >= 4) break;
      }
      for (const city of citySet) {
        pushUnique(`Any lead from ${city}`);
        if (suggestions.length >= 5) break;
      }
    }

    if (suggestions.length < 5) {
      const categoryRows = await prisma.sulekhaLead.findMany({
        select: { category: true },
        where: { category: { contains: q } },
        take: 40,
        orderBy: { scraped_at: "desc" },
      });
      const categorySet = new Set<string>();
      for (const row of categoryRows) {
        const category = String(row.category || "").trim();
        if (!category) continue;
        if (!category.toLowerCase().includes(qLower)) continue;
        categorySet.add(category.split(",")[0].trim());
        if (categorySet.size >= 3) break;
      }
      for (const category of categorySet) {
        pushUnique(`Leads in category ${category}`);
        if (suggestions.length >= 5) break;
      }
    }

    if (suggestions.length < 5) {
      const keywordRows = await prisma.scrapingJob.findMany({
        select: { keyword: true },
        where: { keyword: { contains: q } },
        take: 20,
        orderBy: { created_at: "desc" },
      });
      const keywordSet = new Set<string>();
      for (const row of keywordRows) {
        const keyword = String(row.keyword || "").trim();
        if (!keyword) continue;
        if (!keyword.toLowerCase().includes(qLower)) continue;
        keywordSet.add(keyword);
        if (keywordSet.size >= 2) break;
      }
      for (const keyword of keywordSet) {
        pushUnique(`Latest leads for category ${keyword}`);
        if (suggestions.length >= 5) break;
      }
    }

    // Fallback: always show supported suggestions if nothing matched.
    if (suggestions.length === 0) {
      return NextResponse.json({ suggestions: staticAnswerable.slice(0, 5) });
    }

    return NextResponse.json({ suggestions: suggestions.slice(0, 5) });
  } catch (error) {
    console.error("Assistant suggest API error:", error);
    return NextResponse.json({ suggestions: [] });
  }
}
