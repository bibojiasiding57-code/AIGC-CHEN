import covers from "./data/covers.json";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./components/ClickSpark", () => ({ default: ({ children }) => children }));
vi.mock("./components/SplitText", () => ({ default: ({ text }) => <h1>{text}</h1> }));
vi.mock("./hooks/useLaserFlowEnabled", () => ({ default: () => true }));
vi.mock("./components/LaserFlow", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

it("keeps the portfolio and experience usable after the laser chunk fails", async () => {
  render(<App />);
  const stage = screen.getByTestId("experience-stage");
  await waitFor(() => expect(stage.querySelector(".experience-stage__laser")).toBeEmptyDOMElement());
  expect(screen.getByRole("heading", { name: "精选作品" })).toBeVisible();
  expect(stage.querySelector(".experience-media--video img")).toHaveAttribute("src", covers["test-success"].preview);
  expect(stage.querySelector("video")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /柔光/ }));
  expect(stage).toHaveAttribute("data-mood", "soft");
});
