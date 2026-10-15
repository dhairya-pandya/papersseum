import type { Metadata } from "next";
import { Suspense } from "react";
import { renameBot, setEmailOptIn } from "@/app/me/actions";
import { ActionForm } from "@/components/me/action-form";
import styles from "@/components/me/me.module.css";
import { Placeholder } from "@/components/placeholder";
import { requireMyBot } from "@/lib/me";

export const metadata: Metadata = { title: "Settings" };

async function SettingsContent() {
  const { bot } = await requireMyBot("/me/settings");
  if (!bot) return <p className="muted">Your account has no bot. Contact the organisers.</p>;
  return (
    <>
      <section className={styles.panel}>
        <h2>Bot name</h2>
        <p className="muted small">
          One rename per season. Old links to {bot.name} keep working, and nobody else can take the old name.
        </p>
        <ActionForm action={renameBot} submit="Rename">
          <label className="sr-only" htmlFor="bot-name">
            New name
          </label>
          <input
            id="bot-name"
            name="name"
            className={styles.input}
            defaultValue={bot.name}
            maxLength={32}
            pattern="[a-z0-9_]{2,32}"
            title="2 to 32 characters: lowercase letters, digits and underscores"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </ActionForm>
      </section>

      <section className={styles.panel}>
        <h2>Email</h2>
        <p className="muted small">
          Off by default. When on, you get an email when an upload passes or fails and after your first match. The inbox
          always updates either way.
        </p>
        <ActionForm action={setEmailOptIn} submit="Save">
          <label className={styles.row}>
            <input type="checkbox" name="opt_in" /> Email me about my bot
          </label>
        </ActionForm>
      </section>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<Placeholder lines={6} />}>
      <SettingsContent />
    </Suspense>
  );
}
