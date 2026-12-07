import { expect, test } from "@playwright/test";
import { FILTERS, FRAMES, LAYOUTS, LAYOUT_ORDER, emptyPhotos, getFilter, getFrame } from "../src/presets";
import { GIF_MAX_WIDTH, getFontFamilyCSS, getViewfinderAspect, getViewfinderMaxWidth } from "../src/render";
import { nowStamp } from "../src/utils";

test.describe("Snapbooth unit contracts", () => {
  test("presets cover all layouts, frames, and filters with safe fallback lookups", () => {
    expect(LAYOUT_ORDER).toHaveLength(5);
    expect(FRAMES.length).toBeGreaterThanOrEqual(19);
    expect(FILTERS.length).toBeGreaterThanOrEqual(24);
    for (const id of LAYOUT_ORDER) {
      const layout = LAYOUTS[id];
      expect(emptyPhotos(id)).toHaveLength(layout.frames);
      expect(getViewfinderAspect(layout)).toBeGreaterThan(0);
      expect(getViewfinderMaxWidth(layout)).toBeGreaterThanOrEqual(360);
    }
    expect(getFrame("CLASSIC").id).toBe("CLASSIC");
    expect(getFilter("BARE").id).toBe("BARE");
  });

  test("getFontFamilyCSS never falls back to missing unloaded web fonts", () => {
    for (const key of ["Playfair", "Cormorant", "Bebas", "Outfit", "Syne", "Mono", "Unknown"]) {
      const css = getFontFamilyCSS(key);
      expect(css.length).toBeGreaterThan(0);
      expect(css).not.toMatch(/Fraunces|Inter/i);
    }
  });

  test("GIF_MAX_WIDTH caps memory usage and nowStamp formats YYYY-MM-DD HH:MM", () => {
    expect(GIF_MAX_WIDTH).toBe(1440);
    expect(nowStamp()).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  });
});
