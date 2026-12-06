const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const { db } = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadsDir));

const STATUS_LABELS = {
  received: 'Buyurtma qabul qilindi',
  preparing: 'Masalliqlar tayyorlanmoqda',
  baking_decorating: 'Pishirilmoqda va bezatilmoqda',
  ready: 'Qadoqlandi va topshirishga tayyor',
  out_for_delivery: 'Kuryer yo‘lga chiqdi',
  completed: 'Mijozga muvaffaqiyatli topshirildi',
  cancelled: 'Buyurtma bekor qilindi',
};

function parseProduct(row) {
  return {
    ...row,
    weight_options: JSON.parse(row.weight_options || '[]'),
    is_featured: Boolean(row.is_featured),
    in_stock: Boolean(row.in_stock),
    final_price: Math.round(row.price * (1 - (row.discount_percent || 0) / 100)),
  };
}

function parseOrder(row) {
  let branch = null;
  if (row.branch_id) {
    branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(row.branch_id) || null;
  }
  return {
    ...row,
    items: JSON.parse(row.items_json || '[]'),
    status_history: JSON.parse(row.status_history_json || '[]'),
    branch,
  };
}

function getCurrentTimeHHMM() {
  const now = new Date();
  return now.toTimeString().slice(0, 5);
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'Shirinlik Dunyosi API', time: new Date().toISOString() });
});

app.get('/api/catalog', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all();
  const products = db
    .prepare('SELECT * FROM products ORDER BY is_featured DESC, id ASC')
    .all()
    .map(parseProduct);
  const promos = db.prepare('SELECT * FROM promos WHERE active = 1 ORDER BY id ASC').all();
  const branches = db.prepare('SELECT * FROM branches ORDER BY id ASC').all();
  const settings = db.prepare('SELECT * FROM store_settings WHERE id = 1').get();

  res.json({ categories, products, promos, branches, settings });
});

app.post('/api/promos/validate', (req, res) => {
  const { code, subtotal } = req.body || {};
  if (!code || typeof code !== 'string') {
    return res.status(400).json({ valid: false, message: 'Promo kodni kiriting' });
  }
  const normalized = code.trim().toUpperCase();
  const promo = db.prepare('SELECT * FROM promos WHERE UPPER(code) = ? AND active = 1').get(normalized);
  if (!promo) {
    return res.status(404).json({ valid: false, message: 'Bunday faol promo kod topilmadi' });
  }
  const orderSubtotal = Number(subtotal) || 0;
  if (orderSubtotal < promo.min_order) {
    return res.status(400).json({
      valid: false,
      message: `Ushbu kod kamida ${promo.min_order.toLocaleString('ru-RU')} so‘mlik buyurtmalar uchun amal qiladi`,
    });
  }

  const discountAmount =
    promo.discount_type === 'percent'
      ? Math.round((orderSubtotal * promo.discount_value) / 100)
      : Math.min(orderSubtotal, promo.discount_value);

  res.json({
    valid: true,
    promo,
    discountAmount,
    message: `${promo.code} qo‘llandi!`,
  });
});

