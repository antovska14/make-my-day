import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { INVITE_TTL_DAYS, listOpenInvites } from "@/lib/invites";
import { listMembers } from "@/lib/members";
import { RESET_LINK_TTL_HOURS } from "@/lib/password-reset";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";
import { CancelInviteButton } from "./cancel-invite-button";
import { InviteForm } from "./invite-form";
import { ResetLinkButton } from "./reset-link-button";

export const metadata: Metadata = { title: "Family" };

const badge = "rounded-full border px-2 py-0.5 text-xs font-medium";

const formatDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "Europe/Sofia",
});

export default function FamilyPage() {
  return (
    <Suspense fallback={<Card className="h-64 animate-pulse" aria-busy="true" />}>
      <Family />
    </Suspense>
  );
}

async function Family() {
  const admin = await requireAdmin();
  const [members, invites] = await Promise.all([listMembers(), listOpenInvites()]);

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Family</h1>
        <p className="text-sm text-pretty text-muted-foreground">
          Invite people and help them back in if they forget a password.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invite someone</CardTitle>
          <CardDescription>You get a link to send them. They choose their own password.</CardDescription>
        </CardHeader>
        <CardContent>
          <InviteForm inviteTtlDays={INVITE_TTL_DAYS} />
        </CardContent>
      </Card>

      {invites.length > 0 ? (
        <Card className="gap-4">
          <CardHeader>
            <CardTitle>Waiting to join</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {invites.map((invite) => (
                <li key={invite.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="grid min-w-0 gap-0.5">
                    <span className="truncate text-sm font-medium">{invite.email}</span>
                    <span className="text-sm text-muted-foreground">
                      Link expires {formatDate.format(invite.expiresAt)}
                    </span>
                  </div>
                  <CancelInviteButton inviteId={invite.id} email={invite.email} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card className="gap-4">
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((member) => (
              <li
                key={member.id}
                className="grid gap-3 py-3 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto] sm:items-center"
              >
                <div className="grid min-w-0 gap-0.5">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="truncate">{member.name}</span>
                    {member.role === "admin" ? (
                      <span className={cn(badge, "border-transparent bg-secondary text-secondary-foreground")}>
                        Admin
                      </span>
                    ) : null}
                    {member.id === admin.id ? (
                      <span className={cn(badge, "text-muted-foreground")}>You</span>
                    ) : null}
                  </span>
                  <span className="truncate text-sm text-muted-foreground">{member.email}</span>
                </div>
                {member.id === admin.id ? null : (
                  <ResetLinkButton userId={member.id} name={member.name} ttlHours={RESET_LINK_TTL_HOURS} />
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
