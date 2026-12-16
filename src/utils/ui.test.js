import { describe, expect, it } from "vitest";
import { getSectionId } from "./ui";

describe("getSectionId", () => {
  it("removes the hash from an internal section link", () => {
    expect(getSectionId("#works")).toBe("works");
  });
});
