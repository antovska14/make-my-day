import type { Metadata } from "next";
import { Suspense } from "react";
import { InvalidLinkCard } from "@/components/invalid-link-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { findOpenInvite } from "@/lib/invites";
import { AcceptInviteForm } from "./accept-invite-form";

export const metadata: Metadata = { title: "Join" };

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<Card className="h-96 animate-pulse" aria-busy="true" />}>
      <Invite params={params} />
    </Suspense>
  );
}

async function Invite({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const invite = await findOpenInvite(token);

  if (!invite) {
    return (
      <InvalidLinkCard description="Invite links work once and expire after 7 days. Ask for a new invite." />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Join Make My Day</CardTitle>
        <CardDescription>
          You&apos;re joining as <span className="font-medium text-foreground">{invite.email}</span>. Choose
          your name and a password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AcceptInviteForm token={token} email={invite.email} />
      </CardContent>
    </Card>
  );
}
