import { rateTicket } from "@/app/tickets/actions";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { sectionGap } from "@/components/ui/styles";

/** For the person who asked, once their ticket is solved or closed. */
export function Rating({ id, rating }: { id: number; rating: number | null }) {
  return (
    <div className={`${sectionGap} border-t border-border pt-6`}>
      {rating ? (
        <p>You rated this {rating} out of 5. Thank you.</p>
      ) : (
        <ActionForm action={rateTicket} submit="Send rating">
          <input type="hidden" name="id" value={id} />
          <fieldset>
            <legend>How was our help? 1 is poor, 5 is great.</legend>
            <div className="mt-2 flex gap-4">
              {[1, 2, 3, 4, 5].map((score) => (
                <label key={score} className="flex items-center gap-1">
                  <input type="radio" name="rating" value={score} required /> {score}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            Comment (optional)
            <textarea name="comment" rows={2} maxLength={1000} className={field} />
          </label>
        </ActionForm>
      )}
    </div>
  );
}
