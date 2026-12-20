import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/server/action-state";

/** Shows the result of the last server action. Errors stay on the page; they are not only toasts. */
export function FormStatus({ state }: { state: ActionState }) {
  if (state.status === "idle") return null;
  if (state.status === "success") return <Alert tone="success">{state.message}</Alert>;
  if (state.status === "error" && state.message) return <Alert tone="error" title={state.message} />;
  return null;
}
