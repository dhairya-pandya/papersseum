import { StatePage } from "@/components/state-page";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <StatePage seed="lost" mood="dead" code="404" title="Off the board.">
      <p>There&apos;s nothing at this address. The bot or match may have been renamed or removed.</p>
      <ButtonLink href="/">Back to the arena</ButtonLink>
    </StatePage>
  );
}
