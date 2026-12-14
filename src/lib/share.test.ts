import { expect, it } from "vitest";
import { pieceToShareHtml, pieceToShareMarkdown } from "./share";

const input = {
  title: "Cats & <Dogs>",
  body: "First para\nsecond line.\n\n\nSecond <b>para</b>.",
  audience: "Pet owners",
  purpose: null,
  questions: ["Is the ending earned?", "  "],
};

it("builds escaped, script-free HTML with paragraphs and questions", () => {
  const html = pieceToShareHtml(input);
  expect(html).toContain("<title>Cats &amp; &lt;Dogs&gt;</title>");
  expect(html).toContain("<p>First para<br>\nsecond line.</p>");
  expect(html).toContain("<p>Second &lt;b&gt;para&lt;/b&gt;.</p>");
  expect(html).toContain("<strong>Written for:</strong> Pet owners");
  expect(html).not.toContain("Meant to");
  expect(html).toContain("<li>Is the ending earned?</li>");
  expect(html.match(/<li>/g)).toHaveLength(1);
  expect(html).not.toMatch(/<script|<link|src=/i);
});

it("builds Markdown with the ask at the end", () => {
  const md = pieceToShareMarkdown(input);
  expect(md.startsWith("# Cats & <Dogs>\n\n*Written for:* Pet owners")).toBe(true);
  expect(md).toContain("First para\nsecond line.\n\nSecond <b>para</b>.");
  expect(md.trimEnd().endsWith("1. Is the ending earned?")).toBe(true);
});
