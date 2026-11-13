import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    // Database provider (e.g., PrismaClient, TypeORM, or Drizzle) can be provided here
  ],
  exports: [],
})
export class DatabaseModule {}
