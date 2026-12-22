export const COMPANY_INFO = {
  name: 'Novaarya Capital Private Limited',
  shortName: 'Novaarya Capital',
  logoPath: '/assets/novaarya-logo-hires.png',
  headerLogoPath: '/assets/novaarya-logo-hires.png',
  watermarkLogoPath: '/assets/NOVAARYA%20CAPITAL%20LOGO.png',
  phone: '7207770852',
  phoneHref: 'tel:+917207770852',
  secondaryPhone: '9398366456',
  secondaryPhoneHref: 'tel:+919398366456',
  phones: [
    {
      number: '7207770852',
      href: 'tel:+917207770852',
      whatsappHref:
        'https://wa.me/917207770852?text=Hello%20Novaarya%20Capital%2C%20I%20would%20like%20to%20enquire%20about%20a%20loan.',
    },
    {
      number: '9398366456',
      href: 'tel:+919398366456',
      whatsappHref:
        'https://wa.me/919398366456?text=Hello%20Novaarya%20Capital%2C%20I%20would%20like%20to%20enquire%20about%20a%20loan.',
    },
  ],
  whatsappHref:
    'https://wa.me/917207770852?text=Hello%20Novaarya%20Capital%2C%20I%20would%20like%20to%20enquire%20about%20a%20loan.',
  email: 'enquiry@novaaryacapital.com',
  emailHref: 'mailto:enquiry@novaaryacapital.com',
  address:
    '815 SP Brundavan, 202, 2nd Floor, Secretariat Colony, Manikonda, Hyderabad, Telangana – 500089.',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=815+SP+Brundavan+Secretariat+Colony+Manikonda+Hyderabad+Telangana+500089',
  tagline: 'Your Financial Goals, Our Commitment.',
};

export const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about' },
  { label: 'Loan Services', path: '/services' },
  { label: 'Careers', path: '/careers' },
  { label: 'Apply for Loan', path: '/apply' },
  { label: 'Contact Us', path: '/contact' },
];

export const CAROUSEL_LOANS = [
  {
    id: 'home-property',
    categoryId: 'home-property',
    badge: 'Home Loans',
    title: 'Home & Property Loans',
    summary:
      'Simple guidance to buy your dream home, build on a plot, renovate, or borrow against existing property.',
    serviceName: 'Home Purchase Loan',
    image: '/assets/services/home-loan.jpg',
    imageAlt: 'Happy family outside their new home holding house keys',
    highlights: ['Home Purchase & Construction', 'Loan Against Property (LAP)', 'Balance Transfer & Top-up'],
  },
  {
    id: 'education-loans',
    categoryId: 'education-loans',
    badge: 'Study & Education',
    title: 'Education & Study Loans',
    summary:
      'Clear support for university degrees, overseas education, professional courses, and skill programs.',
    serviceName: 'Higher Education Loan',
    image: '/assets/services/loan-consultancy.jpg',
    imageAlt: 'Financial advisor guiding students and families with education loan options',
    highlights: ['Domestic & Overseas Studies', 'Higher Education & Skill Courses', 'Simple Paperwork Guidance'],
  },
  {
    id: 'business-corporate',
    categoryId: 'business-corporate',
    badge: 'Business & MSME',
    title: 'Business & Corporate Loans',
    summary:
      'Flexible financing support for working capital, machinery, shop expansion, and enterprise growth.',
    serviceName: 'Business Loan',
    image: '/assets/services/business-loan.jpg',
    imageAlt: 'Entrepreneurs reviewing business expansion plans in an office',
    highlights: ['MSME, SME & Startup Loans', 'Working Capital & Overdraft', 'Machinery & Equipment Finance'],
  },
  {
    id: 'personal-family',
    categoryId: 'personal-loans',
    badge: 'Personal Loans',
    title: 'Personal & Family Loans',
    summary:
      'Helpful funding for salaried individuals, family occasions, medical needs, and everyday personal goals.',
    serviceName: 'Personal Loan',
    image: '/assets/services/personal-loan.jpg',
    imageAlt: 'Couple planning personal and family finances on a laptop',
    highlights: ['Personal & Salary Loans', 'Medical & Family Occasions', 'Quick & Simple Documentation'],
  },
];

