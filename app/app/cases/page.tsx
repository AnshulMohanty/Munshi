import { Suspense } from "react";
import { Cases } from "@/components/app/pages/Cases";

export default function Page() {
  return (
    <Suspense>
      <Cases />
    </Suspense>
  );
}
