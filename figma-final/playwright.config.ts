import { defineConfig } from '@playwright/test'
export default defineConfig({
 testDir: './tests',
 timeout: 30000,
 retries: 1,
 reporter: [['list'], ['html', {outputFolder:'playwright-report',open:'never'}]],
 use: {baseURL: 'http://127.0.0.1:4179', screenshot:'only-on-failure', trace:'retain-on-failure'},
 webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4179 --strictPort', url:'http://127.0.0.1:4179',reuseExistingServer: !process.env.CI, timeout:120000 },
 projects: [{name:'desktop-chromium',use:{browserName:'chromium',viewport:{width:2048,height:1011}}},{name:'mobile-chromium',use:{browserName:'chromium',viewport:{width:390,height:844},isMobile:true,hasTouch:true}}]
})