export const LOAN_CATEGORIES = [
  {
    id: 'personal-loans',
    title: '1. Personal Loans',
    shortTitle: 'Personal Loans',
    group: 'Personal & Retail',
    accent: 'rgba(0, 91, 181, 0.12)',
    iconColor: '#005bb5',
    description:
      'Everyday personal financing for salaried individuals, professionals, family events, and emergencies.',
    loans: [
      { name: 'Personal Loan', summary: 'General personal funding for planned family or individual needs.' },
      { name: 'Salary Loan', summary: 'Simple personal loan options tailored for salaried employees.' },
      { name: 'Pre-approved Personal Loan', summary: 'Quick-process loan support for eligible pre-assessed profiles.' },
      { name: 'Medical Loan', summary: 'Dedicated financial support for hospital bills and healthcare needs.' },
      { name: 'Marriage Loan', summary: 'Helpful funding to manage wedding and family celebration costs.' },
      { name: 'Travel Loan', summary: 'Planned financing assistance for domestic or international travel.' },
      { name: 'Education Loan', summary: 'Personal funding support for courses, coaching, or tuition fees.' },
      { name: 'Professional Loan', summary: 'Tailored loans for self-employed professionals and practitioners.' },
      { name: 'Doctor Loan', summary: 'Specialized personal or clinic funding support for medical doctors.' },
      { name: 'Pension Loan', summary: 'Simple loan options designed for retired pensioners.' },
      { name: 'Employee Loan', summary: 'Personal financing help for corporate and salaried staff.' },
      { name: 'Consumer Durable Loan', summary: 'Easy funding for home appliances, electronics, and gadgets.' },
      { name: 'Debt Consolidation Loan', summary: 'Combine multiple loans into one simpler monthly payment (Single EMI).' },
      { name: 'Emergency Loan', summary: 'Urgent financial assistance when unexpected expenses arise.' },
    ],
  },
  {
    id: 'home-property',
    title: '2. Home & Property Loans',
    shortTitle: 'Home & Property',
    group: 'Personal & Retail',
    accent: 'rgba(217, 119, 6, 0.14)',
    iconColor: '#d97706',
    description:
      'Complete support for buying, building, renovating, or unlocking value from residential and commercial properties.',
    loans: [
      { name: 'Home Purchase Loan', summary: 'Loan guidance for buying a ready or under-construction house or flat.' },
      { name: 'Home Construction Loan', summary: 'Stage-wise funding support to build a house on your own land.' },
      { name: 'Home Renovation Loan', summary: 'Funds for repairing, upgrading, or remodelling your existing home.' },
      { name: 'Home Extension Loan', summary: 'Financing to add extra rooms or floors to your current house.' },
      { name: 'Plot Purchase Loan', summary: 'Support for purchasing a residential plot for future home building.' },
      { name: 'Land Purchase Loan', summary: 'Clear loan guidance for acquiring approved land parcels.' },
      { name: 'Loan Against Property (LAP)', summary: 'Borrow against your home or commercial building for large goals.' },
      { name: 'Commercial Property Loan', summary: 'Financing to buy office spaces, shops, or commercial buildings.' },
      { name: 'Residential Property Loan', summary: 'Funding support for acquiring residential flats or independent homes.' },
      { name: 'NRI Home Loan', summary: 'Dedicated home loan assistance for Non-Resident Indians.' },
      { name: 'Balance Transfer Home Loan', summary: 'Move your existing home loan to another lender for better terms.' },
      { name: 'Home Loan Top-up', summary: 'Additional funds over your running home loan for personal or home needs.' },
    ],
  },
  {
    id: 'vehicle-loans',
    title: '3. Vehicle Loans',
    shortTitle: 'Vehicle Loans',
    group: 'Personal & Retail',
    accent: 'rgba(2, 132, 199, 0.12)',
    iconColor: '#0284c7',
    description:
      'Financing guidance for personal cars, two-wheelers, electric vehicles, and commercial transport fleets.',
    loans: [
      { name: 'New Car Loan', summary: 'Smooth support to finance your brand-new passenger car.' },
      { name: 'Used Car Loan', summary: 'Guided financing and valuation support for pre-owned cars.' },
      { name: 'Two-Wheeler Loan', summary: 'Simple loan options for scooters and motorcycles.' },
      { name: 'Electric Vehicle Loan', summary: 'Dedicated loan assistance for electric cars and EVs.' },
      { name: 'Commercial Vehicle Loan', summary: 'Funding to buy transport vehicles for your business operations.' },
      { name: 'Truck Loan', summary: 'Heavy and light goods truck financing for logistics and fleet owners.' },
      { name: 'Bus Loan', summary: 'Loan support for passenger, school, or tourist buses.' },
      { name: 'Taxi Loan', summary: 'Financing assistance for commercial cab and taxi operators.' },
      { name: 'Tractor Loan', summary: 'Loan support for farm and utility tractors.' },
      { name: 'Construction Equipment Loan', summary: 'Funding for loaders, excavators, and site machinery.' },
    ],
  },
  {
    id: 'business-corporate',
    title: '4. Business & Corporate Loans',
    shortTitle: 'Business & Corporate',
    group: 'Business & Corporate',
    accent: 'rgba(8, 32, 62, 0.1)',
    iconColor: '#08203e',
    description:
      'Comprehensive funding categories for shops, MSMEs, startups, manufacturers, and corporate enterprises.',
    loans: [
      { name: 'Business Loan', summary: 'General business funding for growth, inventory, and operations.' },
      { name: 'MSME Loan', summary: 'Tailored support for micro, small, and medium enterprises.' },
      { name: 'SME Loan', summary: 'Structured financing options for growing small and medium businesses.' },
      { name: 'Startup Business Loan', summary: 'Early-stage business funding guidance for new ventures.' },
      { name: 'Working Capital Loan', summary: 'Keep day-to-day business cash flow smooth and uninterrupted.' },
      { name: 'Business Expansion Loan', summary: 'Capital to open new branches, upgrade space, or scale up.' },
      { name: 'Machinery Loan', summary: 'Purchase new industrial or workshop machinery with ease.' },
      { name: 'Equipment Finance', summary: 'Dedicated funding for essential business tools and equipment.' },
      { name: 'Invoice Financing', summary: 'Unlock cash against unpaid customer invoices.' },
      { name: 'Bill Discounting', summary: 'Access early funds against trade bills and receivables.' },
      { name: 'Overdraft Facility', summary: 'Flexible credit limit to withdraw funds whenever your business needs.' },
      { name: 'Cash Credit Facility', summary: 'Revolving working capital facility backed by stock and debtors.' },
      { name: 'Term Loan', summary: 'Fixed-tenure business funding for planned capital investments.' },
      { name: 'Corporate Loan', summary: 'Larger financing solutions for established corporate entities.' },
      { name: 'Merchant Loan', summary: 'Funding tailored for card and digital-payment merchants.' },
      { name: 'Shopkeeper Loan', summary: 'Easy business loan support for local shop owners and traders.' },
      { name: 'Retail Business Loan', summary: 'Stock and store support for retail outlets and showrooms.' },
      { name: 'Manufacturing Loan', summary: 'Production, raw material, and plant financing for manufacturers.' },
      { name: 'Service Business Loan', summary: 'Growth capital for agencies, clinics, IT firms, and service providers.' },
      { name: 'Women Entrepreneur Loan', summary: 'Focused business loan guidance supporting women-led enterprises.' },
      { name: 'Franchise Business Loan', summary: 'Funding assistance to launch or expand a franchise outlet.' },
      { name: 'Project Finance', summary: 'Long-term structured financing for infrastructure and large projects.' },
      { name: 'Supply Chain Finance', summary: 'Support for dealers, distributors, and vendor ecosystems.' },
    ],
  },
  {
    id: 'gold-asset',
    title: '5. Gold & Asset-backed Loans',
    shortTitle: 'Gold & Asset-Backed',
    group: 'Specialised Finance',
    accent: 'rgba(217, 119, 6, 0.14)',
    iconColor: '#d97706',
    description:
      'Unlock funds safely using gold, silver, deposits, investments, insurance policies, or rental income.',
    loans: [
      { name: 'Gold Loan', summary: 'Borrow against gold jewellery or ornaments with clear valuation support.' },
      { name: 'Loan Against Silver', summary: 'Asset-backed financing against eligible silver holdings.' },
      { name: 'Loan Against Fixed Deposit', summary: 'Access funds against your FD without breaking your deposit.' },
      { name: 'Loan Against Shares', summary: 'Liquidity against approved demat equity share portfolios.' },
      { name: 'Loan Against Mutual Funds', summary: 'Borrow against equity or debt mutual fund units.' },
      { name: 'Loan Against Securities', summary: 'Flexible credit line backed by approved market securities.' },
      { name: 'Loan Against Insurance Policy', summary: 'Funds against eligible life insurance policies with surrender value.' },
      { name: 'Loan Against Bonds', summary: 'Borrow against government or corporate bond holdings.' },
      { name: 'Loan Against Rental Income', summary: 'Financing backed by steady lease rentals from commercial properties.' },
      { name: 'Loan Against Property', summary: 'High-value funding secured against residential or commercial property.' },
      { name: 'Loan Against Deposits', summary: 'Credit support secured against bank or institutional deposits.' },
    ],
  },
  {
    id: 'agriculture-loans',
    title: '6. Agriculture Loans',
    shortTitle: 'Agriculture Loans',
    group: 'Specialised Finance',
    accent: 'rgba(22, 163, 74, 0.12)',
    iconColor: '#15803d',
    description:
      'Support for farmers, agribusinesses, dairy, poultry, fisheries, storage, and farm equipment.',
    loans: [
      { name: 'Agriculture Loan', summary: 'General farming and agri-allied financial assistance.' },
      { name: 'Crop Loan', summary: 'Seasonal financing for seeds, fertilizers, and crop cultivation.' },
      { name: 'Kisan Credit Card (KCC)', summary: 'Guidance on KCC facilities for timely cultivation credit.' },
      { name: 'Farm Equipment Loan', summary: 'Support for harvesters, tillers, sprayers, and farm tools.' },
      { name: 'Tractor Loan', summary: 'Financing guidance for new or utility agricultural tractors.' },
      { name: 'Dairy Farming Loan', summary: 'Funding for dairy cattle, sheds, and milk chilling units.' },
      { name: 'Poultry Farming Loan', summary: 'Support for setting up or expanding poultry farms.' },
      { name: 'Fisheries Loan', summary: 'Financing for aquaculture, fish ponds, and fisheries equipment.' },
      { name: 'Horticulture Loan', summary: 'Support for fruit orchards, nurseries, and greenhouse crops.' },
      { name: 'Irrigation Loan', summary: 'Funding for drip irrigation, sprinklers, and water systems.' },
      { name: 'Agricultural Land Purchase Loan', summary: 'Assistance for buying eligible agricultural land.' },
      { name: 'Warehouse Loan', summary: 'Financing for agri storage godowns and cold storage units.' },
      { name: 'Agricultural Infrastructure Loan', summary: 'Long-term funding for post-harvest and agri infrastructure.' },
    ],
  },
  {
    id: 'education-loans',
    title: '7. Education & Student Loans',
    shortTitle: 'Education Loans',
    group: 'Personal & Retail',
    accent: 'rgba(124, 58, 237, 0.12)',
    iconColor: '#6d28d9',
    description:
      'Helping students and families fund domestic degrees, overseas universities, and skill programs.',
    loans: [
      { name: 'Student Loan', summary: 'Structured education funding for college and university students.' },
      { name: 'Higher Education Loan', summary: 'Support for postgraduate, engineering, MBA, and medical degrees.' },
      { name: 'Overseas Education Loan', summary: 'Tuition and living expense guidance for studying abroad.' },
      { name: 'Domestic Education Loan', summary: 'Financing for recognized colleges and universities across India.' },
      { name: 'Professional Course Loan', summary: 'Support for specialized diplomas and career certifications.' },
      { name: 'Skill Development Loan', summary: 'Funding for vocational and industry-ready skill courses.' },
      { name: 'Education Loan Against Property', summary: 'Higher-value education financing backed by family property.' },
    ],
  },
  {
    id: 'government-schemes',
    title: '8. Government & Special Scheme Loans',
    shortTitle: 'Govt. Schemes',
    group: 'Specialised Finance',
    accent: 'rgba(13, 148, 136, 0.12)',
    iconColor: '#0f766e',
    description:
      'Guidance on eligible government-backed business, street-vendor, entrepreneur, and agri schemes.',
    loans: [
      { name: 'Pradhan Mantri Mudra Yojana (PMMY)', summary: 'Guidance on Shishu, Kishore, and Tarun micro-business loans.' },
      { name: 'PM SVANidhi Loan', summary: 'Working capital scheme support for eligible street vendors.' },
      { name: 'Stand-Up India Loan', summary: 'Guidance for greenfield enterprises by eligible entrepreneurs.' },
      { name: 'PMEGP Loan', summary: 'Support for Prime Minister Employment Generation Programme projects.' },
      { name: 'CGTMSE-backed Business Loan', summary: 'Collateral-free MSE credit guidance under CGTMSE norms.' },
      { name: 'Agriculture Infrastructure Fund Financing', summary: 'Scheme-based support for eligible post-harvest agri projects.' },
      { name: 'Other Eligible Government-backed Loan Schemes', summary: 'Consultation on active state and central credit schemes.' },
    ],
  },
  {
    id: 'specialised-loans',
    title: '9. Specialised Financial Loans',
    shortTitle: 'Specialised Loans',
    group: 'Specialised Finance',
    accent: 'rgba(180, 83, 9, 0.12)',
    iconColor: '#b45309',
    description:
      'Specialized restructuring, single-EMI consolidation, project finance, and institutional sector loans.',
    loans: [
      { name: 'All Loans to Single EMI Services', summary: 'Combine multiple existing loans into one manageable monthly EMI.' },
      { name: 'Loan Balance Transfer', summary: 'Shift an active loan to another lender for better terms.' },
      { name: 'Loan Top-up', summary: 'Raise extra funds over an existing running loan facility.' },
      { name: 'Loan Restructuring', summary: 'Guidance on reorganizing repayment schedules where eligible.' },
      { name: 'Loan Against Future Rental Receivables', summary: 'Financing backed by contracted future lease cash flows.' },
      { name: 'Bridge Loan', summary: 'Short-term funding gap support while awaiting long-term capital.' },
      { name: 'Short-term Business Loan', summary: 'Quick-cycle business funding for temporary liquidity needs.' },
      { name: 'Long-term Business Loan', summary: 'Multi-year financing for major business assets and growth.' },
      { name: 'Working Capital Demand Loan', summary: 'Structured demand loan for ongoing operational cycles.' },
      { name: 'Loan Against Receivables', summary: 'Funding secured against verified commercial receivables.' },
      { name: 'Construction Finance', summary: 'Project funding for residential or commercial builders.' },
      { name: 'Real Estate Project Finance', summary: 'Institutional project finance for real estate developments.' },
      { name: 'Medical Equipment Finance', summary: 'Financing for diagnostic machines, scanners, and clinic tools.' },
      { name: 'Hospital Finance', summary: 'Expansion and setup funding for hospitals and healthcare centres.' },
      { name: 'School Finance', summary: 'Infrastructure and growth funding for schools and institutions.' },
      { name: 'Hotel & Hospitality Finance', summary: 'Capital support for hotels, resorts, and hospitality ventures.' },
    ],
  },
];

