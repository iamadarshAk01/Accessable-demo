import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

export async function scanUrl(url) {
  const browser = await chromium.launch();
  try {
     const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "load", timeout: 30000 });

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    const issues = results.violations.flatMap((v) =>
      v.nodes.map((n) => ({
        ruleId: v.id,
        severity: v.impact,
        description: v.help,
        helpUrl: v.helpUrl,
        wcag: v.tags.filter((t) => t.startsWith("wcag")),
        element: n.html,
        selector: n.target.join(" "),
      }))
    );

    const count = (s) => issues.filter((i) => i.severity === s).length;

    return {
      url,
      scannedAt: new Date().toISOString(),
      totalIssues: issues.length,
      summary: {
        critical: count("critical"),
        serious: count("serious"),
        moderate: count("moderate"),
        minor: count("minor"),
      },
      issues,
    };
  } finally {
    await browser.close();
  }
}