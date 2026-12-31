import { FieldError } from "../utils/types.js";
import { RequestBuilder } from "../utils/test-utils/builders.js";
import {
  formList,
  formValue,
  formValueOrEmpty,
} from "../helpers/request-helpers.js";
import { FORM_FIELDS } from "../models/form-fields.js";
import {
  FieldValidator,
  FieldValidatorChain,
  allFields,
  bodyField,
  optional,
  rule,
  when,
} from "./validator.js";

describe("custom validator tests", () => {
  describe("Validator tests", () => {
    const abcValidator = rule(
      (input: string) => input.includes("abc"),
      "String does not contain abc"
    );

    const defValidator = rule(
      (input: string) => input.includes("def"),
      "String does not contain def"
    );

    const xyzValidator = rule(
      (input: string) => input.includes("xyz"),
      "String does not contain xyz"
    );

    const allCapsValidator = rule(
      (input: string) => input === input.toUpperCase(),
      "String is not all caps"
    );

    it("should return valid result if one condition passed", async () => {
      const inputString = "test-abc";
      const result = await abcValidator.validate(inputString);

      expect(result).toBeValid();
    });

    it("should return invalid result with reason if one condition failed", async () => {
      const validator = abcValidator.and(defValidator);

      const inputString = "test-def";
      const result = await validator.validate(inputString);

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidErrors(["String does not contain abc"]);
    });

    it("should return only the first error if multiple conditions failed", async () => {
      const validator = abcValidator.and(defValidator).and(xyzValidator);

      const inputString = "test-ghi";
      const result = await validator.validate(inputString);

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidErrors(["String does not contain abc"]);
    });

    it("should consider multiple validation chains", async () => {
      const validator = allCapsValidator.or(
        abcValidator.and(defValidator).and(xyzValidator)
      );

      const inputString = "ghi";
      const result = await validator.validate(inputString);

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidErrors([
        "String is not all caps",
        "String does not contain abc",
      ]);
    });

    it("should not run later validators once one has failed", async () => {
      const laterRule = vi.fn((input: string) => input.includes("def"));
      const validator = abcValidator.and(rule(laterRule, "Unexpected"));

      const result = await validator.validate("test-def");

      expect(result).toHaveInvalidErrors(["String does not contain abc"]);
      expect(laterRule).not.toHaveBeenCalled();
    });

    it("should run the next validator when the first passes", async () => {
      const laterRule = vi.fn((input: string) => input.includes("def"));
      const validator = abcValidator.and(rule(laterRule, "Unexpected"));

      const result = await validator.validate("test-abc");

      expect(result).toHaveInvalidErrors(["Unexpected"]);
      expect(laterRule).toHaveBeenCalledWith("test-abc");
    });

    it("should not repeat an identical error from both sides of an or", async () => {
      const sameMessage = "String does not contain abc or def";
      const validator = rule(
        (input: string) => input.includes("abc"),
        sameMessage
      ).or(rule((input: string) => input.includes("def"), sameMessage));

      const result = await validator.validate("test-ghi");

      expect(result).toHaveInvalidErrors([sameMessage]);
    });

    it("should keep different errors from both sides of an or", async () => {
      const result = await abcValidator.or(defValidator).validate("test-ghi");

      expect(result).toHaveInvalidErrors([
        "String does not contain abc",
        "String does not contain def",
      ]);
    });

    it("should consider optional validation chains", async () => {
      const validator = when((input: string) => input.length > 0, abcValidator);

      const inputString = "";
      const result = await validator.validate(inputString);

      expect(result).toBeValid();
    });
  });

  describe("FieldValidator tests", () => {
    const abcValidator = rule(
      (input: string) => input.includes("abc"),
      "String does not contain abc"
    );

    const defValidator = rule(
      (input: string) => input.includes("def"),
      "String does not contain def"
    );

    const xyzValidator = rule(
      (input: string) => input.includes("xyz"),
      "String does not contain xyz"
    );

    const allCapsValidator = rule(
      (input: string) => input === input.toUpperCase(),
      "String is not all caps"
    );

    it("should return valid result if one condition passed", async () => {
      const inputString = "test-abc";
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(abcValidator, fieldName);
      const result = await fieldValidator.validate(inputString);

      expect(result).toBeValid();
    });

    it("should return invalid result with reason if one condition failed", async () => {
      const validator = abcValidator.and(defValidator);
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);

      const inputString = "test-def";
      const result = await fieldValidator.validate(inputString);

      const expectFieldError: FieldError = {
        fieldName,
        text: ["String does not contain abc"],
      };

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([expectFieldError]);
    });

    it("should return only the first error if multiple conditions failed", async () => {
      const validator = abcValidator.and(defValidator).and(xyzValidator);
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);

      const inputString = "test-ghi";
      const result = await fieldValidator.validate(inputString);

      const expectFieldError: FieldError = {
        fieldName,
        text: ["String does not contain abc"],
      };

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([expectFieldError]);
    });

    it("should consider multiple validation chains", async () => {
      const validator = allCapsValidator.or(
        abcValidator.and(defValidator).and(xyzValidator)
      );
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);

      const inputString = "ghi";
      const result = await fieldValidator.validate(inputString);

      const expectFieldError: FieldError = {
        fieldName,
        text: ["String is not all caps", "String does not contain abc"],
      };

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([expectFieldError]);
    });

    it("should consider optional validation chains", async () => {
      const validator = when((input: string) => input.length > 0, abcValidator);
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);

      const inputString = "";
      const result = await fieldValidator.validate(inputString);

      expect(result).toBeValid();
    });
  });

  describe("FieldValidatorChain tests", () => {
    const abcValidator = rule(
      (input: string) => input.includes("abc"),
      "String does not contain abc"
    );

    const defValidator = rule(
      (input: string) => input.includes("def"),
      "String does not contain def"
    );

    const xyzValidator = rule(
      (input: string) => input.includes("xyz"),
      "String does not contain xyz"
    );

    const allCapsValidator = rule(
      (input: string) => input === input.toUpperCase(),
      "String is not all caps"
    );

    it("should return valid result if one condition passed", async () => {
      const inputString = "test-abc";
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(abcValidator, fieldName);
      const fieldValidatorChain = new FieldValidatorChain([fieldValidator]);
      const result = await fieldValidatorChain.validate(inputString);

      expect(result).toBeValid();
    });

    it("should return invalid result with reason if one condition failed", async () => {
      const validator = abcValidator.and(defValidator);
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);
      const fieldValidatorChain = new FieldValidatorChain([fieldValidator]);

      const inputString = "test-def";
      const result = await fieldValidatorChain.validate(inputString);

      const expectFieldError: FieldError = {
        fieldName,
        text: ["String does not contain abc"],
      };

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([expectFieldError]);
    });

    it("should return only the first error if multiple conditions failed", async () => {
      const validator = abcValidator.and(defValidator).and(xyzValidator);
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);
      const fieldValidatorChain = new FieldValidatorChain([fieldValidator]);

      const inputString = "test-ghi";
      const result = await fieldValidatorChain.validate(inputString);

      const expectFieldError: FieldError = {
        fieldName,
        text: ["String does not contain abc"],
      };

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([expectFieldError]);
    });

    it("should consider multiple validation chains", async () => {
      const validator = allCapsValidator.or(
        abcValidator.and(defValidator).and(xyzValidator)
      );
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);
      const fieldValidatorChain = new FieldValidatorChain([fieldValidator]);

      const inputString = "ghi";
      const result = await fieldValidatorChain.validate(inputString);

      const expectFieldError: FieldError = {
        fieldName,
        text: ["String is not all caps", "String does not contain abc"],
      };

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([expectFieldError]);
    });

    it("should consider optional validation chains", async () => {
      const validator = when((input: string) => input.length > 0, abcValidator);
      const fieldName = "test-field-name";
      const fieldValidator = new FieldValidator(validator, fieldName);
      const fieldValidatorChain = new FieldValidatorChain([fieldValidator]);

      const inputString = "";
      const result = await fieldValidatorChain.validate(inputString);

      expect(result).toBeValid();
    });

    it("should consider multiple FieldValidator validation chains", async () => {
      type TestType = {
        chain: string;
        caps: string;
      };
      const chainValidator = abcValidator.and(defValidator).and(xyzValidator);
      const allCapsFieldName = "all-caps-validator";
      const chainFieldName = "chain-validator";
      const allCapsFieldValidator = new FieldValidator(
        allCapsValidator.adaptedFrom((testType: TestType) => testType.caps),
        allCapsFieldName
      );
      const chainFieldValidator = new FieldValidator(
        chainValidator.adaptedFrom((testType: TestType) => testType.chain),
        chainFieldName
      );
      const fieldValidatorChain = allFields(
        allCapsFieldValidator,
        chainFieldValidator
      );

      const input: TestType = {
        chain: "ghi",
        caps: "not-caps",
      };
      const result = await fieldValidatorChain.validate(input);

      const expectFieldError: FieldError[] = [
        {
          fieldName: allCapsFieldName,
          text: ["String is not all caps"],
        },
        {
          fieldName: chainFieldName,
          text: ["String does not contain abc"],
        },
      ];

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors(expectFieldError);
    });

    it("should consider multiple FieldValidator and FieldValidatorChain validation chains", async () => {
      type TestType = {
        abc: string;
        def: string;
        caps: string;
      };
      const allCapsFieldName = "all-caps-validator";
      const abcFieldName = "abc-validator";
      const defFieldName = "def-validator";
      const allCapsFieldValidator = new FieldValidator(
        allCapsValidator.adaptedFrom((testType: TestType) => testType.caps),
        allCapsFieldName
      );
      const abcFieldValidator = new FieldValidator(
        abcValidator.adaptedFrom((testType: TestType) => testType.abc),
        abcFieldName
      );
      const defFieldValidator = new FieldValidator(
        defValidator.adaptedFrom((testType: TestType) => testType.def),
        defFieldName
      );
      const fieldValidatorChain = allFields(
        allCapsFieldValidator,
        abcFieldValidator,
        defFieldValidator
      );

      const input: TestType = {
        abc: "def",
        def: "abc",
        caps: "not-caps",
      };
      const result = await fieldValidatorChain.validate(input);

      const expectFieldError: FieldError[] = [
        {
          fieldName: allCapsFieldName,
          text: ["String is not all caps"],
        },
        {
          fieldName: abcFieldName,
          text: ["String does not contain abc"],
        },
        {
          fieldName: defFieldName,
          text: ["String does not contain def"],
        },
      ];

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors(expectFieldError);
    });
  });

  describe("bodyField tests", () => {
    const notEmpty = rule((input: string) => input !== "", "Value is required");

    it("should read the named field from the request body as a string", async () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.clientName]: "my client" })
        .build();

      const result = await bodyField(
        FORM_FIELDS.clientName,
        notEmpty,
        formValueOrEmpty
      ).validate(req);

      expect(result).toBeValid();
    });

    it("should report errors against the field name", async () => {
      const req = new RequestBuilder().withBody({}).build();

      const result = await bodyField(
        FORM_FIELDS.clientName,
        notEmpty,
        formValueOrEmpty
      ).validate(req);

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([
        { fieldName: FORM_FIELDS.clientName, text: ["Value is required"] },
      ]);
    });

    it("should use the given reader, so an optional validator receives undefined when the field is missing", async () => {
      const req = new RequestBuilder().withBody({}).build();

      const result = await bodyField(
        FORM_FIELDS.landingPageUrl,
        optional(notEmpty),
        formValue
      ).validate(req);

      expect(result).toBeValid();
    });

    it("should use the given reader to read a list", async () => {
      const atLeastTwo = rule(
        (input: string[]) => input.length >= 2,
        "Select at least two"
      );
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.selectedScopes]: ["openid"] })
        .build();

      const result = await bodyField(
        FORM_FIELDS.selectedScopes,
        atLeastTwo,
        formList
      ).validate(req);

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([
        {
          fieldName: FORM_FIELDS.selectedScopes,
          text: ["Select at least two"],
        },
      ]);
    });
  });

  describe("allFields tests", () => {
    it("should be valid when every field validator is valid", async () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.clientName]: "a", [FORM_FIELDS.channel]: "b" })
        .build();
      const notEmpty = rule((input: string) => input !== "", "Required");

      const result = await allFields(
        bodyField(FORM_FIELDS.clientName, notEmpty, formValueOrEmpty),
        bodyField(FORM_FIELDS.channel, notEmpty, formValueOrEmpty)
      ).validate(req);

      expect(result).toBeValid();
    });

    it("should collect errors from every failing field validator, in order", async () => {
      const req = new RequestBuilder()
        .withBody({ [FORM_FIELDS.channel]: "b" })
        .build();
      const notEmpty = rule((input: string) => input !== "", "Required");

      const result = await allFields(
        bodyField(FORM_FIELDS.clientName, notEmpty, formValueOrEmpty),
        bodyField(FORM_FIELDS.channel, notEmpty, formValueOrEmpty),
        bodyField(FORM_FIELDS.serviceType, notEmpty, formValueOrEmpty)
      ).validate(req);

      expect(result).toBeInvalid();
      expect(result).toHaveInvalidFieldErrors([
        { fieldName: FORM_FIELDS.clientName, text: ["Required"] },
        { fieldName: FORM_FIELDS.serviceType, text: ["Required"] },
      ]);
    });
  });
});