export const LOAN_CATALOGUE_DISCLAIMER =
  'This catalogue is an indicative list of loan products and financing categories. Actual availability depends on lender partnerships, customer eligibility, documentation verification, and applicable laws and guidelines. Final loan approval, terms, interest rates, and disbursement are subject to the relevant lender’s assessment.';

export const DIRECTORS = [
  {
    name: 'Rajeswara Rao Varanasi',
    role: 'Managing Director',
    bio: 'Focused on honest service and helping people reach their financial goals.',
  },
  {
    name: 'Gupteswara Prasad Singumahanti',
    role: 'Managing Director',
    bio: 'Guiding customers with clear loan advice and dependable support.',
  },
];

export const JOB_OPENINGS = [
  {
    id: 'loan-relationship-executive',
    title: 'Loan Relationship Executive',
    department: 'Retail & Business Lending',
    location: 'Andhra Pradesh & Telangana (Head Office: Hyderabad)',
    employmentType: 'Full-Time',
    experience: '1–3 Years',
    description:
      'Guide individuals and small business owners through loan options, explain required paperwork clearly, and follow up through completion.',
    skills: [
      'Clear verbal communication in English, Telugu, or Hindi',
      'Basic knowledge of personal, home, LAP, or business loans',
      'Customer-friendly approach and follow-up discipline',
      'Accurate document verification skills',
    ],
  },
  {
    id: 'business-loan-specialist',
    title: 'Business & MSME Loan Specialist',
    department: 'Business & Corporate Finance',
    location: 'Andhra Pradesh & Telangana',
    employmentType: 'Full-Time',
    experience: '2–5 Years',
    description:
      'Assist MSME owners, traders, and enterprises with working capital, machinery, and property-backed loan enquiries.',
    skills: [
      'Understanding of MSME, SME, and LAP documentation',
      'Ability to read basic financial statements and GST returns',
      'Relationship management with clients and lending partners',
      'Structured problem-solving mindset',
    ],
  },
  {
    id: 'operations-documentation-coordinator',
    title: 'Loan Operations & Documentation Coordinator',
    department: 'Operations & Credit Support',
    location: 'Hyderabad, Telangana & Andhra Pradesh',
    employmentType: 'Full-Time',
    experience: '1–3 Years',
    description:
      'Review submitted loan enquiry files, maintain accurate application records, and coordinate updates with advisors and clients.',
    skills: [
      'Attention to detail in KYC and financial document checklists',
      'Proficiency with spreadsheets and tracking tools',
      'Organized workflow and timely status updates',
      'Strong written and phone coordination skills',
    ],
  },
  {
    id: 'customer-support-tele-advisor',
    title: 'Customer Support & Tele-Advisory Executive',
    department: 'Client Advisory Desk',
    location: 'Hyderabad, Telangana & Andhra Pradesh',
    employmentType: 'Full-Time',
    experience: '0–2 Years',
    description:
      'Connect warmly with incoming website and phone loan enquiries, capture initial requirements accurately, and schedule advisor callbacks.',
    skills: [
      'Polite and clear phone etiquette',
      'Fluency in Telugu, English, and Hindi preferred',
      'Comfort with CRM / application tracking systems',
      'Eagerness to learn loan categories',
    ],
  },
];

