import type express from "express";
import nunjucks from "nunjucks";
import { isDeployedEnv } from "../config.js";

export const configureNunjucks = (
  app: express.Application,
  viewsPath: string[]
): nunjucks.Environment => {
  const nunjucksEnv: nunjucks.Environment = nunjucks.configure(viewsPath, {
    autoescape: true,
    express: app,
    noCache: !isDeployedEnv(),
  });
  nunjucksEnv.addGlobal("govukRebrand", true);

  return nunjucksEnv;
};
