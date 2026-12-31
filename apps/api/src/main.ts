import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const app = await NestFactory.create(AppModule.with(config), { rawBody: true }); // ตรวจลายเซ็น webhook ต้องใช้เนื้อหาดิบ
app.enableShutdownHooks();
await app.listen(config.port);
