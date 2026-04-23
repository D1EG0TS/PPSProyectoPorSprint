import { redirect } from "next/navigation";

export default function VehiclesIndexPage() {
  redirect("/vehicles/list");
}

