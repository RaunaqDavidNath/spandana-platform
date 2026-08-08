import { chromium } from '@playwright/test';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/asus/.gemini/antigravity-ide/brain/901720b6-a640-4a02-a8c9-390048c39024';

(async () => {
  console.log('Starting Playwright automated walkthrough...');

  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    recordVideo: {
      dir: ARTIFACT_DIR,
      size: { width: 1280, height: 720 }
    },
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  try {
    // 1. Open login page
    console.log('Navigating to http://localhost:3000/login...');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');
    await wait(1500);

    // 2. Log in as System Manager
    console.log('Logging in as System Manager (ankush@sample.com)...');
    await page.fill('input#email', 'ankush@sample.com');
    await page.fill('input#password', 'samplemanager');
    await wait(800);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/manager/dashboard');
    await wait(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'manager_dashboard.png') });

    // Navigate to user management
    console.log('Navigating to User Management...');
    await page.click('text=User Management');
    await wait(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'manager_users.png') });

    // Logout Manager
    console.log('Logging out Manager...');
    await page.click('text=Ankush');
    await wait(800);
    await page.click('text=Log Out');
    await page.waitForURL('**/login');
    await wait(1500);

    // 3. Log in as Doctor
    console.log('Logging in as Doctor (aditi@sample.com)...');
    await page.fill('input#email', 'aditi@sample.com');
    await page.fill('input#password', 'sampledoctor');
    await wait(800);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/doctor/dashboard');
    await wait(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'doctor_dashboard.png') });

    // Navigate to assigned patients
    console.log('Navigating to Assigned Patients...');
    await page.click('text=Assigned Patients');
    await wait(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'doctor_patients.png') });

    // Logout Doctor
    console.log('Logging out Doctor...');
    await page.click('text=Dr. Aditi');
    await wait(800);
    await page.click('text=Log Out');
    await page.waitForURL('**/login');
    await wait(1500);

    // 4. Log in as Patient
    console.log('Logging in as Patient (raunaq@sample.com)...');
    await page.fill('input#email', 'raunaq@sample.com');
    await page.fill('input#password', 'samplepatient');
    await wait(800);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/patient/dashboard');
    await wait(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'patient_dashboard.png') });

    // Navigate to appointments
    console.log('Navigating to Appointments...');
    await page.click('text=Appointments');
    await wait(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'patient_appointments.png') });

    // Navigate to medical scans
    console.log('Navigating to Medical Scans...');
    await page.click('text=Medical Scans & Lab');
    await wait(2000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'patient_records.png') });

    // Logout Patient
    console.log('Logging out Patient...');
    await page.click('text=Raunaq');
    await wait(800);
    await page.click('text=Log Out');
    await page.waitForURL('**/login');
    await wait(1500);

    console.log('Automated profile walkthrough completed successfully!');
  } catch (err) {
    console.error('Walkthrough execution error:', err);
  } finally {
    await page.close();
    await context.close();
    await browser.close();
  }
})();
