import { addProduct, expect, lookUp, signUp, storeLink, test } from "./support";

test.describe("adding items", () => {
  test("a member checks the preview and adds the product to their list", async ({ page }) => {
    await signUp(page, "Ana", "user");
    await expect(page.getByRole("heading", { name: "No items yet" })).toBeVisible();

    await lookUp(page, storeLink("/products/electric-kettle?utm_source=viber&fbclid=123"));
    const preview = page.getByRole("region", { name: "Product found" });
    await expect(preview).toContainText("Electric Kettle");
    await expect(preview).toContainText("127.0.0.1");
    await expect(preview).toContainText("€39.90");
    await expect(preview.locator("img")).toHaveAttribute("src", storeLink("/images/electric-kettle.svg"));

    await page.getByRole("button", { name: "Add to my items" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Added Electric Kettle to your list." })).toBeVisible();
    await expect(preview).toHaveCount(0);
    await expect(page.getByLabel("Product link")).toHaveValue("");

    await expect(page.getByRole("heading", { name: "1 item" })).toBeVisible();
    const item = page.getByRole("listitem").filter({ hasText: "Electric Kettle" });
    await expect(item.getByRole("link", { name: "Electric Kettle" })).toHaveAttribute(
      "href",
      storeLink("/products/electric-kettle"),
    );
    await expect(item).toContainText("€39.90");
    await expect(item).toContainText("Same as when added");

    await page.reload();
    await expect(page.getByRole("listitem").filter({ hasText: "Electric Kettle" })).toBeVisible();
  });

  test("cancelling the preview adds nothing", async ({ page }) => {
    await signUp(page, "Ana", "user");
    await lookUp(page, storeLink("/products/desk-lamp"));
    await expect(page.getByRole("region", { name: "Product found" })).toContainText("Desk Lamp");

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("region", { name: "Product found" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "No items yet" })).toBeVisible();
  });

  test("the same product can't be added twice, even through a redirecting link", async ({ page }) => {
    await signUp(page, "Ana", "user");
    await addProduct(page, storeLink("/products/toaster"), "Toaster");

    await lookUp(page, storeLink("/products/toaster?utm_campaign=sale"));
    await expect(page.getByText("That product is already on your list.")).toBeVisible();

    await lookUp(page, storeLink("/go/toaster"));
    await expect(page.getByText("That product is already on your list.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "1 item" })).toBeVisible();
  });

  test("links that don't lead to a product are explained", async ({ page }) => {
    await signUp(page, "Ana", "user");

    await lookUp(page, "not a link");
    await expect(page.getByText("Paste the whole link to a product page, starting with https://.")).toBeVisible();
    await expect(page.getByLabel("Product link")).toHaveValue("not a link");

    await lookUp(page, storeLink("/products/no-price-gift-card"));
    await expect(
      page.getByText("No price was found on that page. Make sure the link opens a single product."),
    ).toBeVisible();

    await lookUp(page, storeLink("/products/missing"));
    await expect(page.getByText("The store says that page doesn't exist. Check the link.")).toBeVisible();

    await expect(page.getByRole("heading", { name: "No items yet" })).toBeVisible();
  });

  test("stores without JSON-LD and sold-out products are read too", async ({ page }) => {
    await signUp(page, "Ana", "user");

    await lookUp(page, storeLink("/products/og-coffee-mug"));
    await expect(page.getByRole("region", { name: "Product found" })).toContainText("Coffee Mug");

    await lookUp(page, storeLink("/products/sold-out-blender"));
    const preview = page.getByRole("region", { name: "Product found" });
    await expect(preview).toContainText("Blender");
    await expect(preview).toContainText("Out of stock");
  });
});

test.describe("the item list", () => {
  test("removing an item takes it off the list", async ({ page }) => {
    await signUp(page, "Ana", "user");
    await addProduct(page, storeLink("/products/hair-dryer"), "Hair Dryer");
    await addProduct(page, storeLink("/products/rice-cooker"), "Rice Cooker");
    await expect(page.getByRole("heading", { name: "2 items" })).toBeVisible();

    await page.getByRole("button", { name: "Remove Hair Dryer" }).click();
    await expect(page.getByRole("heading", { name: "1 item" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Hair Dryer" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Rice Cooker" })).toBeVisible();

    await page.getByRole("button", { name: "Remove Rice Cooker" }).click();
    await expect(page.getByRole("heading", { name: "No items yet" })).toBeVisible();
  });

  test("each person sees only their own items", async ({ page, newMemberPage }) => {
    await signUp(page, "Ana", "user");
    await addProduct(page, storeLink("/products/air-fryer"), "Air Fryer");

    const ivan = await newMemberPage();
    await signUp(ivan, "Ivan", "user");
    await expect(ivan.getByRole("heading", { name: "No items yet" })).toBeVisible();

    await addProduct(ivan, storeLink("/products/air-fryer"), "Air Fryer");
    await expect(ivan.getByRole("heading", { name: "1 item" })).toBeVisible();

    await ivan.getByRole("button", { name: "Remove Air Fryer" }).click();
    await page.reload();
    await expect(page.getByRole("link", { name: "Air Fryer" })).toBeVisible();
  });
});
