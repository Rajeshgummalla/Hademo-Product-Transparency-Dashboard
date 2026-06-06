import app from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { seedDatabase } from './seed/seeder';
import { logger } from './middleware/error.middleware';

const start = async () => {
  try {
    // Connect to database
    await connectDatabase();

    // Seed database with mock/default values if empty
    await seedDatabase();

    // Start server listener
    app.listen(env.PORT, () => {
      logger.info(`Enterprise Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error(`Critical error during server initialization: ${(error as Error).message}`);
    process.exit(1);
  }
};

start();
