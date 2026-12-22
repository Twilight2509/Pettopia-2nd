import { existsSync } from 'node:fs';

// Phải import đầu tiên trong main.ts: một số file (vd. redis.module) đọc process.env ngay khi được import.
if (existsSync('.env')) process.loadEnvFile('.env');
