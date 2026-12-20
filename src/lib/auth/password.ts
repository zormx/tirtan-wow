import "server-only";
import bcrypt from "bcryptjs";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from "@/lib/domain/constants";

const BCRYPT_COST = 12;

// Used to keep login timing similar when the account does not exist.
let dummyHash: string | null = null;
function getDummyHash(): string {
  dummyHash ??= bcrypt.hashSync("titan-shop-dummy-password", BCRYPT_COST);
  return dummyHash;
}

export function validatePasswordPolicy(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `رمز عبور باید حداقل ${PASSWORD_MIN_LENGTH} کاراکتر باشد.`;
  }
  if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    return `رمز عبور نباید بیشتر از ${PASSWORD_MAX_BYTES} بایت باشد.`;
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  return bcrypt.compare(password, hash ?? getDummyHash());
}
