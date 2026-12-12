// Express application setup.
//
// This module only configures the app and exports it — environment loading,
// the MongoDB connection, and listening live in server.js, so tests can
// import the app without side effects (and without a database connection).

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const applicationRoutes = require('./routes/applicationRoutes');

const app = express();

// CORS: allow exactly the configured frontend origin, with credentials.
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

// Parse JSON request bodies.
app.use(express.json());

// Parse cookies (the auth JWT and CSRF token travel in cookies).
app.use(cookieParser());

// Health-check endpoint (preserved from Phase 1).
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'CareerTrack backend is healthy' });
});

// Public authentication endpoints (CSRF bootstrap, register, login, logout).
app.use('/api/auth', authRoutes);

// Protected user endpoints (caller's own profile; cookie JWT required).
app.use('/api/users', userRoutes);

app.use('/api/applications', applicationRoutes);

// Unknown routes fall through to the centralized error handler so they
// return the consistent JSON error shape instead of Express's HTML 404.
app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  next(error);
});

// Centralized error-handling middleware — must be registered last.
app.use(errorHandler);

module.exports = app;
