import express, { Application } from "express";
import { indexRouter } from "./routes/index.js";
import { fileURLToPath } from "url";
import path, { dirname } from "path";
import { configureNunjucks } from "./config/nunjucks.js";
import { logger, loggerMiddleware } from "./utils/logger.js";
import { frontendVitalSignsInit } from "@govuk-one-login/frontend-vital-signs";
import {
  getProductPagesBaseUrl,
  getSessionExpiry,
  getSessionSecret,
  getVitalSignsIntervalSeconds,
  isDeployedEnv,
  isLocalEnv,
} from "./config.js";
import { Server } from "http";
import { applyOverloadProtection } from "./middleware/overload-protection-middleware.js";
import { healthcheckRouter } from "./components/healthcheck/healthcheck-routes.js";
import { servicesRouter } from "./routes/services-router.js";
import { createClientRouter } from "./routes/create-client-router.js";
import session from "express-session";
import { clientErrorRouter } from "./routes/client-error-router.js";
import { setLocalVarsMiddleware } from "./middleware/set-local-vars-middleware.js";
import { getSessionStore } from "./datastores/session-data-store.js";
import { getSessionCookieOptions } from "./config/cookie.js";
import { jwksRouter } from "./routes/jwks-router.js";
import { editClientRouter } from "./routes/edit-client-router.js";
import helmet from "helmet";
import { helmetConfiguration } from "./config/helmet.js";
import { csrfSynchronisedProtection } from "./config/csrf.js";
import { csrfMiddleware } from "./middleware/csrf-middleware.js";
import { csrfErrorHandler } from "./handler/csrf-error-handler.js";
import { errorHandler } from "./handler/error-handler.js";
import { sanitizeRequestMiddleware } from "./middleware/sanitize-request-middleware.js";
import { noCacheMiddleware } from "./middleware/no-cache-middleware.js";
import { checkAuthMiddleware } from "./middleware/check-auth-middleware.js";
import { callbackController } from "./components/oidc/callback.js";
import { PATH_NAMES } from "./app.constants.js";
import { clientRouter } from "./routes/clients-router.js";

const __filename = fileURLToPath(import.meta.url);

const __dirname = dirname(__filename);

const APP_VIEWS = [
  path.join(__dirname, "components"),
  path.resolve("node_modules/govuk-frontend/dist"),
  path.resolve("node_modules/@govuk-one-login/"),
];

const createApp = async (): Promise<express.Application> => {
  const app: express.Application = express();
  const isDeployedEnvironment = isDeployedEnv();

  app.enable("trust proxy");

  app.use(loggerMiddleware);

  if (isDeployedEnvironment) {
    const protect = applyOverloadProtection(isDeployedEnvironment);
    app.use(protect);
  }

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Define the healthcheck and static routes first
  // Do not define a route or middleware before these unless there's a very good reason
  app.use(healthcheckRouter);
  app.use(jwksRouter);

  app.use(
    "/assets",
    express.static(
      path.resolve("node_modules/govuk-frontend/dist/govuk/assets"),
      { maxAge: isLocalEnv() ? "0" : "1y" }
    )
  );

  app.use(
    "/public",
    express.static(path.join(__dirname, "public"), {
      maxAge: isLocalEnv() ? "0" : "1y",
    })
  );

  // Use in-memory sessions when running locally
  const sessionStore = isLocalEnv() ? undefined : getSessionStore();

  app.use(
    session({
      name: "rpat",
      store: sessionStore,
      saveUninitialized: false,
      secret: getSessionSecret(),
      resave: false,
      unset: "destroy",
      cookie: getSessionCookieOptions(
        isDeployedEnvironment,
        getSessionExpiry()
      ),
    })
  );

  app.locals.sessionStore = sessionStore;
  app.locals.productPagesBaseUrl = getProductPagesBaseUrl();

  app.use(setLocalVarsMiddleware);

  app.use((req, _res, next) => {
    req.log = req.log.child({
      sessionId: req.sessionID,
      // TODO: add userID when logged in
    });
    next();
  });

  app.set("nunjucksEngine", configureNunjucks(app, APP_VIEWS));
  app.use((req, res, next) => {
    const engine = res.app.get("nunjucksEngine");
    engine.addGlobal("request", req);
    engine.addGlobal("response", res);
    next();
  });

  app.use(noCacheMiddleware);

  app.use(helmet(helmetConfiguration));

  // Must be added to the app after the session is set up and before the routers
  app.use(csrfSynchronisedProtection);
  app.post("/*splat", sanitizeRequestMiddleware);
  app.use(csrfMiddleware);

  app.use(indexRouter);
  // callback before check auth as it needs to be accessible
  // to un-authenticated users to prevent an infinte redirect loop
  app.get(PATH_NAMES.CALLBACK, callbackController);

  app.get(PATH_NAMES["500_ERROR"], (_req, res) => {
    res.status(500);
    res.render("common/errors/500.njk");
  });

  // all routes below this require the user to be authenticated
  app.use(checkAuthMiddleware);
  app.use(servicesRouter);
  app.use(createClientRouter);
  app.use(clientRouter);
  app.use(editClientRouter);

  // Router for all previously used URLs, that we want to redirect on
  // No URL left behind policy
  app.use(clientErrorRouter);

  app.use(csrfErrorHandler);
  // Must be last: catches anything the routers and other handlers pass on
  app.use(errorHandler);

  return app;
};

const startServer = async (
  app: Application
): Promise<{
  server: Server;
  closeServer: (callback?: (err?: Error) => void) => Promise<void>;
}> => {
  const port: number | string = process.env.PORT || 6001;

  const server = await new Promise<Server>((resolve) => {
    const server = app
      .listen(port, () => {
        logger.info(`Server listening on port ${port}`);
        app.emit("appStarted");
        resolve(server);
      })
      .on("error", (error: Error) => {
        logger.error(`Unable to start server because of ${error.message}`);
      });

    server.keepAliveTimeout = 61 * 1000;
    server.headersTimeout = 91 * 1000;
  });

  const stopVitalSigns = frontendVitalSignsInit(server, {
    staticPaths: [/^\/assets\/.*/, /^\/public\/.*/],
    interval: getVitalSignsIntervalSeconds() * 1000,
    logLevel: "warn",
  });

  const closeServer = async (): Promise<void> => {
    if (stopVitalSigns) {
      stopVitalSigns();
      logger.info(`vital-signs stopped`);
    }
    await new Promise<void>((res, rej) =>
      server.close((err) => (err ? rej(err) : res()))
    );
  };

  return { server, closeServer };
};

const shutdownProcess =
  (closeServer: () => Promise<void>) => async (): Promise<void> => {
    try {
      logger.info("closing server");
      await closeServer();
      logger.info("server closed");
      process.exit(0);
    } catch (error) {
      logger.error(error, "error closing server");
      process.exit(1);
    }
  };

export { createApp, startServer, shutdownProcess };
