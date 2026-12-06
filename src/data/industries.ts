export interface Industry {
  slug: string;
  name: string;
  icon: string;
  tagline: string;
  summary: string;
  challenges: string[];
  systems: { title: string; detail: string }[];
  modules: string[];
  outcomes: string[];
  workSlug?: string;
}

export const INDUSTRIES: Industry[] = [
  {
    slug: "real-estate",
    name: "Real Estate",
    icon: "buildings",
    tagline: "Sell, lease and manage property without losing the thread.",
    summary:
      "Property businesses run on trust, timely information and clean records. We connect listings, enquiries, viewings, tenancy and reporting into one operating picture.",
    challenges: [
      "Enquiries arrive across WhatsApp, portals and email with no single owner.",
      "Listing information drifts between the website, brochures and agents.",
      "Viewing follow-up depends on individual memory.",
      "Owners and leadership wait too long for reliable portfolio reporting.",
    ],
    systems: [
      { title: "Property portal", detail: "A fast, searchable listings experience with enquiry capture, saved searches and agent routing." },
      { title: "Enquiry and viewing pipeline", detail: "Every prospect has an owner, a stage and a follow-up date, with reminders and outcome logging." },
      { title: "Tenancy and maintenance", detail: "Track tenancies, rent schedules, requests and contractor activity with a clear audit trail." },
      { title: "Portfolio reporting", detail: "Occupancy, pipeline, arrears and maintenance cost in one leadership view." },
    ],
    modules: ["Listings CMS", "Enquiry routing", "Viewing scheduler", "Tenancy records", "Maintenance tickets", "Portfolio dashboard"],
    outcomes: [
      "Faster first response to property enquiries",
      "Complete visibility of viewing and leasing pipelines",
      "Consistent listing information across channels",
      "Reliable portfolio numbers for owners and leadership",
    ],
    workSlug: "property-enquiry-platform",
  },
  {
    slug: "retail-ecommerce",
    name: "Retail & E-commerce",
    icon: "storefront",
    tagline: "A coherent experience from first click to repeat purchase.",
    summary:
      "Retail growth exposes operational gaps quickly. We connect storefront, inventory, fulfilment and customer communication so scale does not create chaos.",
    challenges: [
      "Stock counts differ between the website, store and warehouse.",
      "Order updates require manual WhatsApp messages.",
      "Discounts and promotions are difficult to manage consistently.",
      "Customer data is fragmented across channels and spreadsheets.",
    ],
    systems: [
      { title: "Commerce experience", detail: "A fast storefront with clear product information, search, checkout and mobile-first journeys." },
      { title: "Inventory synchronisation", detail: "One stock record across sales channels with low-stock alerts and controlled adjustments." },
      { title: "Order operations", detail: "Order states, fulfilment tasks, delivery updates and exception handling in one workflow." },
      { title: "Customer intelligence", detail: "Purchase history and segments that support relevant, permission-based communication." },
    ],
    modules: ["Storefront", "Product CMS", "Inventory sync", "Order workflow", "Delivery updates", "Customer segments"],
    outcomes: [
      "Fewer oversells and stock reconciliation issues",
      "Faster order processing with fewer manual messages",
      "A cleaner customer experience on mobile",
      "Promotion and margin decisions based on real data",
    ],
    workSlug: "retail-operations-hub",
  },
  {
    slug: "laundry-cleaning",
    name: "Laundry & Cleaning",
    icon: "sparkle",
    tagline: "Run a service business with the precision customers expect.",
    summary:
      "Service businesses live on scheduling, routing and proof of completion. We replace notebooks and chat threads with a dependable operating system.",
    challenges: [
      "Pickup and delivery schedules are managed manually.",
      "Customers cannot see order status without calling.",
      "Staff productivity and route efficiency are difficult to measure.",
      "Repeat business depends on ad-hoc follow-up.",
    ],
    systems: [
      { title: "Booking and scheduling", detail: "Online booking, capacity rules and automatic confirmation for pickups and deliveries." },
      { title: "Order tracking", detail: "A simple status view from collection to return, with customer notifications at key stages." },
      { title: "Field operations app", detail: "Assigned jobs, route order, proof of collection and completion, with offline tolerance." },
      { title: "Retention tools", detail: "Repeat order prompts, service reminders and segmented offers based on actual usage." },
    ],
    modules: ["Online booking", "Order tracking", "Driver app", "Route planning", "Customer notifications", "Retention campaigns"],
    outcomes: [
      "Fewer missed or double-booked collections",
      "Fewer status calls to the business",
      "Clear accountability for every job",
      "More repeat orders from existing customers",
    ],
  },
  {
    slug: "education",
    name: "Education",
    icon: "graduation",
    tagline: "Give staff and students fewer reasons to chase information.",
    summary:
      "Schools and training providers need reliable records, timely communication and simple digital experiences across devices and connectivity conditions.",
    challenges: [
      "Enrolment, fee and attendance records sit in separate files.",
      "Parents and students call the office for routine information.",
      "Fee reconciliation is slow and difficult to audit.",
      "Learning resources are scattered across messaging groups.",
    ],
    systems: [
      { title: "Admissions portal", detail: "Structured applications, document collection, review stages and applicant communication." },
      { title: "Student information system", detail: "One record for enrolment, guardians, classes, attendance and academic history." },
      { title: "Fees and payments", detail: "Invoices, part payments, reconciliation and controlled receipts with clear audit history." },
      { title: "Parent and student portal", detail: "Secure access to results, schedules, fees and announcements from any device." },
    ],
    modules: ["Admissions", "Student records", "Attendance", "Fee management", "Guardian portal", "Announcements"],
    outcomes: [
      "Faster admissions processing with fewer incomplete applications",
      "Less time spent answering routine office queries",
      "Cleaner fee reconciliation and audit trails",
      "A more consistent experience for families",
    ],
    workSlug: "school-fees-portal",
  },
  {
    slug: "professional-services",
    name: "Professional Services",
    icon: "briefcase",
    tagline: "Protect margin by making delivery visible.",
    summary:
      "Consultancies, agencies and advisory firms sell expertise. Their systems must protect time, knowledge and client trust while the team focuses on the work.",
    challenges: [
      "Project scope and approvals live in email threads.",
      "Team utilisation is unclear until the month is closed.",
      "Client reporting is assembled manually each cycle.",
      "Knowledge and deliverables are hard to find after handover.",
    ],
    systems: [
      { title: "Engagement workspace", detail: "Scope, deliverables, approvals and communication in a governed client space." },
      { title: "Proposal to project", detail: "Approved proposals become projects with budgets, milestones and ownership intact." },
      { title: "Time and utilisation", detail: "Practical time capture and reporting that shows where margin is won or lost." },
      { title: "Client reporting", detail: "Scheduled, branded reports assembled from approved project and performance data." },
    ],
    modules: ["Engagement hub", "Proposal workflow", "Time tracking", "Utilisation dashboard", "Client reporting", "Document library"],
    outcomes: [
      "A clear view of utilisation and delivery risk",
      "Fewer scope disputes and missed approvals",
      "Less time assembling recurring client reports",
      "A searchable record of decisions and deliverables",
    ],
  },
];

export const getIndustry = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
