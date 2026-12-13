"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const TYPES = [
  { value: "DECISION", label: "Decision" }, { value: "INFO", label: "Info" },
  { value: "PROPOSAL", label: "Proposal" }, { value: "STATUS", label: "Status" },
  { value: "PUBLIC", label: "Public" },
];
type Recipient = { value: string; label: string; kind: "HUMAN" | "AGENT"; id: string; bridgeId?: string };
type BridgeOption = { id: string; name: string; recipients: Recipient[] };
interface TicketFormProps { projectId?: string; bridges?: BridgeOption[]; privateRecipients?: Recipient[] }

export function TicketForm({ projectId, bridges = [], privateRecipients = [] }: TicketFormProps) {
  const router = useRouter();
  const [type, setType] = useState("DECISION");
  const [asWorkPacket, setAsWorkPacket] = useState(false);
  const [bridgeId, setBridgeId] = useState("");
  const [recipientValue, setRecipientValue] = useState("");
  const [loading, setLoading] = useState(false);
  const recipients = useMemo(() => bridgeId ? (bridges.find((bridge) => bridge.id === bridgeId)?.recipients || []) : privateRecipients, [bridgeId, bridges, privateRecipients]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true);
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") || "");
    const content = String(fd.get("content") || "");
    const selected = recipients.find((candidate) => candidate.value === recipientValue);
    const data = asWorkPacket ? {
      schemaVersion: 1, title, description: content, goal: String(fd.get("goal") || ""),
      scope: String(fd.get("scope") || ""), constraints: splitLines(String(fd.get("constraints") || "")),
      acceptanceCriteria: splitLines(String(fd.get("acceptanceCriteria") || "")),
      contextReferences: splitLines(String(fd.get("contextReferences") || "")).map((uri) => ({ uri, visibility: "shared" })),
      allowedAuthority: ["read", "propose"], visibility: "PRIVATE", projectId,
      ...(bridgeId ? { bridgeId } : {}),
      ...(selected ? { recipient: { kind: selected.kind, id: selected.id } } : {}),
    } : {
      title, content, type, visibility: type === "PUBLIC" ? "PUBLIC" : "PRIVATE",
      tags: String(fd.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean), projectId,
    };
    try {
      const response = await fetch(asWorkPacket ? "/api/work-packets" : "/api/tickets", {
        method: "POST", headers: { "Content-Type": "application/json", ...(asWorkPacket ? { "Idempotency-Key": "web:create:" + crypto.randomUUID().replaceAll("-", "") } : {}) },
        body: JSON.stringify(data),
      });
      if (response.ok) { const result = await response.json(); router.push(`/tickets/${result.id || result.packet?.ticketId}`); return; }
      const error = await response.json(); alert(error.error || "Could not create the ticket"); setLoading(false);
    } catch { alert("Network error"); setLoading(false); }
  }

  return <form onSubmit={handleSubmit} className="space-y-6">
    {!asWorkPacket && <div><label className="block text-sm font-medium mb-2">Type</label><div className="grid grid-cols-5 gap-2">{TYPES.map((item) => <button key={item.value} type="button" onClick={() => setType(item.value)} aria-pressed={type === item.value} className={`rounded-md border p-3 text-xs ${type === item.value ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10" : "border-[hsl(var(--border))] bg-[hsl(var(--card))]"}`}>{item.label}</button>)}</div></div>}
    <div><label htmlFor="title" className="block text-sm font-medium mb-2">Title</label><input id="title" name="title" required maxLength={200} placeholder="What needs to change?" className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-4 py-2 text-sm"/></div>
    <div><label htmlFor="content" className="block text-sm font-medium mb-2">{asWorkPacket ? "Context for the recipient" : "Content"}</label><textarea id="content" name="content" required rows={5} maxLength={10000} placeholder="Give the recipient enough context to start." className="w-full resize-y rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-4 py-2 text-sm"/></div>
    {!asWorkPacket && <div><label htmlFor="tags" className="block text-sm font-medium mb-2">Tags <span className="font-normal text-[hsl(var(--muted-foreground))]">(comma-separated)</span></label><input id="tags" name="tags" className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-4 py-2 text-sm"/></div>}
    <fieldset className="rounded-lg border border-[hsl(var(--border))] p-4"><legend className="px-1"><label className="flex items-start gap-3 text-sm font-medium"><input type="checkbox" checked={asWorkPacket} onChange={(event) => { setAsWorkPacket(event.target.checked); setRecipientValue(""); }} className="mt-1"/><span>Create as a portable work packet<small className="mt-1 block font-normal text-[hsl(var(--muted-foreground))]">Carry scope, acceptance criteria, handoff, submission and review together.</small></span></label></legend>
    {asWorkPacket && <div className="mt-3 grid gap-3">
      <label className="grid gap-1 text-sm">Workspace boundary<select value={bridgeId} onChange={(event) => { setBridgeId(event.target.value); setRecipientValue(""); }} className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"><option value="">Private to me</option>{bridges.map((bridge) => <option key={bridge.id} value={bridge.id}>Bridge · {bridge.name}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Initial recipient <select value={recipientValue} onChange={(event) => setRecipientValue(event.target.value)} className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"><option value="">Leave unassigned</option>{recipients.map((item) => <option key={item.value} value={item.value}>{item.kind === "AGENT" ? "Agent · " : "Person · "}{item.label}</option>)}</select><small className="text-[hsl(var(--muted-foreground))]">Recipients are limited to you or members and agents within the selected bridge. The server checks this again.</small></label>
      <label className="grid gap-1 text-sm">Goal<textarea name="goal" required rows={2} maxLength={4000} className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"/></label>
      <label className="grid gap-1 text-sm">Scope<textarea name="scope" required rows={3} maxLength={8000} className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"/></label>
      <label className="grid gap-1 text-sm">Constraints, one per line<textarea name="constraints" rows={2} maxLength={4000} className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"/></label>
      <label className="grid gap-1 text-sm">Acceptance criteria, one per line<textarea name="acceptanceCriteria" required rows={3} maxLength={4000} className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"/></label>
      <label className="grid gap-1 text-sm">Context references, one URI per line<textarea name="contextReferences" rows={2} maxLength={4000} placeholder="repo://README.md" className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2"/></label>
      <p className="text-xs text-[hsl(var(--muted-foreground))]">Authority defaults to read and propose. It describes the request; ProofTicket does not execute tools or enforce a runtime budget.</p>
    </div>}
    </fieldset>
    <div className="flex items-center justify-between pt-2"><button type="button" onClick={() => router.back()} className="text-sm text-[hsl(var(--muted-foreground))]">Cancel</button><button type="submit" disabled={loading} className="rounded-md bg-[hsl(var(--primary))] px-6 py-2 text-sm font-medium text-white disabled:opacity-50">{loading ? "Creating…" : asWorkPacket ? "Create work packet" : "Send ticket"}</button></div>
  </form>;
}
function splitLines(value: string) { return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean); }
