import {
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';

// Fixed region so the client never has to look it up over the network
// (this also lets signed URLs be computed offline).
const REGION = 'us-east-1';

interface MinioSettings {
  endPoint: string;
  port: number;
  useSSL: boolean;
  accessKey: string;
  secretKey: string;
  bucket: string;
  publicUrl: string;
  signedUrlTtlSeconds: number;
}

/**
 * Private files (proof documents, signatures). The bucket is never public:
 * files are only reachable through short-lived signed URLs.
 */
@Injectable()
export class MinioStorageService implements OnModuleInit {
  private readonly logger = new Logger(MinioStorageService.name);
  private readonly settings: MinioSettings;
  private readonly client: Client | null;
  /** Signs URLs with the host browsers use (differs inside Docker). */
  private readonly signingClient: Client | null;
  private bucketReady = false;

  constructor(config: ConfigService) {
    this.settings = config.get<MinioSettings>('storage.minio')!;
    const { endPoint, port, useSSL, accessKey, secretKey, publicUrl } =
      this.settings;

    if (!accessKey || !secretKey) {
      this.client = null;
      this.signingClient = null;
      return;
    }

    this.client = new Client({
      endPoint,
      port,
      useSSL,
      accessKey,
      secretKey,
      region: REGION,
    });

    if (publicUrl) {
      const url = new URL(publicUrl);
      const secure = url.protocol === 'https:';
      this.signingClient = new Client({
        endPoint: url.hostname,
        port: url.port ? Number(url.port) : secure ? 443 : 80,
        useSSL: secure,
        accessKey,
        secretKey,
        region: REGION,
      });
    } else {
      this.signingClient = this.client;
    }
  }

  get signedUrlTtlSeconds(): number {
    return this.settings.signedUrlTtlSeconds;
  }

  /** Creates the bucket on startup. A missing MinIO must not stop the API. */
  async onModuleInit(): Promise<void> {
    if (!this.client) {
      this.logger.warn(
        'MinIO is not configured (MINIO_ACCESS_KEY / MINIO_SECRET_KEY); private uploads are disabled',
      );
      return;
    }
    try {
      await this.ensureBucket();
    } catch (error) {
      this.logger.warn(
        `MinIO is not reachable: ${(error as Error).message}. The bucket will be created on the first upload.`,
      );
    }
  }

  async put(key: string, buffer: Buffer, mimeType: string): Promise<void> {
    const client = this.requireClient();
    // MinIO may have started after the API (e.g. docker compose up)
    await this.ensureBucket();
    await client.putObject(this.settings.bucket, key, buffer, buffer.length, {
      'Content-Type': mimeType,
    });
  }

  signedUrl(key: string): Promise<string> {
    this.requireClient();
    return this.signingClient!.presignedGetObject(
      this.settings.bucket,
      key,
      this.settings.signedUrlTtlSeconds,
    );
  }

  async remove(key: string): Promise<void> {
    await this.requireClient().removeObject(this.settings.bucket, key);
  }

  private async ensureBucket(): Promise<void> {
    if (this.bucketReady) return;
    const client = this.requireClient();
    const { bucket } = this.settings;
    if (!(await client.bucketExists(bucket))) {
      await client.makeBucket(bucket, REGION);
      this.logger.log(`Created MinIO bucket "${bucket}"`);
    }
    this.bucketReady = true;
  }

  private requireClient(): Client {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'Private file storage is not configured (set the MINIO_* variables)',
      );
    }
    return this.client;
  }
}
