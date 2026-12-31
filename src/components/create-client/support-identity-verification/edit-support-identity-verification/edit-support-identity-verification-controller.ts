import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../../app.constants.js";
import { ExpressRouteFunc } from "../../../../types.js";
import { populateUrlRoute } from "../../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../../utils/save-session-and-redirect.js";
import { FORM_FIELDS } from "../../../../models/form-fields.js";

export const createClientEditIsIdentityVerificationSupportedGet =
  (): ExpressRouteFunc => {
    return async (req: Request, res: Response) => {
      res.render(
        "create-client/support-identity-verification/edit-support-identity-verification/index.njk",
        {
          supportIdentityVerification:
            req.session.newClientConfig?.isIdentityVerificationSupported?.toString(),
        }
      );
    };
  };

export const createClientEditIsIdentityVerificationSupportedPost =
  (): ExpressRouteFunc => {
    return async (req: Request, res: Response) => {
      if (
        req.body[FORM_FIELDS.supportIdentityVerification] ===
        req.session.newClientConfig?.isIdentityVerificationSupported?.toString()
      ) {
        return saveSessionAndRedirect(
          req,
          res,
          populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
            [":serviceId"]: req.params.serviceId as string,
          })
        );
      }
      if (req.body[FORM_FIELDS.supportIdentityVerification] === "true") {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          isIdentityVerificationSupported: true,
          locs: undefined,
        };
        return saveSessionAndRedirect(
          req,
          res,
          populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SELECT_CLAIMS, {
            [":serviceId"]: req.params.serviceId as string,
          })
        );
      } else {
        req.session.newClientConfig = {
          ...req.session.newClientConfig,
          isIdentityVerificationSupported: false,
          locs: ["P0"],
          landingPageUrl: undefined,
          claims: undefined,
        };
        return saveSessionAndRedirect(
          req,
          res,
          populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
            [":serviceId"]: req.params.serviceId as string,
          })
        );
      }
    };
  };
