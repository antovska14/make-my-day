import {
  acceptInvite,
  createInviteLink,
  expect,
  expireInvite,
  logIn,
  logOut,
  NEW_PASSWORD,
  PASSWORD,
  signUp,
  test,
  uniqueEmail,
} from "./support";

test.describe("invites", () => {
  test("an admin accepts an invite and lands on their items", async ({ page }) => {
    const email = uniqueEmail("Dijana");
    await page.goto(await createInviteLink(email, "admin"));

    await expect(page.getByRole("heading", { name: "Join Make My Day" })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();

    await acceptInvite(page, page.url(), "Dijana");
    await expect(page.getByText("Hi Dijana.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Family" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No items yet" })).toBeVisible();
  });

  test("an invite link works only once", async ({ page }) => {
    const link = await createInviteLink(uniqueEmail("Ana"), "user");
    await acceptInvite(page, link, "Ana");
    await logOut(page);

    await page.goto(link);
    await expect(page.getByRole("heading", { name: "This link doesn't work anymore" })).toBeVisible();
  });

  test("an expired invite link doesn't work", async ({ page }) => {
    const link = await createInviteLink(uniqueEmail("Marko"), "user");
    await expireInvite(link);

    await page.goto(link);
    await expect(page.getByRole("heading", { name: "This link doesn't work anymore" })).toBeVisible();
  });

  test("the passwords have to match", async ({ page }) => {
    await page.goto(await createInviteLink(uniqueEmail("Elena"), "user"));
    await page.getByLabel("Your name").fill("Elena");
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Repeat password").fill(NEW_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByText("The passwords don't match.")).toBeVisible();
    await expect(page.getByLabel("Your name")).toHaveValue("Elena");
  });

  test("an admin invites a member, who can't open the Family page", async ({ page, newMemberPage }) => {
    await signUp(page, "Dijana", "admin");
    const memberEmail = uniqueEmail("Ivan");

    await page.getByRole("link", { name: "Family" }).click();
    await expect(page.getByRole("link", { name: "Family" })).toHaveAttribute("aria-current", "page");
    await page.getByLabel("Email").fill(memberEmail);
    await page.getByRole("button", { name: "Create invite link" }).click();
    const link = await page.getByRole("textbox", { name: `Invite link for ${memberEmail}` }).inputValue();
    await expect(page.getByText(memberEmail).first()).toBeVisible();

    const member = await newMemberPage();
    await acceptInvite(member, link, "Ivan");
    await expect(member.getByRole("link", { name: "Family" })).toHaveCount(0);

    await member.goto("/family");
    await expect(member.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
    await expect(member.getByRole("heading", { name: "Family" })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole("button", { name: `Cancel invite for ${memberEmail}` })).toHaveCount(0);
    await expect(page.getByText(memberEmail)).toBeVisible();
  });

  test("a cancelled invite link doesn't work", async ({ page, newMemberPage }) => {
    await signUp(page, "Dijana", "admin");
    const memberEmail = uniqueEmail("Sara");

    await page.goto("/family");
    await page.getByLabel("Email").fill(memberEmail);
    await page.getByRole("button", { name: "Create invite link" }).click();
    const link = await page.getByRole("textbox", { name: `Invite link for ${memberEmail}` }).inputValue();
    await page.getByRole("button", { name: `Cancel invite for ${memberEmail}` }).click();
    await expect(page.getByRole("button", { name: `Cancel invite for ${memberEmail}` })).toHaveCount(0);

    const member = await newMemberPage();
    await member.goto(link);
    await expect(member.getByRole("heading", { name: "This link doesn't work anymore" })).toBeVisible();
  });

  test("an existing member can't be invited again", async ({ page }) => {
    const { email } = await signUp(page, "Dijana", "admin");

    await page.goto("/family");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Create invite link" }).click();
    await expect(page.getByText("That email already has an account.")).toBeVisible();
  });
});

test.describe("logging in", () => {
  test("a wrong password is rejected and the right one works", async ({ page }) => {
    const { email } = await signUp(page, "Ana", "user");
    await logOut(page);

    await logIn(page, email, "not-the-right-password");
    await expect(page.getByText("That email and password don't match an account.")).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue(email);

    await logIn(page, email, PASSWORD);
    await expect(page.getByRole("heading", { name: "My items" })).toBeVisible();
  });

  test("logging out ends the session", async ({ page }) => {
    await signUp(page, "Ana", "user");
    await logOut(page);

    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/family");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("nobody can sign up without an invite", async ({ page }) => {
    const response = await page.request.post("/api/auth/sign-up/email", {
      data: { email: uniqueEmail("Stranger"), password: PASSWORD, name: "Stranger" },
    });
    expect(response.ok()).toBe(false);
  });
});

test.describe("password reset", () => {
  test("a member sets a new password with a link from the admin", async ({ page, newMemberPage }) => {
    await signUp(page, "Dijana", "admin");
    const member = await newMemberPage();
    const { email: memberEmail } = await signUp(member, "Ivan", "user");
    await logOut(member);

    await page.goto("/family");
    const memberRow = page.getByRole("listitem").filter({ hasText: memberEmail });
    await memberRow.getByRole("button", { name: "Password reset link" }).click();
    const link = await page.getByRole("textbox", { name: "Password reset link for Ivan" }).inputValue();

    await member.goto(link);
    await member.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
    await member.getByLabel("Repeat new password").fill(NEW_PASSWORD);
    await member.getByRole("button", { name: "Save new password" }).click();
    await expect(member.getByRole("heading", { name: "Password changed" })).toBeVisible();

    await logIn(member, memberEmail, PASSWORD);
    await expect(member.getByText("That email and password don't match an account.")).toBeVisible();
    await logIn(member, memberEmail, NEW_PASSWORD);
    await expect(member.getByRole("heading", { name: "My items" })).toBeVisible();

    await member.goto(link);
    await expect(member.getByRole("heading", { name: "This link doesn't work anymore" })).toBeVisible();
  });
});
