import { createFileRoute } from "@tanstack/react-router";
import { SpatialApp } from "@/components/spatial/SpatialApp";

export const Route = createFileRoute("/")({
  ssr: false,
  component: Home,
});

function Home() {
  return <SpatialApp />;
}
