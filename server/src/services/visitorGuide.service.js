const { VisitorGuideItem } = require('../models');

/**
 * Curated Nashik & Trimbakeshwar Simhastha Kumbh Mela guide records.
 * Automatically populated once when the collection is empty; Admins & SuperAdmins
 * can add, edit, or delete entries dynamically from the dashboard.
 */
const DEFAULT_GUIDE_ITEMS = [
  // --- HOTELS & DHARAMSHALAS (Panchvati, Trimbak, Tapovan, Nashik) ---
  {
    category: 'hotel',
    title: 'Panchavati Bhakta Niwas',
    area: 'panchvati',
    subtitle: 'Pilgrim Trust Rooms & Family Dormitories',
    description: 'Clean budget accommodation within walking distance of Ramkund and Kalaram Mandir.',
    address: 'Near Kalaram Temple East Gate, Panchvati, Nashik',
    latitude: 20.0018,
    longitude: 73.7949,
    contactPhone: '0253-2512233',
    priceRange: '₹600 – ₹1,400 / night',
    timings: '24-Hour Check-in Desk',
    isHighlight: true,
  },
  {
    category: 'hotel',
    title: 'Hotel Panchavati Yatri',
    area: 'panchvati',
    subtitle: 'Family Hotel & Vegetarian Dining',
    description: 'AC and Non-AC family rooms near Panchvati Karanja with easy auto and bus access.',
    address: '430 Vakil Wadi, Panchvati Karanja, Nashik',
    latitude: 19.9997,
    longitude: 73.7885,
    contactPhone: '0253-2571011',
    priceRange: '₹1,800 – ₹3,500 / night',
    timings: 'Check-in 12:00 PM',
  },
  {
    category: 'hotel',
    title: 'Shri Kalaram Sansthan Dharamshala',
    area: 'ramkund',
    subtitle: 'Temple Trust Pilgrim Rest House',
    description: 'Traditional pilgrim stay ideal for senior citizens and families visiting Ramkund ghats.',
    address: 'Kalaram Mandir Road, Panchvati, Nashik',
    latitude: 20.0024,
    longitude: 73.7955,
    priceRange: '₹300 – ₹800 / night',
    timings: '6:00 AM – 10:00 PM Allotment',
  },
  {
    category: 'hotel',
    title: 'Gajanan Maharaj Sansthan Bhakt Niwas',
    area: 'trimbak',
    subtitle: 'Sansthan Pilgrim Accommodation',
    description: 'Well-maintained family rooms and group halls close to Shri Trimbakeshwar Jyotirlinga.',
    address: 'Near Kushavarta Tirtha, Trimbakeshwar',
    latitude: 19.9336,
    longitude: 73.5318,
    contactPhone: '02594-233144',
    priceRange: '₹500 – ₹1,200 / night',
    timings: '24-Hour Counter',
    isHighlight: true,
  },
  {
    category: 'hotel',
    title: 'Hotel Krushna Inn & Pilgrim Lodge',
    area: 'trimbak',
    subtitle: 'Mid-Range Family Stay',
    description: 'Comfortable rooms with hot water and parking, 400m from Trimbak ST Bus Stand.',
    address: 'Trimbak Main Road, Near Bus Stand, Trimbakeshwar',
    latitude: 19.9325,
    longitude: 73.5335,
    priceRange: '₹1,500 – ₹2,800 / night',
    timings: '24 Hours Open',
  },
  {
    category: 'hotel',
    title: 'Tapovan Sadhugram Pilgrim Holding Lodge',
    area: 'tapovan',
    subtitle: 'Mela Zone Transit Stay & Locker Facility',
    description: 'Designated Kumbh Mela holding lodge with drinking water, medical desk, and cloakroom.',
    address: 'Tapovan Link Road, Nashik East',
    latitude: 19.9963,
    longitude: 73.8124,
    priceRange: '₹200 – ₹700 / bed',
    timings: '24 Hours Open',
  },

  // --- TEMPLES & SACRED GHATS (With GPS coordinates for Map & Navigation) ---
  {
    category: 'temple',
    title: 'Shri Kalaram Mandir',
    area: 'panchvati',
    subtitle: 'Historic Black-Stone Lord Rama Temple',
    description: 'One of the holiest shrines in Panchvati, built in 1792 along the Godavari heritage corridor.',
    address: 'Panchvati, Nashik 422003',
    latitude: 20.0021,
    longitude: 73.7951,
    timings: '5:00 AM – 10:00 PM',
    isHighlight: true,
  },
  {
    category: 'temple',
    title: 'Ramkund Sacred Ghat',
    area: 'ramkund',
    subtitle: 'Main Holy Bathing Ghat & Godavari Aarti',
    description: 'Principal sacred bathing ghat of Nashik Simhastha Kumbh Mela; evening Maha Aarti at 7:00 PM.',
    address: 'Godavari River Bank, Panchvati, Nashik',
    latitude: 20.0067,
    longitude: 73.7921,
    timings: 'Open 24 Hours (Aarti 7:00 PM)',
    isHighlight: true,
  },
  {
    category: 'temple',
    title: 'Sita Gufaa & Kapaleshwar Mandir',
    area: 'panchvati',
    subtitle: 'Sacred Cave & Ancient Shiva Temple',
    description: 'Sacred cave associated with Mata Sita near five ancient Banyan trees (Panchvati).',
    address: 'Near Kalaram Mandir West Gate, Panchvati',
    latitude: 20.0017,
    longitude: 73.7945,
    timings: '6:00 AM – 9:00 PM',
  },
  {
    category: 'temple',
    title: 'Shri Trimbakeshwar Jyotirlinga Mandir',
    area: 'trimbak',
    subtitle: 'One of the 12 Sacred Jyotirlingas',
    description: 'Origin shrine of the sacred Godavari river and central Shaivite Akhada bathing site for Kumbh Mela.',
    address: 'Trimbakeshwar, Dist. Nashik 422212',
    latitude: 19.9322,
    longitude: 73.5295,
    timings: '5:30 AM – 9:00 PM',
    isHighlight: true,
  },
  {
    category: 'temple',
    title: 'Kushavarta Tirtha (Sacred Kund)',
    area: 'trimbak',
    subtitle: 'Trimbakeshwar Main Snan Kund',
    description: 'Sacred stepped stone reservoir at Trimbakeshwar where saints and pilgrims perform holy Snan.',
    address: '200m from Trimbakeshwar Temple, Trimbak',
    latitude: 19.9311,
    longitude: 73.5313,
    timings: '5:00 AM – 9:30 PM',
  },
  {
    category: 'temple',
    title: 'Tapovan & Parnakuti Temple',
    area: 'tapovan',
    subtitle: 'Godavari–Kapila Confluence Shrine',
    description: 'Serene spiritual complex marking the confluence of Godavari and Kapila rivers.',
    address: 'Tapovan, Nashik',
    latitude: 19.9958,
    longitude: 73.8118,
    timings: '5:30 AM – 9:00 PM',
  },
  {
    category: 'temple',
    title: 'Muktidham Marble Temple',
    area: 'nashik_road',
    subtitle: '12 Jyotirlingas & Gita Hall',
    description: 'Renowned white Makrana marble temple featuring replicas of 12 Jyotirlingas near Nashik Road.',
    address: 'Gayatri Nagar, Nashik Road',
    latitude: 19.9516,
    longitude: 73.8351,
    timings: '5:00 AM – 9:00 PM',
  },

  // --- IMPORTANT KUMBH MELA DATES & PARVANI ---
  {
    category: 'event',
    title: 'Simhastha Dwajarohan (Flag Hoisting Ceremony)',
    area: 'ramkund',
    subtitle: 'Official Inauguration Ritual at Ramkund & Trimbakeshwar',
    description: 'Sacred flag-hoisting ceremony marking the formal commencement of Nashik–Trimbakeshwar Simhastha Kumbh Mela 2027–28.',
    eventDate: '31 Oct 2026 / Inaugural Phase',
    timings: 'Morning Muhurat (6:30 AM)',
    isHighlight: true,
  },
  {
    category: 'event',
    title: 'First Major Parvani / Amrit Snan (Shahi Snan I)',
    area: 'ramkund',
    subtitle: 'Shravan Amavasya & Akhada Royal Procession',
    description: 'First royal Akhada bathing procession at Ramkund & Kushavarta Kund. Arrive at holding camps 4 hours prior.',
    eventDate: 'August 2027 (Shravan Amavasya — Official Schedule)',
    timings: '4:00 AM – 2:00 PM',
    isHighlight: true,
  },
  {
    category: 'event',
    title: 'Second Major Parvani / Shahi Snan II',
    area: 'trimbak',
    subtitle: 'Bhadrapada Shukla / Rishi Panchami Parvani',
    description: 'Grand sacred bathing day across Ramkund and Trimbakeshwar ghats. Dedicated pilgrim shuttle buses operate 24x7.',
    eventDate: 'September 2027 (Bhadrapada Parvani)',
    timings: '3:30 AM – 4:00 PM',
    isHighlight: true,
  },
  {
    category: 'event',
    title: 'Third Major Parvani / Shahi Snan III',
    area: 'panchvati',
    subtitle: 'Ashwin / Main Simhastha Parvani Bath',
    description: 'Final principal royal bathing day of the Simhastha season. Strict one-way pedestrian corridors active near ghats.',
    eventDate: 'September–October 2027 (Main Parvani)',
    timings: '4:00 AM – 5:00 PM',
    isHighlight: true,
  },
  {
    category: 'event',
    title: 'Kartik Purnima & Dev Deepavali Maha Aarti',
    area: 'ramkund',
    subtitle: 'Thousand-Lamp Godavari Aarti Festival',
    description: 'Sacred evening Deepotsav and collective Godavari Aarti across all ghats from Ramkund to Tapovan.',
    eventDate: 'November 2027 (Kartik Purnima)',
    timings: '5:30 PM – 9:30 PM',
  },

  // --- CITILINC BUS & TRANSPORT GUIDE ---
  {
    category: 'transport',
    title: 'Citilinc Route 101 — CBS to Panchvati & Tapovan',
    area: 'panchvati',
    subtitle: 'Frequent Urban Pilgrim Loop',
    description: 'Fastest city bus linking Central Bus Stand (CBS) directly to Panchvati Karanja, Nimani, and Tapovan.',
    address: 'CBS Platform 1 → Nimani Stand → Tapovan',
    latitude: 19.9977,
    longitude: 73.7848,
    routeNumber: 'Bus 101 / 102',
    stopsSummary: 'CBS • Shalimar • Panchvati Karanja • Nimani • Ramkund Approach • Tapovan',
    timings: 'Every 10 mins (5:30 AM – 11:00 PM)',
    isHighlight: true,
  },
  {
    category: 'transport',
    title: 'Citilinc Route 202 — Nashik Road Railway Station Shuttle',
    area: 'nashik_road',
    subtitle: 'Direct Train-to-Ghat Pilgrim Express',
    description: 'High-frequency low-floor Citilinc buses connecting Nashik Road station pilgrims to Dwarka and Panchvati.',
    address: 'Nashik Road Railway Station Bus Bay',
    latitude: 19.9478,
    longitude: 73.8421,
    routeNumber: 'Bus 202 / 205',
    stopsSummary: 'Nashik Rd Station • Bytco Point • Dwarka Circle • CBS • Nimani Stand',
    timings: 'Every 8–10 mins (24x7 on Parvani)',
    isHighlight: true,
  },
  {
    category: 'transport',
    title: 'Citilinc Route 305 — Nashik CBS to Trimbakeshwar',
    area: 'trimbak',
    subtitle: 'Direct Jyotirlinga Shuttle Service',
    description: 'Direct AC/Non-AC Citilinc & MSRTC shuttles from CBS / Mela Stand to Trimbakeshwar Outer Bus Terminal.',
    address: 'CBS Trimbak Bay / Trimbakeshwar Bus Stand',
    latitude: 19.9333,
    longitude: 73.5338,
    routeNumber: 'Bus 305 / 307',
    stopsSummary: 'CBS • Golf Club • Satpur MIDC • Anjaneri • Trimbakeshwar Stand',
    timings: 'Every 15 mins (5:00 AM – 10:30 PM)',
    isHighlight: true,
  },
  {
    category: 'transport',
    title: 'Nimani Bus Stand (Panchvati Hub)',
    area: 'panchvati',
    subtitle: 'Main Boarding Point for Panchvati & Ramkund',
    description: 'Nearest bus hub to Ramkund (600m walk) and Kalaram Mandir (500m walk). Auto & e-rickshaw stand available.',
    address: 'Nimani Stand, Panchvati, Nashik',
    latitude: 20.0085,
    longitude: 73.7942,
    routeNumber: 'All Panchvati Routes',
    stopsSummary: 'Walkable to Ramkund, Kalaram Mandir, Sita Gufaa & Kapaleshwar',
    timings: '24 Hours Operational',
  },
  {
    category: 'transport',
    title: 'Nashik Mahamarg / Thakkar Bazar Intercity Stand',
    area: 'nashik_city',
    subtitle: 'Outstation MSRTC Buses (Mumbai, Pune, Shirdi)',
    description: 'Central intercity terminus for buses from Pune, Mumbai, Chhatrapati Sambhajinagar, Shirdi, and Dhule.',
    address: 'Old Agra Road, CBS Area, Nashik',
    latitude: 19.9942,
    longitude: 73.7819,
    routeNumber: 'MSRTC Intercity',
    stopsSummary: 'Mumbai • Pune • Shirdi • Trimbak Link • City Shuttle Transfer',
    timings: '24 Hours Operational',
  },

  // --- HELPFUL PILGRIM FACILITIES & HELPLINES ---
  {
    category: 'facility',
    title: 'Ramkund Annakshetra & Drinking Water Kendra',
    area: 'ramkund',
    subtitle: 'Free Pilgrim Prasad Meal & Filtered Water',
    description: 'Clean drinking water taps, shaded rest pavilion, and free meal distribution near Ramkund approach.',
    address: 'Ramkund East Pavilion, Panchvati',
    latitude: 20.0061,
    longitude: 73.7918,
    timings: '7:00 AM – 10:00 PM',
  },
  {
    category: 'facility',
    title: '24x7 Kumbh Medical Camp & Ambulance Desk',
    area: 'panchvati',
    subtitle: 'Emergency Medical Aid & Wheelchairs',
    description: 'On-duty doctors, first aid, ORS hydration packets, and wheelchair assistance for senior citizens.',
    address: 'Panchvati Holding Area / Police Chowki',
    latitude: 20.0038,
    longitude: 73.7931,
    contactPhone: '108',
    timings: '24x7 Emergency Service',
    isHighlight: true,
  },
  {
    category: 'facility',
    title: 'Trimbakeshwar Pilgrim Aid, Cloakroom & Lost Booth',
    area: 'trimbak',
    subtitle: 'Luggage Deposit, Shoe Stand & Help Desk',
    description: 'Safe luggage cloakroom, drinking water, and lost-person assistance counter outside main temple.',
    address: 'Trimbakeshwar East Entrance Plaza',
    latitude: 19.9324,
    longitude: 73.5322,
    contactPhone: '112',
    timings: '5:00 AM – 10:00 PM',
  },
];

