import type { Request } from "express";
import type { FormFieldName } from "../models/form-fields.js";

export const getOptionalList = (optionalList?: string[] | string): string[] => {
  let list: string[] = [];
  if (optionalList) {
    if (Array.isArray(optionalList)) {
      list = list.concat(optionalList);
    } else {
      list.push(optionalList);
    }
  }
  return list;
};

export const formValue = (
  req: Request,
  name: FormFieldName
): string | undefined => {
  const value: unknown = req.body?.[name];
  return typeof value === "string" ? value : undefined;
};

export const formValueOrEmpty = (req: Request, name: FormFieldName): string =>
  formValue(req, name) ?? "";

export const formList = (req: Request, name: FormFieldName): string[] => {
  const value: unknown = req.body?.[name];
  if (value === undefined || value === null) {
    return [];
  }
  if (Array.isArray(value)) {
    return value.map((item: unknown) => String(item));
  }
  return getOptionalList(String(value));
};
