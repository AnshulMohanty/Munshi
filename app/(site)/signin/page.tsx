import { Suspense } from "react";
import { SignIn } from "@/components/site/SignIn";

export const metadata = { title: "Sign in · Munshi" };

export default function Page() {
  return (
    <Suspense>
      <SignIn />
    </Suspense>
  );
}