app.post('/api/orders', (req, res) => {
  const {
    customer_name,
    customer_phone,
    fulfillment_type,
    delivery_address,
    delivery_note,
    branch_id,
    scheduled_time,
    payment_method,
    promo_code,
    items,
  } = req.body || {};

  if (!customer_name || !customer_phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Mijoz ma’lumotlari va savat bo‘sh bo‘lmasligi kerak' });
  }

  if (fulfillment_type === 'delivery' && !delivery_address) {
    return res.status(400).json({ error: 'Yetkazib berish manzilini kiriting' });
  }

  if (fulfillment_type === 'pickup' && !branch_id) {
    return res.status(400).json({ error: 'Olib ketish filialini tanlang' });
  }

  // Recompute prices server-side from DB
  const enrichedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId);
    if (!product) {
      return res.status(400).json({ error: `Mahsulot topilmadi (ID: ${item.productId})` });
    }
    const weightOptions = JSON.parse(product.weight_options || '[]');
    const chosenWeight =
      weightOptions.find((w) => w.label === item.weightLabel) || weightOptions[0] || { label: 'Standart', multiplier: 1 };

    const baseDiscounted = Math.round(product.price * (1 - (product.discount_percent || 0) / 100));
    const unitPrice = Math.round(baseDiscounted * (chosenWeight.multiplier || 1));
    const quantity = Math.max(1, Number(item.quantity) || 1);

    subtotal += unitPrice * quantity;
    enrichedItems.push({
      productId: product.id,
      name: product.name,
      weightLabel: chosenWeight.label,
      quantity,
      unitPrice,
      image: product.image,
      inscription: item.inscription ? String(item.inscription).slice(0, 120) : '',
    });
  }

  let discountAmount = 0;
  let appliedPromo = null;
  if (promo_code) {
    const promo = db
      .prepare('SELECT * FROM promos WHERE UPPER(code) = ? AND active = 1')
      .get(String(promo_code).trim().toUpperCase());
    if (promo && subtotal >= promo.min_order) {
      appliedPromo = promo.code;
      discountAmount =
        promo.discount_type === 'percent'
          ? Math.round((subtotal * promo.discount_value) / 100)
          : Math.min(subtotal, promo.discount_value);
    }
  }

  const deliveryFee = fulfillment_type === 'delivery' ? (subtotal - discountAmount >= 400000 ? 0 : 25000) : 0;
  const total = Math.max(0, subtotal - discountAmount + deliveryFee);

  const isOnlinePayment = ['payme', 'click', 'card'].includes(payment_method);
  const paymentStatus = isOnlinePayment ? 'paid' : 'pending';
  const paymentRef = isOnlinePayment
    ? `${String(payment_method).toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`
    : null;

  const latestRow = db.prepare('SELECT MAX(id) AS maxId FROM orders').get();
  const nextNum = 1001 + (latestRow?.maxId || 0);
  const orderCode = `SD-${nextNum}`;

  const initialHistory = [
    {
      status: 'received',
      label: STATUS_LABELS.received,
      time: getCurrentTimeHHMM(),
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO orders (
      order_code, customer_name, customer_phone, fulfillment_type, delivery_address,
      delivery_note, branch_id, scheduled_time, payment_method, payment_status,
      payment_ref, subtotal, discount_amount, delivery_fee, total, promo_code,
      status, items_json, status_history_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    orderCode,
    customer_name.trim(),
    customer_phone.trim(),
    fulfillment_type === 'pickup' ? 'pickup' : 'delivery',
    fulfillment_type === 'delivery' ? delivery_address.trim() : null,
    delivery_note ? String(delivery_note).trim() : '',
    fulfillment_type === 'pickup' ? Number(branch_id) : null,
    scheduled_time || 'Tez orada',
    payment_method || 'cash',
    paymentStatus,
    paymentRef,
    subtotal,
    discountAmount,
    deliveryFee,
    total,
    appliedPromo,
    'received',
    JSON.stringify(enrichedItems),
    JSON.stringify(initialHistory)
  );

  const created = db.prepare('SELECT * FROM orders WHERE order_code = ?').get(orderCode);
  res.status(201).json({ order: parseOrder(created) });
});

app.get('/api/orders/:code', (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(code);
  if (!row) {
    return res.status(404).json({ error: `${code} raqamli buyurtma topilmadi` });
  }
  res.json({ order: parseOrder(row) });
});

