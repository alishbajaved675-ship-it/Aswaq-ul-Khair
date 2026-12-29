import { z } from "zod";

export const passwordPolicyMessage =
  "Password must be at least 8 characters and include an uppercase letter, lowercase letter, number, and special character.";

export const strongPassword = z
  .string()
  .min(8, passwordPolicyMessage)
  .max(128)
  .regex(/[A-Z]/, passwordPolicyMessage)
  .regex(/[a-z]/, passwordPolicyMessage)
  .regex(/[0-9]/, passwordPolicyMessage)
  .regex(/[^A-Za-z0-9]/, passwordPolicyMessage);

export const phonePolicyMessage =
  "Phone number must start with 03 and contain exactly 11 digits.";

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^03[0-9]{9}$/, phonePolicyMessage);

export const optionalPhoneSchema = z.union([phoneSchema, z.literal("")]);

export const todayIso = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
};
