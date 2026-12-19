require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query, pool } = require('../config/db');

async function upsertUser({ username, password, fullName, role }) {
  const { rows } = await query('SELECT id FROM users WHERE username = $1', [username]);
  if (rows.length) return;
  const hash = bcrypt.hashSync(password, 10);
  await query('INSERT INTO users (username, password_hash, full_name, role) VALUES ($1, $2, $3, $4)', [
    username,
    hash,
    fullName,
    role,
  ]);
  console.log(`Created ${role} user "${username}".`);
}

async function upsertCategory(name) {
  await query('INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [name]);
  const { rows } = await query('SELECT id FROM categories WHERE name = $1', [name]);
  return rows[0].id;
}

async function upsertProduct(p) {
  const { rows } = await query('SELECT id FROM products WHERE name = $1', [p.name]);
  if (rows.length) {
    await query(
      `UPDATE products
       SET barcode = $1, category_id = $2, unit = $3, cost_price = $4,
           selling_price = $5, stock_quantity = $6, reorder_level = $7,
           active = TRUE, updated_at = NOW()
       WHERE id = $8`,
      [p.barcode, p.category_id, p.unit, p.cost_price, p.selling_price, p.stock_quantity, p.reorder_level, rows[0].id]
    );
    return;
  }
  await query(
    `INSERT INTO products (name, barcode, category_id, unit, cost_price, selling_price, stock_quantity, reorder_level)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [p.name, p.barcode, p.category_id, p.unit, p.cost_price, p.selling_price, p.stock_quantity, p.reorder_level]
  );
}

async function main() {
  await upsertUser({
    username: 'admin',
    password: process.env.SEED_ADMIN_PASSWORD || 'admin123',
    fullName: 'Store Owner',
    role: 'admin',
  });
  await upsertUser({
    username: 'cashier1',
    password: process.env.SEED_CASHIER_PASSWORD || 'cashier123',
    fullName: 'Juana Cruz',
    role: 'sales_rep',
  });

  await query('UPDATE products SET active = FALSE');

  const burgers = await upsertCategory('Burgers');
  const chicken = await upsertCategory('Chicken');
  const sides = await upsertCategory('Sides');
  const beverages = await upsertCategory('Drinks');
  const desserts = await upsertCategory('Desserts');

  await upsertProduct({ name: 'Big Mac', barcode: 'MCD1001', category_id: burgers, unit: 'meal', cost_price: 95, selling_price: 180, stock_quantity: 100, reorder_level: 20 });
  await upsertProduct({ name: 'Cheeseburger', barcode: 'MCD1002', category_id: burgers, unit: 'pc', cost_price: 45, selling_price: 89, stock_quantity: 100, reorder_level: 20 });
  await upsertProduct({ name: 'Quarter Pounder', barcode: 'MCD1003', category_id: burgers, unit: 'meal', cost_price: 105, selling_price: 199, stock_quantity: 80, reorder_level: 15 });
  await upsertProduct({ name: 'Chicken McDo', barcode: 'MCD1004', category_id: chicken, unit: 'pc', cost_price: 55, selling_price: 109, stock_quantity: 100, reorder_level: 20 });
  await upsertProduct({ name: 'McCrispy Chicken', barcode: 'MCD1005', category_id: chicken, unit: 'meal', cost_price: 78, selling_price: 149, stock_quantity: 80, reorder_level: 15 });
  await upsertProduct({ name: 'Chicken McNuggets (6 pcs)', barcode: 'MCD1006', category_id: chicken, unit: 'box', cost_price: 65, selling_price: 129, stock_quantity: 80, reorder_level: 15 });
  await upsertProduct({ name: 'World Famous Fries', barcode: 'MCD1007', category_id: sides, unit: 'regular', cost_price: 28, selling_price: 65, stock_quantity: 120, reorder_level: 25 });
  await upsertProduct({ name: 'Coke', barcode: 'MCD1008', category_id: beverages, unit: 'cup', cost_price: 18, selling_price: 55, stock_quantity: 150, reorder_level: 30 });
  await upsertProduct({ name: 'McFlurry', barcode: 'MCD1009', category_id: desserts, unit: 'cup', cost_price: 38, selling_price: 79, stock_quantity: 80, reorder_level: 15 });
  await upsertProduct({ name: 'Apple Pie', barcode: 'MCD1010', category_id: desserts, unit: 'pc', cost_price: 20, selling_price: 49, stock_quantity: 100, reorder_level: 20 });

  console.log('Seed complete.');
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
