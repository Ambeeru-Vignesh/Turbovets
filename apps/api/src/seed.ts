import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { SeedService } from './app/seed/seed.service';
import { SeedModule } from './app/seed/seed.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  
  // Get SeedModule context
  const seedModule = app.select(SeedModule);
  const seedService = seedModule.get(SeedService);
  
  try {
    await seedService.seed();
    console.log('✅ Seed completed successfully');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

bootstrap();