let seedAttempted = false;

async function ensureDefaultGuideData() {
  if (seedAttempted) return;
  const count = await VisitorGuideItem.countDocuments();
  if (count === 0) {
    await VisitorGuideItem.insertMany(DEFAULT_GUIDE_ITEMS);
  }
  seedAttempted = true;
}

async function listGuideItems({ category, area, search } = {}) {
  await ensureDefaultGuideData();

  const filter = { isActive: true };
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (area && area !== 'all') {
    filter.area = { $in: [area, 'all'] };
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { subtitle: regex },
      { description: regex },
      { address: regex },
      { routeNumber: regex },
      { stopsSummary: regex },
    ];
  }

  return VisitorGuideItem.find(filter)
    .sort({ isHighlight: -1, createdAt: -1 })
    .lean();
}

async function createGuideItem(payload, actor) {
  const item = await VisitorGuideItem.create({
    ...payload,
    createdBy: actor?.id || null,
  });
  return item;
}

async function updateGuideItem(id, payload) {
  const updated = await VisitorGuideItem.findByIdAndUpdate(
    id,
    { $set: payload },
    { new: true, runValidators: true }
  );
  if (!updated) {
    const err = new Error('Guide entry not found');
    err.statusCode = 404;
    throw err;
  }
  return updated;
}

async function deleteGuideItem(id) {
  const deleted = await VisitorGuideItem.findByIdAndDelete(id);
  if (!deleted) {
    const err = new Error('Guide entry not found');
    err.statusCode = 404;
    throw err;
  }
  return deleted;
}

module.exports = {
  listGuideItems,
  createGuideItem,
  updateGuideItem,
  deleteGuideItem,
};
