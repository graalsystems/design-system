// SPDX-License-Identifier: Apache-2.0
// What the generated validators (data/validators.ts) share with the hand-written code.

/** One error of a schema validator (the fields of ajv's ErrorObject that validate.ts reads). */
export interface SchemaError {
  instancePath: string;
  keyword: string;
  params: Record<string, unknown>;
  message?: string;
  propertyName?: string;
}

/** A compiled schema: true when the value conforms, else the errors are left on the function. */
export interface SchemaCheck {
  (data: unknown): boolean;
  errors?: SchemaError[] | null;
}

/** The length JSON Schema counts: code points, not UTF-16 units. */
export function codePointLength(text: string): number {
  let length = 0;
  for (const _ of text) length += 1;
  return length;
}
