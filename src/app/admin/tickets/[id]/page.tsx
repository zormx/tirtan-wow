import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { TICKET_STATUS_LABELS, TICKET_CATEGORY_LABELS } from "@/lib/domain/labels";
import { TICKET_STATUSES } from "@/lib/domain/constants";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select, Textarea } from "@/components/ui/input";
import { ActionForm } from "@/components/admin/action-form";
import { adminTicketNote, adminTicketReply, adminTicketStatus } from "@/features/admin/actions";

export const metadata = { title: "جزئیات تیکت" };
export const dynamic = "force-dynamic";

export default async function AdminTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("/admin/tickets", "tickets");
  const { id } = await params;
  const ticket = await db.ticket.findUnique({
    where: { id },
    include: {
      user: { select: { displayName: true, email: true, phone: true } },
      messages: { orderBy: { createdAt: "asc" } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!ticket) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl">{ticket.subject}</h1>
        <p className="text-sm text-muted">
          <span dir="ltr">{ticket.code}</span> · {TICKET_CATEGORY_LABELS[ticket.category] ?? ticket.category} · {ticket.user.displayName ?? ticket.user.email ?? ticket.user.phone ?? "کاربر"}
        </p>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">گفتگو</h2>
        {ticket.messages.length === 0 ? <p className="text-sm text-muted">پیامی ثبت نشده است.</p> : null}
        <ul className="flex flex-col gap-3">
          {ticket.messages.map((message) => (
            <li key={message.id} className={`rounded-control border border-line p-3 ${message.authorRole === "STAFF" ? "bg-elevated" : "bg-bg"}`}>
              <p className="text-xs font-semibold text-muted">{message.authorRole === "STAFF" ? "پشتیبانی" : "کاربر"} · {formatDateTime(message.createdAt)}</p>
              <p className="mt-2 whitespace-pre-wrap leading-7">{message.body}</p>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-lg">پاسخ به کاربر</h2>
          <ActionForm action={adminTicketReply} submitLabel="ارسال پاسخ">
            <input type="hidden" name="ticketId" value={ticket.id} />
            <Field label="متن پاسخ" htmlFor="reply-body">
              <Textarea id="reply-body" name="body" rows={4} maxLength={4000} required />
            </Field>
          </ActionForm>
        </Card>
        <Card className="flex flex-col gap-4">
          <h2 className="text-lg">وضعیت تیکت</h2>
          <ActionForm action={adminTicketStatus} submitLabel="ثبت وضعیت">
            <input type="hidden" name="ticketId" value={ticket.id} />
            <Field label="وضعیت" htmlFor="ticket-status">
              <Select id="ticket-status" name="status" defaultValue={ticket.status}>
                {TICKET_STATUSES.map((value) => <option key={value} value={value}>{TICKET_STATUS_LABELS[value]}</option>)}
              </Select>
            </Field>
          </ActionForm>
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">یادداشت داخلی</h2>
        <p className="text-sm text-muted">این یادداشت‌ها فقط برای کارکنان است و هرگز به کاربر نمایش داده نمی‌شود.</p>
        <ActionForm action={adminTicketNote} submitLabel="ثبت یادداشت">
          <input type="hidden" name="ticketId" value={ticket.id} />
          <Field label="متن یادداشت" htmlFor="ticket-note">
            <Textarea id="ticket-note" name="body" rows={3} maxLength={2000} required />
          </Field>
        </ActionForm>
        <ul className="flex flex-col gap-2 text-sm">
          {ticket.notes.map((note) => (
            <li key={note.id} className="rounded-control border border-line p-3">
              <p>{note.body}</p>
              <p className="mt-1 text-xs text-muted">{formatDateTime(note.createdAt)}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
