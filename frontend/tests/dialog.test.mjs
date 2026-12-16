import assert from "node:assert/strict";
import test from "node:test";

import { closeDialog, showDialog } from "../assets/js/dialog.js";

function mockDialog({ native = false } = {}) {
  const attributes = new Set();
  const classes = new Set();
  const dialog = {
    attributes,
    classList: {
      add(value) { classes.add(value); },
      remove(value) { classes.delete(value); },
      contains(value) { return classes.has(value); },
    },
    setAttribute(name) { attributes.add(name); },
    removeAttribute(name) { attributes.delete(name); },
  };
  if (native) {
    dialog.showModal = () => { dialog.nativeOpened = true; };
    dialog.close = () => { dialog.nativeClosed = true; };
  }
  return dialog;
}

test("opens and closes dialogs through native browser methods when available", () => {
  const dialog = mockDialog({ native: true });

  showDialog(dialog);
  closeDialog(dialog);

  assert.equal(dialog.nativeOpened, true);
  assert.equal(dialog.nativeClosed, true);
  assert.equal(dialog.attributes.has("open"), false);
});

test("opens and closes dialogs with a visible fallback when native methods are unavailable", () => {
  const dialog = mockDialog();

  showDialog(dialog);
  assert.equal(dialog.attributes.has("open"), true);
  assert.equal(dialog.classList.contains("dialog-open-fallback"), true);

  closeDialog(dialog);
  assert.equal(dialog.attributes.has("open"), false);
  assert.equal(dialog.classList.contains("dialog-open-fallback"), false);
});
