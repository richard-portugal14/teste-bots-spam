import assert from "node:assert/strict";
import test from "node:test";

import { summarizeDashboard } from "../assets/js/dashboard.js";

test("summarizes only metrics supported by company and contact records", () => {
  const result = summarizeDashboard(
    [{ id: 1 }, { id: 2 }],
    [
      { id: 1, status: "active" },
      { id: 2, status: "blocked" },
      { id: 3, status: "unsubscribed" },
      { id: 4, status: "active" },
    ],
  );
  assert.deepEqual(result, { companies: 2, contacts: 4, activeContacts: 2 });
});

test("returns zero counts for empty API collections", () => {
  assert.deepEqual(summarizeDashboard([], []), { companies: 0, contacts: 0, activeContacts: 0 });
});
