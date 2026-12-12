// HTTP server entry point.
//
// Loads environment variables, connects to MongoDB, and only then starts
// listening. Importing this module does not start a server (see the
// require.main guard below), so the startup logic can be exercised in
// tests without automatically binding a port.

// Load .env before requiring app/config so CLIENT_URL and MONGODB_URI
// are available when those modules read process.env.
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`CareerTrack backend listening on port ${PORT}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error(`Failed to start CareerTrack backend: ${err.message}`);
    process.exit(1);
  });
}

module.exports = startServer;
module.exports.startServer = startServer;
module.exports.app = app;
