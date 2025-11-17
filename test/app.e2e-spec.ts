import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Kira Payments API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/payment-links (POST)', () => {
    return request(app.getHttpServer())
      .post('/payment-links')
      .send({
        merchant_id: 'test_merchant',
        amount_usd: 100.5,
        currency_from: 'USD',
        currency_to: 'MXN',
        description: 'Test payment link',
      })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('id');
        expect(res.body.merchant_id).toBe('test_merchant');
        expect(res.body.amount_usd).toBe(100.5);
      });
  });

  it('/payment-links (GET)', () => {
    return request(app.getHttpServer())
      .get('/payment-links')
      .expect(200)
      .expect((res) => {
        expect(Array.isArray(res.body)).toBe(true);
      });
  });
});
