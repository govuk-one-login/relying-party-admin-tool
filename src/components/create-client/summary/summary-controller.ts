import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";
import { ClientEnvironment } from "../../../models/client-environment.js";
import { ClientRegistryService } from "../../../api/client-registry-service.js";
import { addClientToService } from "../../../datastores/services-data-store.js";
import { Result } from "../../../models/result.js";

export const createClientSummaryGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("create-client/summary/index.njk", {
      client: req.session.newClientConfig,
      baseUrl: populateUrlRoute(PATH_NAMES.CREATE_CLIENT, {
        [":serviceId"]: req.params.serviceId as string,
      }),
    });
  };
};

export const createClientSummaryPost = (
  clientRegistryService: ClientRegistryService
): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    const serviceId = req.params.serviceId as string;

    const clientResult = await clientRegistryService.addClientToClientRegistry(
      req.session.newClientConfig!,
      serviceId
    );

    if (!clientResult.success) {
      req.log.error(
        { err: clientResult.error, cause: clientResult.error.cause },
        "Failed to create request in Client Registry"
      );
      return res.redirect(PATH_NAMES["500_ERROR"]);
    }
    const clientResponse = clientResult.value;
    const addToServiceResult = await Result.tryAsync(() =>
      addClientToService({
        serviceId,
        clientId: clientResponse.clientId,
        env: ClientEnvironment.INTEGRATION,
        name: clientResponse.clientName,
      })
    );

    if (!addToServiceResult.success) {
      req.log.error(
        {
          err: addToServiceResult.error,
          serviceId,
          clientId: clientResponse.clientId,
        },
        "Created client in Client Registry but failed to link it to the service"
      );
      return res.redirect(PATH_NAMES["500_ERROR"]);
    }

    req.log.info(
      {
        serviceId,
        clientId: clientResponse.clientId,
      },
      `Created new client`
    );

    req.session.newClientConfig = {
      clientId: clientResponse.clientId,
    };
    return saveSessionAndRedirect(
      req,
      res,
      populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUCCESS, {
        [":serviceId"]: req.params.serviceId as string,
      })
    );
  };
};
