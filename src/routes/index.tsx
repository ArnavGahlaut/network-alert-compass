import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sentinel AI | Profile Access" },
      {
        name: "description",
        content: "Enter Sentinel AI through a Teacher, Student, or Cyber / Admin profile.",
      },
      { property: "og:title", content: "Sentinel AI | Profile Access" },
      {
        property: "og:description",
        content: "Role-based access to the Sentinel AI cybersecurity dashboard.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/overview" });
  },
});
