import { Suspense } from "react";
import { Meetings } from "@/components/app/pages/Meetings";

export default function Page() {
  return (
    <Suspense>
      <Meetings />
    </Suspense>
  );
}
