import { MessageScreen } from "@/components/closet/screens";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return <MessageScreen title="Nothing hangs here" text="This page does not exist." action={{ href: routes.home, label: "Choose a season" }} />;
}
