import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { cleanupOldTrash } from './controllers/resumeController.js';
import { closePdfBrowser } from './services/pdfService.js';
import { migrateExistingUsersToStarters } from './utils/starterCollections.js';

async function startServer() {
  try {
    await connectDB();
    await migrateExistingUsersToStarters();
    await cleanupOldTrash();
    setInterval(cleanupOldTrash, 24 * 60 * 60 * 1000);
    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();

const shutdown = async () => {
  await closePdfBrowser();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
