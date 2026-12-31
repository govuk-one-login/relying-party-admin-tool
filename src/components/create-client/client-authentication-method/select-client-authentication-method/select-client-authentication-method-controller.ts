import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../../models/form-fields.js";

export const createClientSelectClientAuthenticationGet =
  (): ExpressRouteFunc => {
    return async (_req: Request, res: Response) => {
      res.render(
        "create-client/client-authentication-method/select-client-authentication-method/index.njk"
      );
    };
  };

export const createClientSelectClientAuthenticationPost =
  (): ExpressRouteFunc => {
    return async (req: Request, res: Response) => {
      if (req.body[FORM_FIELDS.clientAuthenticationMethod] === "JWKS") {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "JWKS",
          jwksURL: req.body[FORM_FIELDS.jwksEndpoint],
          clientTokenAuthenticationMethod: "private_key_jwt",
        };
      } else if (
        req.body[FORM_FIELDS.clientAuthenticationMethod] === "STATIC"
      ) {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "STATIC",
          publicKey: req.body[FORM_FIELDS.publicKey],
          clientTokenAuthenticationMethod: "private_key_jwt",
        };
      } else if (
        req.body[FORM_FIELDS.clientAuthenticationMethod] === "CLIENT_SECRET"
      ) {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "CLIENT_SECRET",
          clientTokenAuthenticationMethod: "client_secret_post",
          clientSecret: req.body[FORM_FIELDS.clientSecret],
        };
      }

      return saveSessionAndRedirect(
        req,
        res,
        populateUrlRoute(PATH_NAMES.CREATE_CLIENT_ENTER_REDIRECT_URLS, {
          [":serviceId"]: req.params.serviceId as string,
        })
      );
    };
  };
