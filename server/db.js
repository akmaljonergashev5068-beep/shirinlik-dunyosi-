const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = path.join(__dirname, 'shirinlik.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    subtitle TEXT,
    description TEXT NOT NULL,
    category_slug TEXT NOT NULL,
    price INTEGER NOT NULL,
    discount_percent INTEGER DEFAULT 0,
    image TEXT NOT NULL,
    badge TEXT,
    weight_options TEXT NOT NULL,
    rating REAL DEFAULT 4.9,
    reviews_count INTEGER DEFAULT 24,
    is_featured INTEGER DEFAULT 0,
    in_stock INTEGER DEFAULT 1,
    prep_minutes INTEGER DEFAULT 45,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS promos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    discount_type TEXT NOT NULL CHECK(discount_type IN ('percent', 'fixed')),
    discount_value INTEGER NOT NULL,
    min_order INTEGER DEFAULT 0,
    active INTEGER DEFAULT 1,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS branches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    district TEXT NOT NULL,
    hours TEXT NOT NULL,
    phone TEXT NOT NULL,
    pickup_minutes INTEGER DEFAULT 25
  );

  CREATE TABLE IF NOT EXISTS store_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    shop_name TEXT NOT NULL,
    creator_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    location_text TEXT NOT NULL,
    location_url TEXT NOT NULL,
    telegram TEXT NOT NULL,
    instagram TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    fulfillment_type TEXT NOT NULL CHECK(fulfillment_type IN ('delivery', 'pickup')),
    delivery_address TEXT,
    delivery_note TEXT,
    branch_id INTEGER,
    scheduled_time TEXT DEFAULT 'Tez orada',
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'pending',
    payment_ref TEXT,
    subtotal INTEGER NOT NULL,
    discount_amount INTEGER DEFAULT 0,
    delivery_fee INTEGER DEFAULT 0,
    total INTEGER NOT NULL,
    promo_code TEXT,
    status TEXT NOT NULL DEFAULT 'received',
    items_json TEXT NOT NULL,
    status_history_json TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
`);

function seedDatabase() {
  const catCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (catCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (slug, name, description, sort_order) VALUES (?, ?, ?, ?)'
    );
    insertCat.run('tortlar', 'Artizan Tortlar', 'Maxsus marosimlar va bayramlar uchun qo‘lda tayyorlangan tortlar', 1);
    insertCat.run('makaronlar', 'Makaron va Tartlar', 'Fransuz texnologiyasidagi nozik shirinliklar', 2);
    insertCat.run('shokolad', 'Belgiya Shokoladi', 'Tabiiy kakao moyidan tayyorlangan tryufel va pralinelar', 3);
    insertCat.run('pishiriqlar', 'Ertalabki Pishiriqlar', 'Sariyog‘li kruassan va qatlamali shirinliklar', 4);
  }

  const promoCount = db.prepare('SELECT COUNT(*) AS count FROM promos').get().count;
  if (promoCount === 0) {
    const insertPromo = db.prepare(`
      INSERT INTO promos (code, title, description, discount_type, discount_value, min_order, active, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPromo.run(
      'SHIRIN15',
      '15% Qishki Bayram Chegirmasi',
      '150 000 so‘mdan yuqori barcha buyurtmalarga 15% chegirma',
      'percent',
      15,
      150000,
      1,
      '2026-12-31'
    );
    insertPromo.run(
      'YANGI25',
      '25 000 so‘m Xush Kelibsiz Bonusi',
      'Birinchi onlayn buyurtma uchun darhol 25 000 so‘m chegirma',
      'fixed',
      25000,
      100000,
      1,
      '2026-12-31'
    );
    insertPromo.run(
      'VIP20',
      '20% Katta Tortlar Aksiyasi',
      '350 000 so‘mdan yuqori buyurtmalarga 20% maxsus chegirma',
      'percent',
      20,
      350000,
      1,
      '2026-12-25'
    );
  }

  const branchCount = db.prepare('SELECT COUNT(*) AS count FROM branches').get().count;
  if (branchCount === 0) {
    const insertBranch = db.prepare(`
      INSERT INTO branches (name, address, district, hours, phone, pickup_minutes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertBranch.run(
      'Shirinlik Dunyosi — Asosiy Do‘kon',
      'Sultom Orifiy mosque',
      'Farg‘ona, Marg‘ilon',
      '08:00 – 23:00',
      '+998 33 234 09 09',
      20
    );
  }

  const settingsCount = db.prepare('SELECT COUNT(*) AS count FROM store_settings').get().count;
  if (settingsCount === 0) {
    db.prepare(`
      INSERT INTO store_settings (
        id, shop_name, creator_name, phone, location_text, location_url, telegram, instagram
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Shirinlik Dunyosi',
      'Akmaljon Ergashev',
      '+998 33 234 09 09',
      'Sultom Orifiy mosque',
      'https://maps.app.goo.gl/B5fZzFt4FTji8spe8',
      'https://t.me/onlayn011',
      'https://www.instagram.com/_akmaljon__02?cnvx=d3JkaHVvNHNnbDdu'
    );
  }

  // Clean slate: orders start empty until real customers place orders
}

seedDatabase();

module.exports = { db };
