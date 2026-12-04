import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

const useMock = process.env.USE_API_MOCK === 'true';
const mockPort = process.env.E2E_PORT || '4205';
const mockBaseUrl = `http://127.0.0.1:${mockPort}/`;

export default defineConfig({
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  outputDir: 'test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  ...(useMock
    ? {
        webServer: {
          command: 'node e2e/static-server.mjs',
          url: mockBaseUrl,
          reuseExistingServer: false,
          timeout: 30_000,
        },
      }
    : {}),
  projects: [
    {
      name: 'e2e',
      testDir: './e2e/ui',
      use: {
        browserName: 'chromium',
        baseURL: useMock
          ? mockBaseUrl
          : process.env.FRONTEND_BASE_URL || 'https://jarethjaziel.github.io/Cafe_Mokatta_Frontend/',
        viewport: { width: 1366, height: 768 },
        screenshot: 'on',
        video: 'on',
        trace: 'retain-on-failure',
      },
    },
    {
      name: 'api',
      testDir: './e2e/api',
      use: {
        baseURL: process.env.API_BASE_URL || 'http://localhost:8080',
      },
    },
  ],
});
