import { RequestBuilder } from "../utils/test-utils/builders.js";
import {
  formList,
  formValue,
  formValueOrEmpty,
  getOptionalList,
} from "./request-helpers.js";
import { FORM_FIELDS } from "../models/form-fields.js";

describe("request helpers", () => {
  describe("getOptionalList", () => {
    it("should return list when request body has list", async () => {
      const testList = ["item-1", "item-2", "item-3"];
      const req = new RequestBuilder()
        .withBody({
          "test-list": testList,
          "something-else": "something",
        })
        .build();

      const result = getOptionalList(req.body["test-list"]);

      expect(result).toStrictEqual(testList);
    });

    it("should return empty list when request body is empty", async () => {
      const req = new RequestBuilder().withBody({}).build();

      const result = getOptionalList(req.body["test-list"]);

      expect(result).toStrictEqual([]);
    });

    it("should return list when request body has one item", async () => {
      const req = new RequestBuilder()
        .withBody({
          "test-list": "item-1",
        })
        .build();

      const result = getOptionalList(req.body["test-list"]);

      expect(result).toStrictEqual(["item-1"]);
    });
  });

  describe("formValue", () => {
    it("returns the value when the field is a string", () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.clientName]: "my client" })
        .build();

      expect(formValue(req, FORM_FIELDS.clientName)).toBe("my client");
    });

    it("returns an empty string unchanged", () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.clientName]: "" })
        .build();

      expect(formValue(req, FORM_FIELDS.clientName)).toBe("");
    });

    it("returns undefined when the field is missing", () => {
      const req = new RequestBuilder().withBody({}).build();

      expect(formValue(req, FORM_FIELDS.clientName)).toBeUndefined();
    });

    it("returns undefined when there is no body", () => {
      const req = new RequestBuilder().build();
      req.body = undefined;

      expect(formValue(req, FORM_FIELDS.clientName)).toBeUndefined();
    });

    it.each([
      ["an array", ["a", "b"]],
      ["an object", { nested: "value" }],
      ["a number", 1],
      ["a boolean", true],
      ["null", null],
    ])("returns undefined when the field is %s", (_description, value) => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.clientName]: value })
        .build();

      expect(formValue(req, FORM_FIELDS.clientName)).toBeUndefined();
    });
  });

  describe("formValueOrEmpty", () => {
    it("returns the value when the field is a string", () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.clientName]: "my client" })
        .build();

      expect(formValueOrEmpty(req, FORM_FIELDS.clientName)).toBe("my client");
    });

    it.each([
      ["missing", undefined],
      ["an array", ["a", "b"]],
      ["a number", 1],
      ["null", null],
    ])(
      "returns an empty string when the field is %s",
      (_description, value) => {
        const req = new RequestBuilder()
          .withBody({ [FORM_FIELDS.clientName]: value })
          .build();

        expect(formValueOrEmpty(req, FORM_FIELDS.clientName)).toBe("");
      }
    );
  });

  describe("formList", () => {
    it("returns the list when the field is an array of strings", () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.selectedScopes]: ["openid", "email"] })
        .build();

      expect(formList(req, FORM_FIELDS.selectedScopes)).toStrictEqual([
        "openid",
        "email",
      ]);
    });

    it("returns a one item list when the field is a single string", () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.selectedScopes]: "openid" })
        .build();

      expect(formList(req, FORM_FIELDS.selectedScopes)).toStrictEqual([
        "openid",
      ]);
    });

    it.each([
      ["missing", {}],
      ["an empty string", { [FORM_FIELDS.selectedScopes]: "" }],
      ["an empty array", { [FORM_FIELDS.selectedScopes]: [] }],
      ["null", { [FORM_FIELDS.selectedScopes]: null }],
    ])("returns an empty list when the field is %s", (_description, body) => {
      const req = new RequestBuilder().withBody(body).build();

      expect(formList(req, FORM_FIELDS.selectedScopes)).toStrictEqual([]);
    });

    it("returns an empty list when there is no body", () => {
      const req = new RequestBuilder().build();
      req.body = undefined;

      expect(formList(req, FORM_FIELDS.selectedScopes)).toStrictEqual([]);
    });

    it("converts non-string items to text so they fail list validation", () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.selectedScopes]: ["openid", { a: 1 }, 2] })
        .build();

      expect(formList(req, FORM_FIELDS.selectedScopes)).toStrictEqual([
        "openid",
        "[object Object]",
        "2",
      ]);
    });

    it("converts a non-string, non-array value to a one item list", () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.selectedScopes]: { a: 1 } })
        .build();

      expect(formList(req, FORM_FIELDS.selectedScopes)).toStrictEqual([
        "[object Object]",
      ]);
    });
  });
});
