import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { ReplyForm } from "@/features/support/forms";
import { closeTicketAction } from "@/features/support/actions";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { TICKET_CATEGORY_LABELS, TICKET_STATUS_LABELS } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "گفتگوی تیکت" };

export default async function TicketDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const flags = await searchParams;
  const user = await requireUser(`/dashboard/tickets/${id}`);
  // Internal notes (TicketNote) are never selected here.
  const ticket = await db.ticket.findFirst({
    where: { id, userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" }, select: { id: true, authorRole: true, body: true, createdAt: true } } },
  });
  if (!ticket) notFound();
  const closed = ticket.status === "CLOSED";

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="مسیر صفحه" className="text-sm text-muted">
        <Link href="/dashboard/tickets">تیکت‌های من</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{ticket.code}</span>
      </nav>
      {flags.created ? <Alert tone="success" title="تیکت ثبت شد. پاسخ‌ها اینجا نمایش داده می‌شود." /> : null}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl">{ticket.subject}</h1>
          <p className="text-sm text-muted">{TICKET_CATEGORY_LABELS[ticket.category]} · <span className="ltr-text">{ticket.code}</span></p>
        </div>
        <Badge tone={closed ? "danger" : ticket.status === "WAITING_USER" ? "brand" : "neutral"}>{TICKET_STATUS_LABELS[ticket.status]}</Badge>
      </header>
      {ticket.status === "WAITING_USER" ? <Alert tone="warning" title="پشتیبانی منتظر پاسخ شماست." /> : null}

      <section aria-label="پیام‌ها" className="flex flex-col gap-4">
        {ticket.messages.map((message) => (
          <Card key={message.id} as="article" className={`flex flex-col gap-2 ${message.authorRole === "STAFF" ? "border-brand/40" : ""}`}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold">{message.authorRole === "STAFF" ? "پشتیبانی Titan Shop" : "شما"}</span>
              <time dateTime={message.createdAt.toISOString()} className="text-muted">{formatDateTime(message.createdAt)}</time>
            </div>
            <p className="whitespace-pre-line leading-8">{message.body}</p>
          </Card>
        ))}
      </section>

      {closed ? (
        <Alert tone="info" title="این تیکت بسته است." >برای ادامه گفتگو، پیام جدیدی بنویسید تا تیکت دوباره باز شود.</Alert>
      ) : null}

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">ارسال پاسخ</h2>
        <ReplyForm ticketId={ticket.id} />
      </Card>

      {!closed ? (
        <form action={closeTicketAction} className="flex justify-start">
          <input type="hidden" name="ticketId" value={ticket.id} />
          <SubmitButton variant="secondary">بستن تیکت</SubmitButton>
        </form>
      ) : null}
    </div>
  );
}
