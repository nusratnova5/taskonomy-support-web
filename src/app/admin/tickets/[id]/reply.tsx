"use client";

import { useRef } from "react";
import { ActionForm } from "@/components/action-form";
import { FilePicker } from "@/components/file-picker";
import { field } from "@/components/form-styles";
import { sendAgentReply } from "../../actions";

export function AgentReply({ ticketId, saved }: { ticketId: number; saved: { id: number; title: string; body: string }[] }) {
  const text = useRef<HTMLTextAreaElement>(null);

  function insert(id: string) {
    const reply = saved.find((r) => String(r.id) === id);
    const box = text.current;
    if (!reply || !box) return;
    box.value = box.value ? `${box.value}\n\n${reply.body}` : reply.body;
    box.focus();
  }

  return (
    <ActionForm action={sendAgentReply} submit="Send" done="Saved.">
      <input type="hidden" name="id" value={ticketId} />
      {saved.length > 0 && (
        <label className="block">
          Insert a saved reply
          <select defaultValue="" onChange={(e) => { insert(e.target.value); e.target.value = ""; }} className={field}>
            <option value="">Choose…</option>
            {saved.map((reply) => <option key={reply.id} value={reply.id}>{reply.title}</option>)}
          </select>
        </label>
      )}
      <label className="block">
        Message
        <textarea ref={text} name="body" required rows={6} maxLength={10000} className={field} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="internal" /> Internal note (the customer never sees it)
      </label>
      <FilePicker />
    </ActionForm>
  );
}
