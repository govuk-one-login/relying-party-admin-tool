import type { Request, Response } from "express";
import { PATH_NAMES } from "../../../app.constants.js";
import { ExpressRouteFunc } from "../../../types.js";
import { populateUrlRoute } from "../../../utils/populate-url-route.js";
import { saveSessionAndRedirect } from "../../../utils/save-session-and-redirect.js";
import { getOptionalList } from "../../../helpers/request-helpers.js";
import { FORM_FIELDS } from "../../../models/form-fields.js";

export const createClientSelectLevelsOfConfidenceGet = (): ExpressRouteFunc => {
  return async (req: Request, res: Response) => {
    res.render("create-client/select-levels-of-confidence/index.njk");
  };
};

export const createClientSelectLevelsOfConfidencePost =
  (): ExpressRouteFunc => {
    return async (req: Request, res: Response) => {
      const locs = getOptionalList(req.body[FORM_FIELDS.selectedLocs]);
      req.session.newClientConfig = {
        ...req.session.newClientConfig,
        locs,
      };
      return saveSessionAndRedirect(
        req,
        res,
        populateUrlRoute(PATH_NAMES.CREATE_CLIENT_SUMMARY, {
          [":serviceId"]: req.params.serviceId as string,
        })
      );
    };
  };
