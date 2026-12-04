/**
 * Campus taxonomy: who handles what, and where things are.
 *
 * Source (2026-12-05): the Student Body Government's committee list at
 * https://sbg.dau.ac.in/clubs-committees. Each committee's own description says what it handles.
 * Student committees are the bridge to the administration (SBG reports to the Dean of Students).
 * Problems no student committee covers go to institute offices (Estate, Security, Medical Centre,
 * the Grievance & Anti-Ragging Committee). Those are placeholders until the college confirms them.
 *
 * ⚠️  Still to confirm with the administration (issue #6): institute offices, real building names.
 *
 * Edit this file and run `npm run db:seed`. Seeding upserts by slug and deactivates categories,
 * subcategories and places removed from this file (existing issues keep their history).
 */

export type DepartmentSeed = {
  slug: string;
  name: string;
  /** Set automatically on seed. Leave empty until the team has agreed to receive DAU Pulse email. */
  email?: string;
  /**
   * The team's public address (e.g. from sbg.dau.ac.in). Shown to admins on the People page as a
   * suggestion; never used to send mail until an admin saves it.
   */
  suggestedEmail?: string;
  kind: 'student-committee' | 'institute';
  isSensitive?: boolean;
};

export type CategorySeed = {
  slug: string;
  name: string;
  department: string;
  /** Tell the classifier what belongs here and, just as important, what doesn't. */
  description: string;
  requiresLocation: boolean;
  subcategories: Array<{ slug: string; name: string }>;
};

export type LocationSeed = { slug: string; name: string; aliases: string[] };

export const departmentSeeds: DepartmentSeed[] = [
  // Student committees of the SBG (sbg.dau.ac.in/clubs-committees)
  { slug: 'hostel', name: 'Hostel Management Committee (HMC)', kind: 'student-committee', suggestedEmail: 'hmc@dau.ac.in' },
  { slug: 'mess', name: 'Cafeteria Management Committee (CMC)', kind: 'student-committee', suggestedEmail: 'cmc@dau.ac.in' },
  { slug: 'it', name: 'Tech Support Committee', kind: 'student-committee', suggestedEmail: 'tech_support@dau.ac.in' },
  { slug: 'academic', name: 'Academic Committee', kind: 'student-committee', suggestedEmail: 'sbg_academics@dau.ac.in' },
  { slug: 'placement', name: 'Student Placement Cell (SPC)', kind: 'student-committee', suggestedEmail: 'spc@dau.ac.in' },
  { slug: 'sports', name: 'Sports Committee', kind: 'student-committee', suggestedEmail: 'sports@dau.ac.in' },
  { slug: 'cultural', name: 'Cultural Committee', kind: 'student-committee', suggestedEmail: 'cultural@dau.ac.in' },
  { slug: 'annual-fest', name: 'Annual Festival Committee (Synapse)', kind: 'student-committee', suggestedEmail: 'synapse@dau.ac.in' },
  { slug: 'student-affairs', name: 'Student Body Government (SBG)', kind: 'student-committee', suggestedEmail: 'sbg@dau.ac.in' },
  // Institute offices: no student committee covers these. Names and owners to be confirmed.
  { slug: 'estate', name: 'Estate & Maintenance (institute)', kind: 'institute' },
  { slug: 'security', name: 'Campus Security (institute)', kind: 'institute' },
  { slug: 'health', name: 'Medical Centre (institute)', kind: 'institute' },
  { slug: 'grievance', name: 'Grievance & Anti-Ragging Committee (institute)', kind: 'institute', isSensitive: true },
];

/** The category every sensitive report is routed to, whatever else it looks like. */
export const SENSITIVE_CATEGORY_SLUG = 'grievance';

/** "Somewhere else": requires a free-text location detail. */
export const OTHER_LOCATION_SLUG = 'elsewhere';

