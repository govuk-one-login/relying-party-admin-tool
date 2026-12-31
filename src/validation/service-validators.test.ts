import { enterServiceNameFieldValidator } from "./service-validators.js";
import { RequestBuilder } from "../utils/test-utils/builders.js";

describe("create service field validators", () => {
  describe("enterServiceNameFieldValidator", () => {
    it("should pass validation with valid service name", async () => {
      const req = new RequestBuilder()
        .withBody({
          name: "my service",
        })
        .build();

      const result = await enterServiceNameFieldValidator.validate(req);

      expect(result).toBeValid();
    });

    it("should fail validation when name is empty", async () => {
      const req = new RequestBuilder()
        .withBody({
          name: "",
        })
        .build();

      const result = await enterServiceNameFieldValidator.validate(req);

      expect(result).toHaveInvalidFieldErrors([
        {
          fieldName: "name",
          text: [
            "Enter your service name",
            "Your service name must only use ASCII characters",
          ],
        },
      ]);
    });

    it("should fail validation when name exceeds 255 characters", async () => {
      const longName = "a".repeat(256);
      const req = new RequestBuilder()
        .withBody({
          name: longName,
        })
        .build();

      const result = await enterServiceNameFieldValidator.validate(req);

      // because ascii regex also has 255 limit
      expect(result).toHaveInvalidFieldErrors([
        {
          fieldName: "name",
          text: [
            "Your service name must be less than 255 characters long",
            "Your service name must only use ASCII characters",
          ],
        },
      ]);
    });

    it("should fail validation when name has non-ascii characters", async () => {
      const req = new RequestBuilder()
        .withBody({
          name: "🆕 service",
        })
        .build();

      const result = await enterServiceNameFieldValidator.validate(req);

      expect(result).toHaveInvalidFieldErrors([
        {
          fieldName: "name",
          text: ["Your service name must only use ASCII characters"],
        },
      ]);
    });
  });
});
