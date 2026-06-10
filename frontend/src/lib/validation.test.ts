import { describe, expect, it } from "vitest";
import { validateUploadFile } from "./validation";

describe("validateUploadFile", () => {
  it("rejects unsupported types", () => {
    const file = new File(["x"], "a.txt", { type: "text/plain" });
    expect(validateUploadFile(file)).toMatch(/PNG/);
  });

  it("accepts jpeg", () => {
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });
    expect(validateUploadFile(file)).toBeNull();
  });
});
