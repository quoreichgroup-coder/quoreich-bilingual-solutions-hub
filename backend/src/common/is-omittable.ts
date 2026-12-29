import { ValidateIf } from 'class-validator';

/** Like IsOptional, but only for missing fields: an explicit null is invalid. */
export const IsOmittable = () =>
  ValidateIf((_object, value) => value !== undefined);