export const categorySeeds: CategorySeed[] = [
  {
    slug: 'hostel',
    name: 'Hostel',
    department: 'hostel',
    description:
      'Anything inside or about the hostels: repairs in hostel rooms, corridors and washrooms (lights, fans, electricity, plumbing, water supply, doors, locks, furniture), hostel cleanliness and pests, laundry, room allocation, roommates, hostel rules and in-times, wardens and the hostel office. The Hostel Management Committee reports and follows up hostel maintenance with the wardens. NOT Wi-Fi in a hostel (Wi-Fi & IT), NOT the cafeteria/mess food (Cafeteria & food).',
    requiresLocation: true,
    subcategories: [
      { slug: 'electrical', name: 'Lights / fans / electricity / AC' },
      { slug: 'plumbing', name: 'Plumbing / water supply' },
      { slug: 'furniture', name: 'Doors / locks / furniture' },
      { slug: 'cleanliness', name: 'Cleanliness / pests' },
      { slug: 'laundry', name: 'Laundry' },
      { slug: 'allocation', name: 'Room allocation / change' },
      { slug: 'roommate', name: 'Roommate issue' },
      { slug: 'rules-timings', name: 'Rules / in-times' },
      { slug: 'warden', name: 'Warden / hostel office' },
    ],
  },
  {
    slug: 'mess',
    name: 'Cafeteria & food',
    department: 'mess',
    description:
      'Food quality or taste, menu and variety, pricing and billing, food hygiene (hair or insects in food, dirty plates, pests in the kitchen or dining area), service and staff behaviour at the cafeteria, mess or canteen, vendor issues. This is what the Cafeteria Management Committee handles.',
    requiresLocation: true,
    subcategories: [
      { slug: 'food-quality', name: 'Food quality / taste' },
      { slug: 'food-hygiene', name: 'Food hygiene' },
      { slug: 'timings-menu', name: 'Timings / menu' },
      { slug: 'pricing', name: 'Pricing / billing' },
      { slug: 'staff', name: 'Service / staff behaviour' },
    ],
  },
  {
    slug: 'it',
    name: 'Wi-Fi & IT',
    department: 'it',
    description:
      'Campus Wi-Fi or internet anywhere (including hostels), the student portal / LMS / college email, campus websites, ICT software and licences, lab computers, printers, and sound/projection equipment for events. This is what the Tech Support Committee handles. A broken projector in a classroom is Campus maintenance.',
    requiresLocation: false,
    subcategories: [
      { slug: 'wifi', name: 'Wi-Fi / internet' },
      { slug: 'portal', name: 'Portal / LMS / email / website' },
      { slug: 'lab-computers', name: 'Lab computers' },
      { slug: 'printing', name: 'Printers / printing' },
      { slug: 'software', name: 'Software / licences' },
      { slug: 'event-av', name: 'Event sound / lights' },
    ],
  },
  {
    slug: 'academic',
    name: 'Academics',
    department: 'academic',
    description:
      'Timetable and scheduling, exams and exam clashes, grades and results, attendance, courses and registration, faculty not turning up or teaching concerns, academic policies. The Academic Committee takes these to the Dean (Academic Programs) and the Registrar.',
    requiresLocation: false,
    subcategories: [
      { slug: 'timetable', name: 'Timetable / scheduling' },
      { slug: 'exams', name: 'Exams' },
      { slug: 'grades', name: 'Grades / results' },
      { slug: 'attendance', name: 'Attendance' },
      { slug: 'courses', name: 'Courses / registration' },
      { slug: 'faculty', name: 'Faculty / teaching' },
    ],
  },
  {
    slug: 'placement',
    name: 'Placements & internships',
    department: 'placement',
    description: 'Placement drives, internships, company shortlists, interview scheduling, offer letters, placement tests and the placement office. This is what the Student Placement Cell handles.',
    requiresLocation: false,
    subcategories: [
      { slug: 'internships', name: 'Internships' },
      { slug: 'placements', name: 'Placements / company drives' },
      { slug: 'interviews', name: 'Interview scheduling' },
    ],
  },
  {
    slug: 'sports',
    name: 'Sports',
    department: 'sports',
    description: 'Sports equipment, courts, grounds, gym, booking of sports facilities, sports events and tournaments. This is what the Sports Committee handles.',
    requiresLocation: true,
    subcategories: [
      { slug: 'equipment', name: 'Equipment' },
      { slug: 'facilities', name: 'Courts / grounds / gym' },
      { slug: 'booking', name: 'Booking / availability' },
      { slug: 'events', name: 'Tournaments / events' },
    ],
  },
  {
    slug: 'cultural',
    name: 'Cultural events & festivals',
    department: 'cultural',
    description:
      'Cultural events and festival celebrations on campus (e.g. Tarang/Garba, Holi, Makar Sankranti, Freshers, dance/music competitions): organisation, registration, venue, timing. This is what the Cultural Committee runs. NOT Synapse, HackOut or Youth Run (Annual fest).',
    requiresLocation: false,
    subcategories: [
      { slug: 'organisation', name: 'Organisation / timing' },
      { slug: 'registration', name: 'Registration / participation' },
      { slug: 'suggestion', name: 'Suggestion' },
    ],
  },
  {
    slug: 'annual-fest',
    name: 'Synapse & annual fest',
    department: 'annual-fest',
    description: 'Synapse (the annual fest), HackOut, Youth Run and other flagship events of the Annual Festival Committee: passes, registration, logistics, events during the fest.',
    requiresLocation: false,
    subcategories: [
      { slug: 'passes', name: 'Passes / registration' },
      { slug: 'logistics', name: 'Logistics / organisation' },
      { slug: 'suggestion', name: 'Suggestion' },
    ],
  },
  {
    slug: 'maintenance',
    name: 'Campus maintenance (outside hostels)',
    department: 'estate',
    description:
      'Broken or faulty infrastructure OUTSIDE the hostels: classrooms, lecture theatres, labs, library, admin block, cafeteria building, campus roads and grounds. Covers electricity, lights, fans, AC, plumbing, water coolers and water supply, doors, windows, furniture, lifts, projectors and classroom equipment. Anything inside a hostel is Hostel. NOT Wi-Fi/computers (Wi-Fi & IT).',
    requiresLocation: true,
    subcategories: [
      { slug: 'electrical', name: 'Electricity / lights / fans' },
      { slug: 'ac', name: 'Air conditioning' },
      { slug: 'plumbing', name: 'Plumbing / water leak' },
      { slug: 'water-supply', name: 'Water supply / drinking water' },
      { slug: 'furniture', name: 'Furniture / doors / windows' },
      { slug: 'classroom-equipment', name: 'Projector / classroom equipment' },
      { slug: 'lift', name: 'Lift' },
      { slug: 'other', name: 'Other repair' },
    ],
  },
  {
    slug: 'housekeeping',
    name: 'Campus cleanliness (outside hostels)',
    department: 'estate',
    description:
      'Dirty washrooms, garbage, pests or stray animals in common areas OUTSIDE the hostels and food areas: academic block, lecture theatres, library, roads, grounds. Hostel cleanliness is Hostel; anything in a kitchen, mess or canteen is Cafeteria & food.',
    requiresLocation: true,
    subcategories: [
      { slug: 'washrooms', name: 'Washrooms' },
      { slug: 'garbage', name: 'Garbage / waste' },
      { slug: 'pests', name: 'Pests / mosquitoes' },
      { slug: 'common-areas', name: 'Common areas' },
      { slug: 'animals', name: 'Stray animals' },
    ],
  },
  {
    slug: 'security',
    name: 'Safety & security',
    department: 'security',
    description:
      'Theft, lost and found, suspicious people, unsafe areas (dark paths, broken boundary walls), gate and entry problems, vehicles and parking, fire safety. Harassment or threats against a person go to Grievance instead.',
    requiresLocation: true,
    subcategories: [
      { slug: 'theft', name: 'Theft / lost & found' },
      { slug: 'unsafe-area', name: 'Unsafe area / lighting' },
      { slug: 'entry', name: 'Gate / entry' },
      { slug: 'parking', name: 'Vehicles / parking' },
      { slug: 'fire', name: 'Fire safety' },
    ],
  },
  {
    slug: 'health',
    name: 'Health & medical',
    department: 'health',
    description:
      'Medical centre availability, medicines, ambulance, doctor timings, first aid. Requests for counselling or mental-health support also belong here unless they involve harassment or self-harm.',
    requiresLocation: false,
    subcategories: [
      { slug: 'medical-centre', name: 'Medical centre / doctor' },
      { slug: 'medicines', name: 'Medicines / first aid' },
      { slug: 'mental-health', name: 'Counselling / mental health' },
    ],
  },
  {
    slug: SENSITIVE_CATEGORY_SLUG,
    name: 'Grievance / harassment / ragging',
    department: 'grievance',
    description:
      'Ragging, harassment (including sexual harassment), bullying, threats, discrimination, abuse of power by staff or students, self-harm, or anything a student wants handled confidentially by the grievance committee.',
    requiresLocation: false,
    subcategories: [
      { slug: 'ragging', name: 'Ragging' },
      { slug: 'harassment', name: 'Harassment' },
      { slug: 'bullying', name: 'Bullying / threats' },
      { slug: 'discrimination', name: 'Discrimination' },
      { slug: 'other', name: 'Other grievance' },
    ],
  },
  {
    slug: 'other',
    name: 'Other',
    department: 'student-affairs',
    description:
      'Anything that clearly does not fit another category: transport, general suggestions, student-body matters. It goes to the Student Body Government, which reports to the Dean of Students.',
    requiresLocation: false,
    subcategories: [
      { slug: 'suggestion', name: 'Suggestion' },
      { slug: 'transport', name: 'Transport' },
      { slug: 'general', name: 'General' },
    ],
  },
];

