export async function waitForClearVisibility(page, button, visible) {
  const handle = await button.elementHandle();
  try {
    await page.waitForFunction(
      ({ button, visible }) => {
        let opacity = 1;
        for (let element = button; element; element = element.parentElement) {
          opacity *= Number(getComputedStyle(element).opacity);
        }
        return visible ? opacity > 0.8 : opacity < 0.05;
      },
      { button: handle, visible },
      { timeout: 5000 },
    );
  } finally {
    await handle.dispose();
  }
}

export async function activateClear(page, clear, key = 'Enter') {
  const focused = clear.and(page.locator(':focus'));
  for (let steps = 0; steps < 3 && !(await focused.count()); steps++) {
    await page.keyboard.press('Tab');
  }
  await focused.waitFor({ state: 'attached', timeout: 4000 });
  await page.keyboard.press(key);
}
