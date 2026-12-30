const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const compression = require('compression');
const morgan = require('morgan');
require('dotenv').config();

const { errorHandler, notFound } = require('./middleware/errorHandler');
const { sanitizeInput } = require('./middleware/validate');

// const {createAdminIfNotExists} = require('./utils/createAdmin.js');

const app = express();

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

// CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// Sanitize data
app.use(mongoSanitize());
app.use(sanitizeInput);

// Compression
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Database connection
// Fail fast (10s) instead of hanging on the 30s default, and in development
// retry with backoff so a not-yet-ready mongod doesn't crash nodemon.
const connectWithRetry = (attempt = 1) => {
  mongoose
    .connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    })
    .then(async () => {
      console.log('✅ MongoDB connected successfully');
      // await createAdminIfNotExists();
    })
    .catch((err) => {
      console.error(`❌ MongoDB connection error (attempt ${attempt}):`, err.message);
      if ((process.env.NODE_ENV || 'development') === 'development') {
        const delay = Math.min(attempt * 3000, 15000);
        console.log(
          `↻ Retrying in ${delay / 1000}s — is mongod running at ${process.env.MONGODB_URI}?`
        );
        setTimeout(() => connectWithRetry(attempt + 1), delay);
      } else {
        process.exit(1);
      }
    });
};
connectWithRetry();


app.use('/api/webhook/orders', require('./routes/webhook'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/shop', require('./routes/shop')); 
app.use('/api/about', require('./routes/about'));
app.use('/api/publications', require('./routes/publication')); 
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/newsletter', require('./routes/newsletter'));
app.use('/api/fromthestreet', require('./routes/fromthestreet'));
app.use('/api/roaring-records', require('./routes/roaringRecords'));
app.use('/api/stickers', require('./routes/stickers'));
app.use('/api/collaborations', require('./routes/collaborations'));
app.use('/api/hero-slides', require('./routes/heroSlides'));
app.use('/api/page-content', require('./routes/pageContent'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// 404 handler - must be after all routes
app.use('/api/*', notFound);

// Error handling middleware - must be last 
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV == 'development'){
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌐 Client URL: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
  });
}
 
module.exports = app;