import express, { Application, RequestHandler } from "express";
import session, { SessionData } from "express-session";
import { getSessionExpiry, getSessionSecret } from "../../src/config.js";
import { getSessionCookieOptions } from "../../src/config/cookie.js";
import { createApp } from "../../src/app.js";

const sessionFixture = (sessionData: Partial<SessionData>): RequestHandler => {
  return (req, _res, next) => {
    Object.assign(req.session, structuredClone(sessionData));
    next();
  };
};

export const createTestApp = async (
  sessionData: Partial<SessionData> = {}
): Promise<Application> => {
  const testApp = express();

  testApp.use(
    session({
      name: "rpat",
      saveUninitialized: false,
      secret: getSessionSecret(),
      resave: false,
      unset: "destroy",
      cookie: getSessionCookieOptions(false, getSessionExpiry()),
    })
  );
  testApp.use(sessionFixture(sessionData));
  testApp.use(await createApp());

  return testApp;
};
