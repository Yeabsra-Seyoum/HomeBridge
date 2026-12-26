import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AddressInfo } from 'net';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { DEMO_EMAIL_DOMAIN } from '../../src/database/seeds/seed-data';
import { MinioStorageService } from '../../src/modules/media/storage/minio-storage.service';
import { DEMO_PASSWORD } from './test-env';

/** Stands in for MinIO, so company sign-up works without a file server. */
const memoryStorage = {
  signedUrlTtlSeconds: 600,
  put: async () => undefined,
  remove: async () => undefined,
  signedUrl: async (key: string) => `http://files.example/${key}`,
};

export class TestApp {
  private readonly tokens = new Map<string, string>();

  private constructor(readonly nest: INestApplication) {}

  static async start(): Promise<TestApp> {
    Logger.overrideLogger(['error']);
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MinioStorageService)
      .useValue(memoryStorage)
      .compile();
    const nest = module.createNestApplication();
    configureApp(nest);
    await nest.listen(0, '127.0.0.1');
    return new TestApp(nest);
  }

  close() {
    return this.nest.close();
  }

  get origin(): string {
    const { port } = this.nest.getHttpServer().address() as AddressInfo;
    return `http://127.0.0.1:${port}`;
  }

  /** `token` null means a visitor who is not signed in. */
  call(
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    token: string | null = null,
    body?: object,
  ) {
    const call = request(this.nest.getHttpServer())[method](`/api/v1${path}`);
    if (token) call.set('Authorization', `Bearer ${token}`);
    return body ? call.send(body) : call;
  }

  /** Signs in a demo account: "admin", "abay", "agent1", "buyer1"... */
  async as(name: string): Promise<string> {
    const known = this.tokens.get(name);
    if (known) return known;
    const { body } = await this.call('post', '/auth/login', null, {
      email: `${name}@${DEMO_EMAIL_DOMAIN}`,
      password: DEMO_PASSWORD,
    }).expect((res) => {
      if (res.status >= 300) throw new Error(`${name}: ${res.text}`);
    });
    this.tokens.set(name, body.data.accessToken);
    return body.data.accessToken;
  }
}