// TODO(campus): replace with the real building names students use (the SBG site lists none).
export const locationSeeds: LocationSeed[] = [
  { slug: 'hostel-a', name: 'Hostel A', aliases: ['H-A', 'hostel block a', 'a block hostel'] },
  { slug: 'hostel-b', name: 'Hostel B', aliases: ['H-B', 'hostel block b', 'b block hostel'] },
  { slug: 'hostel-c', name: 'Hostel C', aliases: ['H-C', 'hostel block c'] },
  { slug: 'girls-hostel', name: "Girls' Hostel", aliases: ['GH', 'ladies hostel', 'women hostel'] },
  { slug: 'mess', name: 'Mess', aliases: ['dining hall', 'hostel mess'] },
  { slug: 'cafeteria', name: 'Main Cafeteria', aliases: ['cafe', 'canteen', 'food court'] },
  { slug: 'library', name: 'Library', aliases: ['resource centre', 'RC', 'reading room'] },
  { slug: 'lecture-theatre', name: 'Lecture Theatre Complex', aliases: ['LT', 'LT complex', 'lecture hall'] },
  { slug: 'academic-block', name: 'Academic Block', aliases: ['classroom block', 'CEP', 'faculty block'] },
  { slug: 'lab-block', name: 'Lab Block', aliases: ['labs', 'computer lab', 'lab building'] },
  { slug: 'admin-block', name: 'Admin Block', aliases: ['administration', 'accounts office', 'registrar office'] },
  { slug: 'sports-complex', name: 'Sports Complex', aliases: ['ground', 'court', 'gym', 'sports ground', 'SAC'] },
  { slug: 'medical-centre', name: 'Medical Centre', aliases: ['health centre', 'dispensary', 'infirmary'] },
  { slug: 'main-gate', name: 'Main Gate', aliases: ['gate', 'entrance', 'security gate'] },
  { slug: 'parking', name: 'Parking', aliases: ['parking lot', 'bike parking'] },
  { slug: 'campus-roads', name: 'Campus roads & paths', aliases: ['road', 'pathway', 'walkway'] },
  // Picked by students when their place isn't listed. Never offered to the classifier.
  { slug: OTHER_LOCATION_SLUG, name: 'Somewhere else (describe below)', aliases: [] },
];
