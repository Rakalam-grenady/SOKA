import { Radio } from "lucide-react";

import { VisitorLiveClient } from "@/components/VisitorLiveClient";

export default function VisitorLivePage() {
  return (
    <div className="grid gap-4">
      <section>
        <div className="flex items-center gap-2 text-white">
          <Radio className="size-6" />
          <h1>Live</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Match actuellement lance par l'admin, mis a jour automatiquement.
        </p>
      </section>

      <VisitorLiveClient />
    </div>
  );
}
