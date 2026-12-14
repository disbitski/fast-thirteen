import test from "node:test";
import assert from "node:assert/strict";
import {
  applyTheme,
  DEFAULT_THEME,
  loadTheme,
  normalizeTheme,
  saveTheme,
  THEME_STORAGE_KEY,
} from "../src/theme.js";

function memoryStorage(initialValue = null) {
  let value = initialValue;

  return {
    getItem(key) {
      assert.equal(key, THEME_STORAGE_KEY);
      return value;
    },
    setItem(key, nextValue) {
      assert.equal(key, THEME_STORAGE_KEY);
      value = nextValue;
    },
  };
}

test("normalizes unknown themes to light", () => {
  assert.equal(normalizeTheme("cyan"), "cyan");
  assert.equal(normalizeTheme("purple"), "purple");
  assert.equal(normalizeTheme("spacex"), "spacex");
  assert.equal(normalizeTheme("ferrari"), "ferrari");
  assert.equal(normalizeTheme("neon-green"), DEFAULT_THEME);
  assert.equal(normalizeTheme(null), DEFAULT_THEME);
});

test("loads and saves every supported theme", () => {
  const storage = memoryStorage();

  assert.equal(loadTheme(storage), DEFAULT_THEME);

  for (const theme of ["light", "cyan", "purple", "spacex", "ferrari"]) {
    assert.equal(saveTheme(storage, theme), theme);
    assert.equal(loadTheme(storage), theme);
  }
});

test("switching back to light replaces the saved dark theme", () => {
  const storage = memoryStorage("ferrari");

  assert.equal(saveTheme(storage, "light"), "light");
  assert.equal(loadTheme(storage), "light");
});

test("recovers from an unknown saved theme when a valid theme is selected", () => {
  const storage = memoryStorage("retired-theme");
  const root = { dataset: {} };

  applyTheme(root, loadTheme(storage));
  assert.equal(root.dataset.theme, DEFAULT_THEME);

  applyTheme(root, saveTheme(storage, "purple"));
  assert.equal(root.dataset.theme, "purple");
  assert.equal(loadTheme(storage), "purple");
});

test("falls back safely and applies a selection when browser storage is unavailable", () => {
  const brokenStorage = {
    getItem() {
      throw new Error("Storage unavailable");
    },
    setItem() {
      throw new Error("Storage unavailable");
    },
  };
  const root = { dataset: {} };

  assert.equal(loadTheme(brokenStorage), DEFAULT_THEME);
  assert.equal(applyTheme(root, saveTheme(brokenStorage, "cyan")), "cyan");
  assert.equal(root.dataset.theme, "cyan");
});

test("theme selection survives a write failure and saves again after recovery", () => {
  const storage = memoryStorage("cyan");
  const workingSetItem = storage.setItem;
  storage.setItem = () => {
    throw new Error("Storage quota exceeded");
  };
  const root = { dataset: {} };

  applyTheme(root, saveTheme(storage, "ferrari"));

  assert.equal(root.dataset.theme, "ferrari");
  assert.equal(loadTheme(storage), "cyan");

  storage.setItem = workingSetItem;
  applyTheme(root, saveTheme(storage, "purple"));
  assert.equal(root.dataset.theme, "purple");
  assert.equal(loadTheme(storage), "purple");
});

test("applies a normalized theme to the page root", () => {
  const root = { dataset: {} };

  assert.equal(applyTheme(root, "purple"), "purple");
  assert.equal(root.dataset.theme, "purple");
  assert.equal(applyTheme(root, "unknown"), DEFAULT_THEME);
  assert.equal(root.dataset.theme, DEFAULT_THEME);
});
