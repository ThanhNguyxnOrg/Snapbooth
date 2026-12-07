import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("Privacy explains which photos persist and how to delete them", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Privacy", exact: true }).click();

  const policy = page.getByRole("article");
  await expect(policy).toContainText(/session storage/i);
  await expect(policy).toContainText(/source photos and the finished PNG/i);
  await expect(policy).toContainText(/12 rolls/i);
  await expect(policy).toContainText(/delete a roll in Gallery/i);
  await expect(policy).toContainText(/tmpfiles\.org/i);
});

test("Share QR only uploads after the user confirms the destination", async ({ page }) => {
  let uploads = 0;
  let externalFontRequests = 0;
  page.on("request", (req) => {
    if (/fonts\.(googleapis|gstatic)\.com/i.test(req.url())) {
      externalFontRequests++;
    }
  });
  await page.route("https://tmpfiles.org/api/v1/upload", async (route) => {
    uploads++;
    await route.fulfill({ json: { status: "success", data: { url: "https://tmpfiles.org/123/roll.png" } } });
  });

  await page.goto("/");
  await page.getByRole("button", { name: /begin roll/i }).click();
  await page.getByRole("button", { name: "Demo roll" }).click();
  await page.getByRole("button", { name: /develop strip/i }).click();

  const share = page.getByRole("button", { name: "Share QR" });
  await share.click();

  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("PNG to tmpfiles.org");
  await expect(dialog).toContainText("60 minutes");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("region", { name: "Share QR" })).not.toBeVisible();
  expect(uploads).toBe(0);

  await share.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /upload & create qr/i }).click();
  await expect(page.getByRole("img", { name: "QR code for photo strip" })).toBeVisible();
  expect(uploads).toBe(1);
  expect(externalFontRequests).toBe(0);
});
