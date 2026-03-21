/**
 * Curated Sulekha-style service verticals (URL slug → display name).
 * Used for the Services catalog UI; scraping jobs still accept any keyword.
 */
export interface SulekhaService {
  slug: string;
  label: string;
  /** Relative emphasis in the word cloud (1–5). */
  weight: 1 | 2 | 3 | 4 | 5;
}

export const SULEKHA_SERVICES: SulekhaService[] = [
  { slug: "packers-and-movers", label: "Packers & Movers", weight: 5 },
  { slug: "home-cleaning", label: "Home Cleaning", weight: 4 },
  { slug: "pest-control", label: "Pest Control", weight: 4 },
  { slug: "plumbers", label: "Plumbers", weight: 5 },
  { slug: "electricians", label: "Electricians", weight: 5 },
  { slug: "carpenters", label: "Carpenters", weight: 4 },
  { slug: "painters", label: "Painters", weight: 4 },
  { slug: "interior-designers", label: "Interior Designers", weight: 4 },
  { slug: "architects", label: "Architects", weight: 3 },
  { slug: "contractors", label: "Contractors", weight: 3 },
  { slug: "home-appliance-repair", label: "Home Appliance Repair", weight: 4 },
  { slug: "computer-repair", label: "Computer Repair", weight: 3 },
  { slug: "mobile-repair", label: "Mobile Repair", weight: 3 },
  { slug: "ac-service-repair", label: "AC Service & Repair", weight: 4 },
  { slug: "cctv-installation", label: "CCTV Installation", weight: 3 },
  { slug: "security-services", label: "Security Services", weight: 3 },
  { slug: "event-organisers", label: "Event Organisers", weight: 4 },
  { slug: "caterers", label: "Caterers", weight: 4 },
  { slug: "wedding-photographers", label: "Wedding Photographers", weight: 4 },
  { slug: "beauty-spas", label: "Beauty & Spas", weight: 4 },
  { slug: "salons", label: "Salons", weight: 4 },
  { slug: "taxi-services", label: "Taxi & Cab", weight: 3 },
  { slug: "driving-schools", label: "Driving Schools", weight: 3 },
  { slug: "coaching-classes", label: "Coaching Classes", weight: 4 },
  { slug: "language-classes", label: "Language Classes", weight: 3 },
  { slug: "music-classes", label: "Music Classes", weight: 3 },
  { slug: "yoga-classes", label: "Yoga Classes", weight: 3 },
  { slug: "gyms", label: "Gyms & Fitness", weight: 3 },
  { slug: "accountants", label: "Accountants & CA", weight: 4 },
  { slug: "tax-consultants", label: "Tax Consultants", weight: 4 },
  { slug: "loan-consultants", label: "Loan Consultants", weight: 3 },
  { slug: "insurance-agents", label: "Insurance Agents", weight: 3 },
  { slug: "lawyers", label: "Lawyers", weight: 4 },
  { slug: "real-estate-agents", label: "Real Estate Agents", weight: 4 },
  { slug: "printing-services", label: "Printing Services", weight: 3 },
  { slug: "photocopy-shops", label: "Photocopy & Stationery", weight: 2 },
  { slug: "pet-care", label: "Pet Care", weight: 3 },
  { slug: "florists", label: "Florists", weight: 2 },
  { slug: "astrologers", label: "Astrologers", weight: 2 },
  { slug: "astrologers-numerology", label: "Numerology", weight: 2 },
  { slug: "water-purifier-service", label: "Water Purifier Service", weight: 3 },
  { slug: "solar-installation", label: "Solar Installation", weight: 3 },
  { slug: "rooftop-gardening", label: "Gardening", weight: 2 },
  { slug: "maids-services", label: "Maid Services", weight: 3 },
  { slug: "babysitters", label: "Babysitters & Daycare", weight: 3 },
  { slug: "nursing-services", label: "Nursing & Elder Care", weight: 3 },
  { slug: "diagnostic-labs", label: "Diagnostic Labs", weight: 3 },
  { slug: "dentists", label: "Dentists", weight: 3 },
  { slug: "physiotherapists", label: "Physiotherapists", weight: 3 },
  { slug: "travel-agents", label: "Travel Agents", weight: 3 },
];

export const INDIA_HUB_CITIES = [
  { name: "Delhi NCR", lon: 77.209, lat: 28.6139 },
  { name: "Mumbai", lon: 72.8777, lat: 19.076 },
  { name: "Bengaluru", lon: 77.5946, lat: 12.9716 },
  { name: "Chennai", lon: 80.2707, lat: 13.0827 },
  { name: "Hyderabad", lon: 78.4747, lat: 17.385 },
  { name: "Kolkata", lon: 88.3639, lat: 22.5726 },
  { name: "Pune", lon: 73.8567, lat: 18.5204 },
  { name: "Ahmedabad", lon: 72.5714, lat: 23.0225 },
  { name: "Jaipur", lon: 75.7873, lat: 26.9124 },
  { name: "Kochi", lon: 76.2673, lat: 9.9312 },
  { name: "Chandigarh", lon: 76.7794, lat: 30.7333 },
  { name: "Indore", lon: 75.8577, lat: 22.7196 },
  { name: "Lucknow", lon: 80.9462, lat: 26.8467 },
  { name: "Bhubaneswar", lon: 85.8245, lat: 20.2961 },
  { name: "Goa", lon: 73.8278, lat: 15.4989 },
] as const;
