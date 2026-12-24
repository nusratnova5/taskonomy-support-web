import { markSolved } from "@/app/community/actions";
import { ActionForm } from "@/components/action-form";

/** For the person who asked, on a public and a private ticket alike. */
export const MarkSolved = ({ id }: { id: number }) => (
  <ActionForm inline action={markSolved} submit="Mark as solved" size="md">
    <input type="hidden" name="id" value={id} />
  </ActionForm>
);
