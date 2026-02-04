const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const DEFAULT_COUNT = 1000;
const DEFAULT_BATCH = 100;

const readAppConfig = () => {
  try {
    const appJsonPath = path.join(__dirname, '..', 'app.json');
    const raw = fs.readFileSync(appJsonPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed?.expo?.extra?.supabase ?? {};
  } catch (error) {
    return {};
  }
};

const supabaseConfig = readAppConfig();
const SUPABASE_URL = process.env.SUPABASE_URL || supabaseConfig.url;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || supabaseConfig.anonKey;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const cities = [
  { name: 'İstanbul', districts: ['Kadıköy', 'Beşiktaş', 'Şişli', 'Üsküdar', 'Ataşehir'] },
  { name: 'Ankara', districts: ['Çankaya', 'Keçiören', 'Mamak', 'Yenimahalle'] },
  { name: 'İzmir', districts: ['Konak', 'Karşıyaka', 'Bornova', 'Buca'] },
];

const imageUrls = [
  'https://picsum.photos/seed/kankapayi1/800/600',
  'https://picsum.photos/seed/kankapayi2/800/600',
  'https://picsum.photos/seed/kankapayi3/800/600',
];

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const randomCoordinates = (cityName) => {
  if (cityName === 'İstanbul') {
    return { latitude: 41.0 + Math.random() * 0.2, longitude: 28.8 + Math.random() * 0.4 };
  }
  if (cityName === 'Ankara') {
    return { latitude: 39.8 + Math.random() * 0.2, longitude: 32.6 + Math.random() * 0.3 };
  }
  return { latitude: 38.3 + Math.random() * 0.2, longitude: 27.0 + Math.random() * 0.3 };
};

const buildListing = (i) => {
  const city = cities[i % cities.length];
  const district = city.districts[i % city.districts.length];
  const coords = randomCoordinates(city.name);
  return {
    title: `Test İlan ${i + 1}`,
    description: 'Performans testi için oluşturulmuş ilan.',
    price: randomInt(4000, 20000),
    location: district,
    city: city.name,
    coordinates: coords,
    images: imageUrls,
    created_at: Date.now() - randomInt(0, 1000 * 60 * 60 * 24 * 30),
    expires_at: Date.now() + randomInt(0, 1000 * 60 * 60 * 24 * 30),
    is_active: true,
    owner_id: `seed_owner_${i % 10}`,
    owner_name: `Seed User ${i % 10}`,
    owner_phone: '05000000000',
    owner_email: 'seed@example.com',
    owner_avatar: '',
    features: ['Wifi', 'Eşyalı', 'Doğalgaz'],
    house_rules: [],
  };
};

const run = async () => {
  const count = parseInt(process.env.SEED_COUNT || `${DEFAULT_COUNT}`, 10);
  const batchSize = parseInt(process.env.SEED_BATCH || `${DEFAULT_BATCH}`, 10);

  console.log(`Seeding ${count} listings in batches of ${batchSize}...`);

  for (let i = 0; i < count; i += batchSize) {
    const batch = Array.from({ length: Math.min(batchSize, count - i) }, (_, idx) =>
      buildListing(i + idx)
    );

    const { error } = await supabase.from('listings').insert(batch);
    if (error) {
      console.error('Seed error:', error);
      process.exit(1);
    }

    console.log(`Inserted ${Math.min(i + batchSize, count)}/${count}`);
  }

  console.log('Seed complete.');
};

run().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
