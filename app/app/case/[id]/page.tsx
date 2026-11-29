import { Workspace } from "@/components/app/pages/Workspace";

export default async function Page({ params }: PageProps<"/app/case/[id]">) {
  const { id } = await params;
  return <Workspace id={decodeURIComponent(id)} />;
}
