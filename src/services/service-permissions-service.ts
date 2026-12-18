import { getServicesByServiceIds } from "../datastores/services-data-store.js";
import { getServicesWithRelationForUser } from "../datastores/user-permissions-data-store.js";
import { UserPermission } from "../models/permissions.js";
import { Service } from "../models/service.js";

export const getServicesUserCanView = async (
  userId: string
): Promise<Service[]> => {
  const serviceIds = await getServicesWithRelationForUser(
    userId,
    UserPermission.READER
  );

  return getServicesByServiceIds(serviceIds);
};

export const getServicesUserCanEdit = async (
  userId: string
): Promise<Service[]> => {
  const serviceIdsInt = await getServicesWithRelationForUser(
    userId,
    UserPermission.WRITER_INT
  );
  const serviceIdsProd = await getServicesWithRelationForUser(
    userId,
    UserPermission.WRITER_PROD
  );

  return getServicesByServiceIds(serviceIdsInt.concat(serviceIdsProd));
};
