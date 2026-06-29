import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/constants";

export default function TournoiPage() {
  redirect(ROUTES.ADMIN.TOURNAMENT_FORMAT);
}
