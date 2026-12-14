import assert from 'node:assert/strict';

export async function testMonacoWorkerAssets(page, baseUrl) {
  const base = new URL(baseUrl);
  for (const [label, file] of [
    ['css', 'css'],
    ['html', 'html'],
    ['typescript', 'ts'],
    ['editorWorkerService', 'editor'],
  ]) {
    const workerAsset = (url) => {
      const parsed = new URL(url);
      return (
        parsed.origin === base.origin &&
        parsed.pathname.startsWith(`${base.pathname}assets/${file}.worker-`) &&
        parsed.pathname.endsWith('.js')
      );
    };

    const workers = page.waitForEvent('worker', {
      predicate: (worker) => workerAsset(worker.url()),
    });
    const responses = page.waitForResponse((response) => workerAsset(response.url()));
    await page.evaluate((label) => {
      window.jsonFormsWorkerProbe = self.MonacoEnvironment.getWorker('worker-asset-probe', label);
    }, label);

    const [worker, response] = await Promise.all([workers, responses]);
    try {
      assert.ok(response.ok(), `${label} worker returned HTTP ${response.status()}`);
      assert.equal(await worker.evaluate(() => typeof self.postMessage), 'function');
    } finally {
      await page.evaluate(() => {
        window.jsonFormsWorkerProbe.terminate();
        delete window.jsonFormsWorkerProbe;
      });
    }
  }
}
