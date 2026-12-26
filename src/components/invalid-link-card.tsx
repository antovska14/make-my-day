import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export function InvalidLinkCard({ description }: { description: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">This link doesn&apos;t work anymore</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Go to log in</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
