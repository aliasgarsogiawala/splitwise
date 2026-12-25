/**
 * Read an environment variable at the moment it is needed, so the app still
 * builds before every service has a key.
 *
 * Write the value out at the call site instead of looking it up by name: Next.js
 * only inlines NEXT_PUBLIC_ variables into browser code when spelled in full.
 */
export function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Add it to .env.local (see .env.example).`,
    );
  }
  return value;
}
