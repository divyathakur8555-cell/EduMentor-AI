const http = require('http');
const env = require('./config/env');
const connectDatabase = require('./config/db');
const createApp = require('./app');
const { initSocketServer } = require('./services/socketService');
const { getActiveProviderSummary } = require('./services/aiService');

async function startServer() {
  try {
    await connectDatabase();

    const app = createApp();
    const httpServer = http.createServer(app);
    initSocketServer(httpServer);

    httpServer.listen(env.port, () => {
      console.log(`[Server] EduMentor AI backend running on http://localhost:${env.port}`);
      console.log(`[AI Engine] Active provider: ${getActiveProviderSummary()}`);
    });
  } catch (err) {
    console.error('[Startup Error]', err.message);
    process.exit(1);
  }
}

startServer();