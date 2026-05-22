export const normalizePhoneNumber = (value: string) => value.replace(/[^\d+]/g, "");

export const normalizePhoneNumbers = (values: string[]) =>
  Array.from(new Set(values.map(normalizePhoneNumber).filter(Boolean)));
