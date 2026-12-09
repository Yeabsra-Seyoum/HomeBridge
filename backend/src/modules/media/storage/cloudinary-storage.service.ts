import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UploadApiResponse, v2 as cloudinary } from 'cloudinary';

export interface StoredFile {
  key: string;
  url: string;
}

/** Public images (listing photos), delivered through Cloudinary's CDN. */
@Injectable()
export class CloudinaryStorageService {
  private readonly folder: string;
  private readonly configured: boolean;

  constructor(config: ConfigService) {
    const { cloudName, apiKey, apiSecret, folder } = config.get(
      'storage.cloudinary',
    ) ?? { cloudName: '', apiKey: '', apiSecret: '', folder: 'homebridge' };

    this.folder = folder;
    this.configured = Boolean(cloudName && apiKey && apiSecret);

    if (this.configured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
    }
  }

  upload(buffer: Buffer, subfolder: string): Promise<StoredFile> {
    this.assertConfigured();

    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `${this.folder}/${subfolder}`, resource_type: 'image' },
        (error, result?: UploadApiResponse) => {
          if (error || !result) {
            reject(
              new Error(error?.message ?? 'Cloudinary returned no result'),
            );
            return;
          }
          resolve({ key: result.public_id, url: result.secure_url });
        },
      );
      stream.end(buffer);
    });
  }

  async remove(key: string): Promise<void> {
    this.assertConfigured();
    await cloudinary.uploader.destroy(key, { resource_type: 'image' });
  }

  private assertConfigured(): void {
    if (!this.configured) {
      throw new ServiceUnavailableException(
        'Image storage is not configured (set the CLOUDINARY_* variables)',
      );
    }
  }
}
