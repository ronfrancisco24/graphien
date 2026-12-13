import { expect, it } from "vitest";
import { parseVimrc } from "./vim";

it("parses map lines, skips comments and blanks, reports the rest", () => {
  const { mappings, errors } = parseVimrc(
    ['" my mappings', "", "imap jk <Esc>", "nnoremap H 0", "map Q gq", "set number", "map"].join(
      "\n",
    ),
  );
  expect(mappings).toEqual([
    { lhs: "jk", rhs: "<Esc>", context: "insert", noremap: false },
    { lhs: "H", rhs: "0", context: "normal", noremap: true },
    { lhs: "Q", rhs: "gq", context: undefined, noremap: false },
  ]);
  expect(errors).toEqual(["set number", "map"]);
});