export const WHY_CHOOSE_PILLARS = [
  {
    id: 'customer-focused',
    title: 'Friendly Guidance',
    description: 'Loan choices matched to your needs and comfort.',
  },
  {
    id: 'transparent-communication',
    title: 'Simple Words',
    description: 'Every step explained clearly with no confusing terms.',
  },
  {
    id: 'enquiry-assistance',
    title: 'Step-by-Step Help',
    description: 'Support from your first question through completion.',
  },
  {
    id: 'local-accessibility',
    title: 'Pan-India Reach',
    description: 'Helping customers across India from our Hyderabad office.',
  },
];

export const COVERAGE_REGIONS = [
  {
    state: 'Telangana',
    tag: 'Head Office State',
    description: 'Serving Hyderabad and towns across Telangana.',
    cities: [
      'Hyderabad & Secunderabad',
      'Warangal',
      'Karimnagar',
      'Nizamabad',
      'Khammam',
      'Mahabubnagar',
    ],
  },
  {
    state: 'Andhra Pradesh & Pan India',
    tag: 'Nationwide Support',
    description: 'Serving Andhra Pradesh and major cities all across India.',
    cities: [
      'Visakhapatnam',
      'Vijayawada',
      'Guntur & Tirupati',
      'Bengaluru & Chennai',
      'Mumbai & Pune',
      'Delhi NCR & More',
    ],
  },
];
