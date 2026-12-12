// Backward-compatibility shim.
//
// The server entry point moved to src/server.js in Phase 2, Task 3, and
// the Express app now lives in src/app.js. This file exists only so any
// existing tooling that still points at server/server.js keeps working;
// it adds no behavior of its own and starts nothing when imported.
const startServer = require('./src/server');

module.exports = startServer;
module.exports.startServer = startServer;
module.exports.app = startServer.app;
