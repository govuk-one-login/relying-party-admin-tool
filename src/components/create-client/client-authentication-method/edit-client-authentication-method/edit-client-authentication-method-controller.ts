import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../../models/form-fields.js";

export const createClientEditClientAuthenticationGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render(
      "create-client/client-authentication-method/edit-client-authentication-method/index.njk",
      {
        clientAuthenticationMethod:
          req.session.newClientConfig?.clientAuthenticationMethod,
        jwksUrl: req.session.newClientConfig?.jwksURL,
        publicKey: req.session.newClientConfig?.publicKey,
        clientSecret: req.session.newClientConfig?.clientSecret,
      }
    );
  };
};

export const createClientEditClientAuthenticationPost =
  (): ExpressRouteFunc => {
    return async (req: Request, res: Response) => {
      if (req.body[FORM_FIELDS.clientAuthenticationMethod] === "JWKS") {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "JWKS",
          jwksURL: req.body[FORM_FIELDS.jwksEndpoint],
          publicKey: undefined,
          clientSecret: undefined,
          clientTokenAuthenticationMethod: "private_key_jwt",
        };
      } else if (
        req.body[FORM_FIELDS.clientAuthenticationMethod] === "STATIC"
      ) {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "STATIC",
          publicKey: req.body[FORM_FIELDS.publicKey],
          jwksURL: undefined,
          clientSecret: undefined,
          clientTokenAuthenticationMethod: "private_key_jwt",
        };
      } else if (
        req.body[FORM_FIELDS.clientAuthenticationMethod] === "CLIENT_SECRET"
      ) {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          clientAuthenticationMethod: "CLIENT_SECRET",
          clientSecret: req.body[FORM_FIELDS.clientSecret],
          publicKey: undefined,
          jwksURL: undefined,
          clientTokenAuthenticationMethod: "client_secret_post",
        };
      }

      return saveSessionAndRedirect(
        req,
        res,
        populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
          [":serviceId"]: req.params.serviceId as string,
        })
      );
    };
  };
