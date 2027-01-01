import { ReactNode } from "react";

import AdminLayout from "./AdminLayout";

import "./(styles)/admin.modules.sass";
import "../../public/monitoring-palette.css";
import "../../public/state-message.css";
import "./live/styles/liveGames.modules.sass";

export default function Layout({ children }: { children: ReactNode }) {
  return <AdminLayout>{children}</AdminLayout>;
}
