"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Cell } from "@/components/ui/cell";
import { Chip, type PlayerSlot } from "@/components/ui/chip";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Stat } from "@/components/ui/stat";
import { Status, type StatusTone } from "@/components/ui/status";
import { Table, Td, Th } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import styles from "./showcase.module.css";

const STATUS_LABEL: Record<StatusTone, string> = {
  live: "Live now",
  waiting: "Waiting for a round",
  done: "Finished",
  failed: "Run failed",
  paused: "Paused",
};
const TONES = Object.keys(STATUS_LABEL) as StatusTone[];
const SLOTS: PlayerSlot[] = [0, 1, 2, 3, 4];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.h2}>{title}</h2>
      {children}
    </section>
  );
}

function BoardArt() {
  const inked = [0, 1, 2, 3, 5, 6, 7, 8];
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {Array.from({ length: 9 }, (_, i) => (
        <rect
          key={i}
          x={(i % 3) * 16 + 1}
          y={Math.floor(i / 3) * 16 + 1}
          width="14"
          height="14"
          fill={inked.includes(i) ? "currentColor" : "none"}
          stroke="currentColor"
          strokeOpacity={inked.includes(i) ? 0.35 : 1}
        />
      ))}
    </svg>
  );
}

function ToastButtons() {
  const { toast } = useToast();
  return (
    <div className={styles.row}>
      <Button variant="ghost" onClick={() => toast({ title: "Bot uploaded", body: "Version 3 is queued for the next round." })}>
        Show a toast
      </Button>
      <Button variant="ghost" onClick={() => toast({ title: "Upload failed", body: "The file is over 64 KB. Trim it and upload again.", tone: "failed" })}>
        Show an error toast
      </Button>
    </div>
  );
}

function Demo() {
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<PlayerSlot>(1);
  const [tab, setTab] = useState("overview");

  const run = () => {
    setPending(true);
    setTimeout(() => setPending(false), 2000);
  };

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div>
          <h1 className={styles.h1}>UI primitives</h1>
          <p className={styles.lede}>Every primitive in every state. Switch the theme here, then press Tab through the page.</p>
        </div>
        <ThemeToggle />
      </header>

      <Section title="Button">
        <div className={styles.row}>
          <Button>Upload bot</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="link">Read the rules</Button>
          <ButtonLink href="/leaderboard" variant="ghost">View leaderboard</ButtonLink>
          <Button size="sm">Small ink</Button>
          <Button size="sm" variant="ghost">Small ghost</Button>
        </div>
        <div className={styles.row}>
          <Button pending={pending} pendingLabel="Uploading" onClick={run}>Upload bot</Button>
          <span className={styles.note}>Press it: it keeps its width and its focus.</span>
          <Button pending>Pending always</Button>
          <Button variant="ghost" pending>Pending ghost</Button>
          <Button aria-disabled="true">Unavailable</Button>
        </div>
      </Section>

      <Section title="Chip">
        <div className={styles.row}>
          <Chip>python</Chip>
          <Chip selected>selected</Chip>
          {SLOTS.map((s) => (
            <Chip key={s} slot={s}>{`Slot ${s + 1}`}</Chip>
          ))}
        </div>
        <div className={styles.row}>
          {SLOTS.map((s) => (
            <Chip key={s} slot={s} selected={picked === s} onClick={() => setPicked(s)}>{`Pick ${s + 1}`}</Chip>
          ))}
        </div>
      </Section>

      <Section title="Status">
        <div className={styles.row}>
          {TONES.map((t) => (
            <Status key={t} tone={t} label={STATUS_LABEL[t]} />
          ))}
        </div>
      </Section>

      <Section title="Stat">
        <div className={styles.stats}>
          <Stat label="Elo" value={1523} delta={18} />
          <Stat label="Win rate" value="61%" delta={-3} />
          <Stat label="Matches" value={248} />
          <Stat label="Best streak" value={9} delta={0} />
          <Stat label="A very long label that should wrap and not overflow its slot" value="1234567890123456789" delta="+1.2k" />
        </div>
      </Section>

      <Section title="Cell">
        <div className={styles.cells}>
          <Cell className={styles.cellBody}>Plain hairline</Cell>
          <Cell crosshair className={styles.cellBody}>Crosshair corners</Cell>
          <Cell crosshair glow className={styles.cellBody}>Cursor glow (fine pointer)</Cell>
        </div>
      </Section>

      <Section title="Table">
        <Table caption="Standings">
          <thead>
            <tr>
              <Th>Bot</Th>
              <Th>Status</Th>
              <Th num>Elo</Th>
              <Th num>Matches</Th>
            </tr>
          </thead>
          <tbody>
            <tr><Td>glider</Td><Td><Status tone="live" label="Live" /></Td><Td num>1523</Td><Td num>248</Td></tr>
            <tr><Td>looper</Td><Td><Status tone="done" label="Finished" /></Td><Td num>1488</Td><Td num>201</Td></tr>
            <tr><Td truncate>a_bot_with_a_really_long_name_that_keeps_going_and_going</Td><Td><Status tone="failed" label="Failed" /></Td><Td num>1402</Td><Td num>12</Td></tr>
          </tbody>
        </Table>
      </Section>

      <Section title="Skeleton">
        <div className={styles.half}><Skeleton rows={4} /></div>
      </Section>

      <Section title="Empty state">
        <Cell crosshair>
          <EmptyState
            art={<BoardArt />}
            title="No matches yet"
            body="Matches appear here once a round has run. Upload a bot to join the next one."
            action={{ label: "Upload a bot", onClick: () => {} }}
            secondary={{ label: "Read the rules", href: "/docs" }}
          />
        </Cell>
      </Section>

      <Section title="Tabs">
        <Tabs
          label="Bot sections"
          value={tab}
          onValueChange={setTab}
          items={[
            { id: "overview", label: "Overview", content: <p>Overview panel. Arrow keys, Home and End move between tabs.</p> },
            { id: "matches", label: "Matches", content: <p>Matches panel.</p> },
            { id: "versions", label: "Versions", content: <p>Versions panel.</p> },
          ]}
        />
      </Section>

      <Section title="Tooltip">
        <div className={styles.row}>
          <Tooltip label="Copy the seed to your clipboard"><Button variant="ghost" size="sm">Copy seed</Button></Tooltip>
          <Tooltip label="Elo after the last round"><Button variant="link">What is this?</Button></Tooltip>
        </div>
      </Section>

      <Section title="Toast">
        <ToastButtons />
      </Section>

      <Section title="Drawer">
        <div className={styles.row}>
          <Button variant="ghost" onClick={() => setOpen(true)}>Open drawer</Button>
        </div>
        <Drawer open={open} onClose={() => setOpen(false)} title="Match details">
          <p className={styles.note}>Escape, the close button and the backdrop all close it. Focus returns to the button.</p>
          <Skeleton rows={6} />
          <div className={styles.row}>
            <Button onClick={() => setOpen(false)}>Done</Button>
            <Button variant="ghost">Share</Button>
          </div>
        </Drawer>
      </Section>
    </div>
  );
}

export function UiShowcase() {
  return (
    <ToastProvider>
      <Demo />
    </ToastProvider>
  );
}
