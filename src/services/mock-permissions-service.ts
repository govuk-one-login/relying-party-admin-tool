import { UserPermission } from "../models/permissions.js";
import { PermissionsService } from "./permissions-service.js";

export const mockPermissionsService: PermissionsService = {
  check: async (
    _user: string,
    _permission: UserPermission,
    _service: string
  ): Promise<boolean> => {
    return true;
  },
};
