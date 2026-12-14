import express from "express";
import { PATH_NAMES } from "../app.constants.js";
import { serviceGet } from "../components/service/service-controller.js";
import { validateServiceRequest } from "../components/create-service/create-service-validation.js";
import { createServicePost } from "../components/create-service/create-service-controller.js";
import { servicesGet } from "../components/services/services-controller.js";
import {
  checkManagerPermissionsMiddleware,
  checkReaderPermissionsMiddleware,
} from "../middleware/permissions-check-middleware.js";
import { serviceExistsMiddleware } from "../middleware/check-service-exists-middleware.js";
import { goLiveGet } from "../components/service/go-live/go-live-controller.js";

const router = express.Router();

router.get(PATH_NAMES.SERVICES, servicesGet());

router.get(PATH_NAMES.CREATE_SERVICE, (_req, res) => {
  res.render("create-service/index.njk");
});

router.post(
  PATH_NAMES.CREATE_SERVICE,
  validateServiceRequest(),
  createServicePost()
);

router.get(
  PATH_NAMES.GO_LIVE,
  serviceExistsMiddleware,
  checkManagerPermissionsMiddleware,
  goLiveGet()
);

router.get(
  PATH_NAMES.SERVICE,
  serviceExistsMiddleware,
  checkReaderPermissionsMiddleware,
  serviceGet()
);

export { router as servicesRouter };
