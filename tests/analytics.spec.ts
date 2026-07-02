import { expect, test } from "@playwright/test";

import { analyzeRows } from "../src/lib/analytics";
import { sampleRows } from "../src/lib/sample-data";

test("demo data produces a complete operator plan", () => {
  const result = analyzeRows(sampleRows);

  expect(result.actions).toHaveLength(10);
  expect(result.actions.map((action) => action.type)).toEqual(
    expect.arrayContaining([
      "scale",
      "reduce",
      "landing-page-test",
      "creative-test",
    ]),
  );
  expect(result.actions.every((action) => action.citations.length > 0)).toBe(true);
  expect(result.actions.every((action) => action.nextStep.length > 20)).toBe(true);
  expect(result.creativeBriefs).toHaveLength(4);
  expect(result.landingPageExperiments.length).toBeGreaterThanOrEqual(3);
  expect(result.memo).toContain("Daily operator memo");
  expect(result.memo).toContain("Recommended actions");
});
