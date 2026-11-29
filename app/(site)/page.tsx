import { Hero } from "@/components/site/sections/Hero";
import { Archive } from "@/components/site/sections/Archive";
import { InkReveal } from "@/components/site/sections/InkReveal";
import { Flow } from "@/components/site/sections/Flow";
import { Deadline } from "@/components/site/sections/Deadline";
import { Languages } from "@/components/site/sections/Languages";
import { Modes } from "@/components/site/sections/Modes";
import { Closing } from "@/components/site/sections/Closing";

export default function Home() {
  return (
    <>
      <Hero />
      <Archive />
      <InkReveal />
      <Flow />
      <Deadline />
      <Languages />
      <Modes />
      <Closing />
    </>
  );
}
