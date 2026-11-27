import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeCollectionSelections,
  normalizeHomepageProductSlugs,
  resolveHomepageProductSelection,
} from "../app/lib/homepage-product-selection.ts";

test("limits ordered picks to three unique product slugs", () => {
  assert.deepEqual(
    normalizeHomepageProductSlugs([" glob ", 9, "glob", "bad / slug", "brad", "om", "casa"]),
    ["glob", "brad", "om"],
  );
  assert.deepEqual(normalizeHomepageProductSlugs(undefined), []);
});

test("keeps distinct, nonempty picks for each valid theme", () => {
  assert.deepEqual(normalizeCollectionSelections({
    craciun: ["glob", "brad"],
    paste: ["ou"],
    vara: [],
    Halloween: ["dovleac"],
  }), { craciun: ["glob", "brad"], paste: ["ou"] });
  assert.deepEqual(normalizeCollectionSelections(undefined), {});
});

test("keeps manual order and ignores products no longer eligible", () => {
  const brad = { slug: "brad", name: "Brad" };
  const glob = { slug: "glob", name: "Glob" };
  const products = [brad, glob, { slug: "ou", name: "Ou" }];
  assert.deepEqual(resolveHomepageProductSelection(["glob", "draft", "brad"], products), [glob, brad]);
  assert.deepEqual(resolveHomepageProductSelection(["draft"], products), []);
  assert.deepEqual(resolveHomepageProductSelection([], products), []);
});
