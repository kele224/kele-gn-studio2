import assert from "node:assert/strict";
import test from "node:test";
import { loadApp } from "../core/loader.js";

test("resolves plugins from the app's corePath instead of the loader module URL", async () => {
  const previous = {
    document: globalThis.document,
    window: globalThis.window,
    fetch: globalThis.fetch
  };
  globalThis.document = {
    baseURI: new URL("../apps/app1/index.html", import.meta.url).href
  };
  globalThis.window = {};
  globalThis.fetch = async () => ({
    ok: true,
    async json() {
      return {
        corePath: "../../core/plugins",
        plugins: ["native-biometric"]
      };
    }
  });

  try {
    const result = await loadApp("./config.json");
    assert.deepEqual(result.errors, []);
    assert.ok(result.plugins["native-biometric"]);
    assert.equal(globalThis.window.__KG_APP__.config.corePath, "../../core/plugins");
  } finally {
    if (previous.document === undefined) delete globalThis.document;
    else globalThis.document = previous.document;
    if (previous.window === undefined) delete globalThis.window;
    else globalThis.window = previous.window;
    globalThis.fetch = previous.fetch;
  }
});
