import { describe, expect, it } from "vitest";
import { loginSchema, signupSchema } from "@/utils/validationSchemas";

describe("auth validation", () => {
  it("rejects weak login passwords and invalid email addresses", async () => {
    await expect(loginSchema.validate({ email: "bad", password: "weak" })).rejects.toThrow();
  });

  it("requires matching signup passwords", async () => {
    await expect(signupSchema.validate({ name: "Ada", email: "ada@example.com", password: "Strong!123", reenterPassword: "Other!123" })).rejects.toThrow("Passwords must match");
  });
});
