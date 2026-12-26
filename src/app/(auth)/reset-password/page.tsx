import type { Metadata } from "next";
import { Suspense } from "react";
import { InvalidLinkCard } from "@/components/invalid-link-card";
import { Card } from "@/components/ui/card";
import { isPasswordResetTokenValid } from "@/lib/password-reset";
import { INVALID_RESET_LINK } from "./copy";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<Card className="h-80 animate-pulse" aria-busy="true" />}>
      <ResetPassword searchParams={searchParams} />
    </Suspense>
  );
}

async function ResetPassword({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !(await isPasswordResetTokenValid(token))) {
    return <InvalidLinkCard description={INVALID_RESET_LINK} />;
  }
  return <ResetPasswordForm token={token} />;
}
