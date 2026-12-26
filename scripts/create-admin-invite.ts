import { appUrl } from "@/lib/app-url";
import { createInvite, emailHasAccount, INVITE_TTL_DAYS } from "@/lib/invites";

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: npm run invite:admin -- <email>");
    process.exit(1);
  }
  if (await emailHasAccount(email)) {
    console.error(`${email} already has an account.`);
    process.exit(1);
  }

  const { token } = await createInvite({ email, role: "admin", invitedById: null });
  console.log(`Admin invite for ${email}, valid for ${INVITE_TTL_DAYS} days:`);
  console.log(appUrl(`/invite/${token}`));
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
