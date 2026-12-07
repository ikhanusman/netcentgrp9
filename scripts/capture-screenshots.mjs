import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const OUT_DIR = path.join(process.cwd(), "screenshots");

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: "chrome" });
  } catch {
    browser = await chromium.launch({ headless: true });
  }

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    consoleErrors.push(err.message);
  });

  const settle = async () => {
    await page.waitForTimeout(1200);
  };

  // 0. Landing Page (Light)
  await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.evaluate(() => {
    localStorage.setItem("nwu-spaceops-theme", "light");
    document.documentElement.setAttribute("data-theme", "light");
  });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "00-landing-page-light.png"),
    fullPage: true,
  });

  // 0b. Landing Page (Dark)
  await page.evaluate(() => {
    localStorage.setItem("nwu-spaceops-theme", "dark");
    document.documentElement.setAttribute("data-theme", "dark");
  });
  await page.waitForTimeout(300);
  await page.screenshot({
    path: path.join(OUT_DIR, "00-landing-page-dark.png"),
    fullPage: true,
  });

  // Reset to Light
  await page.evaluate(() => {
    localStorage.setItem("nwu-spaceops-theme", "light");
    document.documentElement.setAttribute("data-theme", "light");
  });

  // 1. Master Timetable (Light)
  await page.goto(`${BASE_URL}/timetable`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "01-master-timetable-light.png"),
    fullPage: true,
  });

  // 1b. Room Matrix View
  const matrixBtn = page.locator("button", { hasText: "Room Matrix" }).first();
  if ((await matrixBtn.count()) > 0) {
    await matrixBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({
      path: path.join(OUT_DIR, "01b-room-matrix.png"),
      fullPage: true,
    });
    const weeklyBtn = page.locator("button", { hasText: "Weekly Grid" }).first();
    if ((await weeklyBtn.count()) > 0) {
      await weeklyBtn.click();
      await page.waitForTimeout(300);
    }
  }

  // 2. Slide-Over Drawer (Click conflicted CSC 301 Mon 10:00 slot)
  const cscSlot = page.locator("button", { hasText: "Double booking" }).first();
  if ((await cscSlot.count()) > 0) {
    await cscSlot.click();
    await page.waitForTimeout(550);
    await page.screenshot({
      path: path.join(OUT_DIR, "02-master-timetable-drawer.png"),
      fullPage: false,
    });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
  }

  // 3. Master Timetable (Dark)
  const themeBtn = page.locator('button[aria-label*="Switch to dark theme"]');
  if ((await themeBtn.count()) > 0) {
    await themeBtn.click();
    await page.waitForTimeout(300);
  } else {
    await page.evaluate(() => {
      localStorage.setItem("nwu-spaceops-theme", "dark");
      document.documentElement.setAttribute("data-theme", "dark");
    });
    await page.waitForTimeout(250);
  }
  await page.screenshot({
    path: path.join(OUT_DIR, "03-master-timetable-dark.png"),
    fullPage: true,
  });

  // Switch back to Light for remaining pages
  await page.evaluate(() => {
    localStorage.setItem("nwu-spaceops-theme", "light");
    document.documentElement.setAttribute("data-theme", "light");
  });

  // 4. Conflict Triage
  await page.goto(`${BASE_URL}/conflicts`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "04-conflict-triage.png"),
    fullPage: true,
  });

  // 5. Rooms & Halls
  await page.goto(`${BASE_URL}/rooms`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "05-rooms-directory.png"),
    fullPage: true,
  });

  // 6. Booking Requests
  await page.goto(`${BASE_URL}/requests`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "06-booking-requests.png"),
    fullPage: true,
  });

  // 7. Utilization & Capacity Analytics
  await page.goto(`${BASE_URL}/analytics`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "07-utilization-analytics.png"),
    fullPage: true,
  });

  // 8. Student / Public Free Room Finder
  await page.goto(`${BASE_URL}/student`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "08-student-free-rooms.png"),
    fullPage: true,
  });

  // 9. Role-Based Login
  await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await settle();
  await page.screenshot({
    path: path.join(OUT_DIR, "09-role-login.png"),
    fullPage: true,
  });

  // 10. Mobile Viewport (Master Timetable)
  const mobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const mobilePage = await mobileCtx.newPage();
  await mobilePage.goto(`${BASE_URL}/timetable`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await mobilePage.waitForTimeout(1200);
  await mobilePage.screenshot({
    path: path.join(OUT_DIR, "10-mobile-timetable.png"),
    fullPage: false,
  });

  await browser.close();

  const files = fs.readdirSync(OUT_DIR).sort();
  console.log("Captured screenshots:", files);
  if (consoleErrors.length > 0) {
    console.log("Console errors:", consoleErrors);
  } else {
    console.log("Zero console errors.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
