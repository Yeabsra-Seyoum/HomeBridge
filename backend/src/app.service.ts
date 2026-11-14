import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'HomeBridge API',
      version: '1.0.0',
      description: 'HomeBridge Real Estate Platform Backend',
      status: 'online',
    };
  }
}
