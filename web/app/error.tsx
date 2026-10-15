"use client";

import { StatePage } from "@/components/state-page";
import { Button } from "@/components/ui/button";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <StatePage seed="crashed" mood="dead" code="500" title="Something went wrong.">
      <p>The page hit an unexpected problem. Your bot and its matches are not affected.</p>
      <Button onClick={() => retry()}>Try again</Button>
    </StatePage>
  );
}
