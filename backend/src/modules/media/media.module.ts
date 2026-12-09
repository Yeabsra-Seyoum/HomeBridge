import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { CloudinaryStorageService } from './storage/cloudinary-storage.service';
import { MinioStorageService } from './storage/minio-storage.service';

@Module({
  controllers: [MediaController],
  providers: [MediaService, CloudinaryStorageService, MinioStorageService],
  exports: [MediaService],
})
export class MediaModule {}
