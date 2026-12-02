import { createFileRoute } from "@tanstack/react-router";
import { MarketsDesk } from "@/components/markets-desk";
import { getBoard } from "@/lib/markets.functions";

export const Route = createFileRoute("/")({
  loader: () => getBoard({ data: { extra: [] } }),
  component: Home,
});

function Home() {
  const initial = Route.useLoaderData();
  return <MarketsDesk initial={initial} />;
}
