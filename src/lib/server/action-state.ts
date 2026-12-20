// Shared result shape for server actions used with useActionState.
// Keeps field errors next to the field, and keeps submitted values for re-display.

export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  redirectTo?: string;
};

export const IDLE_STATE: ActionState = { status: "idle" };

export function errorState(message: string, fieldErrors?: Record<string, string>, values?: Record<string, string>): ActionState {
  return { status: "error", message, fieldErrors, values };
}

export function successState(message?: string): ActionState {
  return { status: "success", message };
}

/** Collects string values from FormData, excluding files. */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }
  return values;
}

/** Converts zod issues to a field => message map (first issue per field wins). */
export function zodFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
