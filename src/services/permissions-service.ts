import { UserPermission } from "../models/permissions.js";
import { mockPermissionsService } from "./mock-permissions-service.js";

export interface PermissionsService {
  check: (
    user: string,
    permission: UserPermission,
    service: string
  ) => Promise<boolean>;
}

export const permissionsService: PermissionsService = mockPermissionsService;
