import { UserPermission } from "../models/permissions.js";
import { mockPermissionsService } from "./mock-permissions-service.js";

describe("mockPermissionsService", () => {
  describe("check", () => {
    it("check should return true for READER permissions", async () => {
      await expect(
        mockPermissionsService.check("", UserPermission.READER, "")
      ).resolves.toBe(true);
    });

    it("check should return true for WRITER_INT permissions", async () => {
      await expect(
        mockPermissionsService.check("", UserPermission.WRITER_INT, "")
      ).resolves.toBe(true);
    });

    it("check should return true for WRITER_PROD permissions", async () => {
      await expect(
        mockPermissionsService.check("", UserPermission.WRITER_PROD, "")
      ).resolves.toBe(true);
    });

    it("check should return true for MANAGER permissions", async () => {
      await expect(
        mockPermissionsService.check("", UserPermission.MANAGER, "")
      ).resolves.toBe(true);
    });
  });
});
