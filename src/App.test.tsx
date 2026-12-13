import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import App from "./App";

it("renders the main navigation", () => {
  render(
    <MemoryRouter initialEntries={["/settings"]}>
      <App />
    </MemoryRouter>,
  );
  const nav = screen.getByRole("navigation", { name: "Main" });
  for (const label of ["Today", "Library", "Vocabulary", "Reading", "Goals", "Settings"]) {
    expect(nav).toHaveTextContent(label);
  }
});
