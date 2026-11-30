import { ViewTransition } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { InkCursor } from "@/components/site/InkCursor";
import { SiteFooter } from "@/components/site/SiteFooter";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <InkCursor />
      <SiteNav />
      <ViewTransition default="page">
        <main>{children}</main>
      </ViewTransition>
      <SiteFooter />
    </>
  );
}