app.post('/api/orders/:code/pay', (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const { payment_method } = req.body || {};
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(code);
  if (!row) {
    return res.status(404).json({ error: 'Buyurtma topilmadi' });
  }
  const method = payment_method || 'payme';
  const paymentRef = `${String(method).toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
  db.prepare(
    "UPDATE orders SET payment_method = ?, payment_status = 'paid', payment_ref = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(method, paymentRef, row.id);

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(row.id);
  res.json({ order: parseOrder(updated) });
});

// ---------------- ADMIN ENDPOINTS ----------------

app.get('/api/admin/overview', (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(parseOrder);
  const products = db.prepare('SELECT * FROM products ORDER BY id ASC').all().map(parseProduct);
  const promos = db.prepare('SELECT * FROM promos ORDER BY id ASC').all();
  const branches = db.prepare('SELECT * FROM branches ORDER BY id ASC').all();
  const settings = db.prepare('SELECT * FROM store_settings WHERE id = 1').get();

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const activeOrders = orders.filter((o) => !['completed', 'cancelled'].includes(o.status)).length;
  const paidOrders = orders.filter((o) => o.payment_status === 'paid').length;
  const discountedProducts = products.filter((p) => p.discount_percent > 0).length;

  res.json({
    metrics: {
      totalRevenue,
      totalOrders: orders.length,
      activeOrders,
      paidOrders,
      discountedProducts,
    },
    orders,
    products,
    promos,
    branches,
    settings,
  });
});

app.post('/api/admin/upload', (req, res) => {
  const { filename, dataUrl } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ error: 'Rasm fayli topilmadi' });
  }
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ error: 'Faqat PNG, JPG yoki WEBP rasm yuklash mumkin' });
  }
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const safeBase = String(filename || 'product')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 32) || 'product';
  const outName = `${safeBase}-${Date.now()}.${ext}`;
  const outPath = path.join(uploadsDir, outName);
  fs.writeFileSync(outPath, Buffer.from(match[2], 'base64'));
  res.json({ url: `/uploads/${outName}` });
});

app.patch('/api/admin/settings', (req, res) => {
  const existing = db.prepare('SELECT * FROM store_settings WHERE id = 1').get();
  const body = req.body || {};
  const shopName = body.shop_name !== undefined ? String(body.shop_name).trim() : existing.shop_name;
  const creatorName = body.creator_name !== undefined ? String(body.creator_name).trim() : existing.creator_name;
  const phone = body.phone !== undefined ? String(body.phone).trim() : existing.phone;
  const locationText = body.location_text !== undefined ? String(body.location_text).trim() : existing.location_text;
  const locationUrl = body.location_url !== undefined ? String(body.location_url).trim() : existing.location_url;
  const telegram = body.telegram !== undefined ? String(body.telegram).trim() : existing.telegram;
  const instagram = body.instagram !== undefined ? String(body.instagram).trim() : existing.instagram;

  db.prepare(`
    UPDATE store_settings
    SET shop_name = ?, creator_name = ?, phone = ?, location_text = ?, location_url = ?,
        telegram = ?, instagram = ?, updated_at = datetime('now')
    WHERE id = 1
  `).run(shopName, creatorName, phone, locationText, locationUrl, telegram, instagram);

  const updated = db.prepare('SELECT * FROM store_settings WHERE id = 1').get();
  res.json({ settings: updated });
});

app.post('/api/admin/branches', (req, res) => {
  const { name, address, district, hours, phone, pickup_minutes } = req.body || {};
  if (!name || !address) {
    return res.status(400).json({ error: 'Filial nomi va manzili majburiy' });
  }
  const info = db
    .prepare('INSERT INTO branches (name, address, district, hours, phone, pickup_minutes) VALUES (?, ?, ?, ?, ?, ?)')
    .run(
      name.trim(),
      address.trim(),
      (district || 'Shahar markazi').trim(),
      (hours || '09:00 – 22:00').trim(),
      (phone || '+998 90 000 00 00').trim(),
      Number(pickup_minutes) || 25
    );
  const created = db.prepare('SELECT * FROM branches WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ branch: created });
});

app.patch('/api/admin/branches/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM branches WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Filial topilmadi' });
  }
  const body = req.body || {};
  db.prepare(
    'UPDATE branches SET name = ?, address = ?, district = ?, hours = ?, phone = ?, pickup_minutes = ? WHERE id = ?'
  ).run(
    body.name !== undefined ? String(body.name).trim() : existing.name,
    body.address !== undefined ? String(body.address).trim() : existing.address,
    body.district !== undefined ? String(body.district).trim() : existing.district,
    body.hours !== undefined ? String(body.hours).trim() : existing.hours,
    body.phone !== undefined ? String(body.phone).trim() : existing.phone,
    body.pickup_minutes !== undefined ? Number(body.pickup_minutes) : existing.pickup_minutes,
    id
  );
  const updated = db.prepare('SELECT * FROM branches WHERE id = ?').get(id);
  res.json({ branch: updated });
});

app.delete('/api/admin/branches/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM branches WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.patch('/api/admin/orders/:code/status', (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const { status } = req.body || {};
  if (!STATUS_LABELS[status]) {
    return res.status(400).json({ error: 'Noto‘g‘ri buyurtma holati' });
  }
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(code);
  if (!row) {
    return res.status(404).json({ error: 'Buyurtma topilmadi' });
  }

  const history = JSON.parse(row.status_history_json || '[]');
  const alreadyExists = history.some((h) => h.status === status);
  if (!alreadyExists) {
    history.push({
      status,
      label: STATUS_LABELS[status],
      time: getCurrentTimeHHMM(),
    });
  }

  const paymentStatus = status === 'completed' ? 'paid' : row.payment_status;

  db.prepare(
    "UPDATE orders SET status = ?, payment_status = ?, status_history_json = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(status, paymentStatus, JSON.stringify(history), row.id);

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(row.id);
  res.json({ order: parseOrder(updated) });
});

app.post('/api/admin/products', (req, res) => {
  const {
    name,
    subtitle,
    description,
    category_slug,
    price,
    discount_percent,
    image,
    badge,
    prep_minutes,
    weight_label,
  } = req.body || {};
  if (!name || !price || !category_slug) {
    return res.status(400).json({ error: 'Nomi, narxi va toifasi majburiy' });
  }
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
    '-' +
    Date.now().toString().slice(-4);

  const primaryWeight = weight_label?.trim() || '1 kg (Standart)';
  const weights = JSON.stringify([
    { label: primaryWeight, multiplier: 1 },
    { label: 'Katta (1.8 kg)', multiplier: 1.7 },
  ]);

  const info = db
    .prepare(
      `INSERT INTO products (
        slug, name, subtitle, description, category_slug, price, discount_percent,
        image, badge, weight_options, is_featured, in_stock, prep_minutes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)`
    )
    .run(
      slug,
      name.trim(),
      subtitle?.trim() || 'Premium artizan shirinlik',
      description?.trim() || 'Tabiiy va sarxil masalliqlardan tayyorlangan mualliflik shirinligi.',
      category_slug,
      Number(price),
      Math.min(90, Math.max(0, Number(discount_percent) || 0)),
      image || '/images/hero-cake.jpg',
      badge?.trim() || (Number(discount_percent) > 0 ? `Chegirma -${discount_percent}%` : 'Yangi'),
      weights,
      Number(prep_minutes) || 40
    );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ product: parseProduct(created) });
});

app.patch('/api/admin/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Mahsulot topilmadi' });
  }

  const name = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
  const subtitle = req.body.subtitle !== undefined ? String(req.body.subtitle).trim() : existing.subtitle;
  const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;
  const categorySlug = req.body.category_slug !== undefined ? String(req.body.category_slug) : existing.category_slug;
  const image = req.body.image !== undefined ? String(req.body.image).trim() : existing.image;
  const prepMinutes = req.body.prep_minutes !== undefined ? Number(req.body.prep_minutes) : existing.prep_minutes;
  const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
  const discountPercent =
    req.body.discount_percent !== undefined
      ? Math.min(90, Math.max(0, Number(req.body.discount_percent)))
      : existing.discount_percent;
  const inStock = req.body.in_stock !== undefined ? (req.body.in_stock ? 1 : 0) : existing.in_stock;
  const badge =
    req.body.badge !== undefined
      ? req.body.badge
      : discountPercent > 0
      ? `Chegirma -${discountPercent}%`
      : existing.badge;

  db.prepare(
    `UPDATE products
     SET name = ?, subtitle = ?, description = ?, category_slug = ?, image = ?, prep_minutes = ?,
         price = ?, discount_percent = ?, in_stock = ?, badge = ?
     WHERE id = ?`
  ).run(name, subtitle, description, categorySlug, image, prepMinutes, price, discountPercent, inStock, badge, id);

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ product: parseProduct(updated) });
});

app.delete('/api/admin/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Mahsulot topilmadi' });
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/promos', (req, res) => {
  const { code, title, description, discount_type, discount_value, min_order, expires_at } = req.body || {};
  if (!code || !title || !discount_value) {
    return res.status(400).json({ error: 'Promo kod, sarlavha va chegirma miqdori majburiy' });
  }
  try {
    const info = db
      .prepare(
        `INSERT INTO promos (code, title, description, discount_type, discount_value, min_order, active, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .run(
        code.trim().toUpperCase(),
        title.trim(),
        description?.trim() || title.trim(),
        discount_type === 'fixed' ? 'fixed' : 'percent',
        Number(discount_value),
        Number(min_order) || 0,
        expires_at || '2026-12-31'
      );
    const created = db.prepare('SELECT * FROM promos WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ promo: created });
  } catch (err) {
    res.status(400).json({ error: 'Ushbu promo kod allaqachon mavjud' });
  }
});

app.patch('/api/admin/promos/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM promos WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Promo kod topilmadi' });
  }
  const active = req.body.active !== undefined ? (req.body.active ? 1 : 0) : existing.active ? 0 : 1;
  db.prepare('UPDATE promos SET active = ? WHERE id = ?').run(active, id);
  const updated = db.prepare('SELECT * FROM promos WHERE id = ?').get(id);
  res.json({ promo: updated });
});

// Serve built static frontend in production
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Shirinlik Dunyosi API http://localhost:${PORT} da ishlamoqda`);
});
