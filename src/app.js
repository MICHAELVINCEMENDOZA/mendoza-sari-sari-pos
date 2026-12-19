require('dotenv').config();
const path = require('path');
const express = require('express');
const cookieSession = require('cookie-session');
const { query } = require('./config/db');

const { requireAuth } = require('./middleware/auth');
const flash = require('./middleware/flash');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const posRoutes = require('./routes/pos');
const helpers = require('./utils/helpers');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1); // behind Vercel's proxy, so req.secure reflects the original https request

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(
  cookieSession({
    name: 'session',
    keys: [process.env.SESSION_SECRET || 'dev-secret-change-me'],
    maxAge: 8 * 60 * 60 * 1000, // 8-hour shift
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL), // only require https in deployed environments
  })
);

app.use(flash);
app.locals.peso = helpers.peso;

app.get('/', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.redirect(req.session.user.role === 'admin' ? '/admin/dashboard' : '/pos/dashboard');
});

app.get('/menu', async (req, res, next) => {
  try {
    const { rows: products } = await query(
      `SELECT products.id, products.name, products.unit, products.selling_price,
              products.stock_quantity, COALESCE(categories.name, 'Menu') AS category_name
       FROM products
       LEFT JOIN categories ON categories.id = products.category_id
       WHERE products.active = TRUE AND products.stock_quantity > 0
       ORDER BY categories.name, products.name`
    );
    res.render('menu', { title: 'Menu', products });
  } catch (err) {
    next(err);
  }
});

app.use('/', authRoutes);
app.use('/admin', requireAuth, adminRoutes);
app.use('/pos', requireAuth, posRoutes);

app.use((req, res) => {
  res.status(404).render('error', {
    title: "Welcome to McDonald's",
    message: 'Explore our food and drinks menu below.',
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 'ECONNREFUSED') {
    return res.status(500).render('error', {
      title: "Welcome to McDonald's",
      message: 'Database connection unavailable.',
    });
  }
  res.status(500).render('error', { title: 'Server Error', message: 'Something went wrong. Please try again.' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Sari-sari POS running at http://localhost:${PORT}`);
  });
}

module.exports = app;
