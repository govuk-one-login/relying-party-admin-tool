import * as cheerio from "cheerio";
import { Test } from "supertest";
import TestAgent from "supertest/lib/agent.js";

export const getCsrfToken = async (
  agent: TestAgent,
  path: string
): Promise<string> => {
  const res = await agent.get(path);
  const token = cheerio.load(res.text)("[name=_csrf]").val();

  if (typeof token !== "string" || token === "") {
    throw new Error(
      `No CSRF token found on ${path} (status ${res.statusCode}). Does the page render a form?`
    );
  }

  return token;
};

export const submitForm = (
  agent: TestAgent,
  path: string,
  body: Record<string, string | string[] | undefined> = {}
): Test => agent.post(path).type("form").send(body);
