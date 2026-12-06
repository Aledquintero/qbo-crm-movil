const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 180000,
  workers: 1,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:8081',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'python3 tools/serve.py 8081',
    url: 'http://127.0.0.1:8081/',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
