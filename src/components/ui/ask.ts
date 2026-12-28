import { buttonClass } from "@/components/ui/button";

type Options = {
  /** The words on the button that goes ahead. */
  yes?: string;
  /** Something that cannot be undone: the button is red. */
  danger?: boolean;
};

const button = (label: string, className: string) => {
  const element = document.createElement("button");
  element.type = "button";
  element.className = className;
  element.textContent = label;
  return element;
};

/**
 * Asks before something that cannot be taken back, in a dialog that looks like the rest of the site.
 * Resolves true when they agree, false when they cancel, press Escape or click outside.
 * Cancel has the focus, so Enter does not go ahead by mistake.
 */
export function ask(question: string, { yes = "Confirm", danger = false }: Options = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "panel m-auto w-[min(26rem,calc(100%-1.5rem))] rounded-panel border border-border bg-surface p-6 text-foreground shadow-float backdrop:bg-black/50";
    dialog.setAttribute("aria-labelledby", "ask-question");

    const text = document.createElement("p");
    text.id = "ask-question";
    text.className = "text-base";
    text.textContent = question;

    const row = document.createElement("div");
    row.className = "mt-6 flex flex-wrap justify-end gap-3";
    const cancel = button("Cancel", buttonClass("secondary"));
    const go = button(yes, danger ? `${buttonClass("primary")} bg-danger! text-danger-foreground` : buttonClass("primary"));
    row.append(cancel, go);
    dialog.append(text, row);

    let agreed = false;
    cancel.onclick = () => dialog.close();
    go.onclick = () => {
      agreed = true;
      dialog.close();
    };
    // A click on the dark part around the box.
    dialog.onclick = (event) => event.target === dialog && dialog.close();
    dialog.onclose = () => {
      resolve(agreed);
      // After it has faded out.
      setTimeout(() => dialog.remove(), 250);
    };
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
  });
}
