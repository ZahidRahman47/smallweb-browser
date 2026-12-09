import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module.js';
import { SeedService } from './seed.service.js';

/** Entry point for `npm run seed`. */
async function seed(): Promise<void> {
  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ['log', 'warn', 'error'],
  });

  try {
    const summary = await app.get(SeedService).run();
    logger.log(
      `people: ${summary.people} | ` +
        `sites: ${summary.sitesPublished} published, ${summary.sitesUnchanged} unchanged, ${summary.sitesSkipped} skipped | ` +
        `visits: ${summary.visitsAdded} added, ${summary.visitsExisting} already there`,
    );
  } catch (error) {
    logger.error('Seeding failed.', (error as Error).stack);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

void seed();
