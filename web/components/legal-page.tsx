import { LEGAL, type LegalSection } from "@/lib/legal";
import styles from "./legal-page.module.css";

export function LegalPage({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <article className={styles.page}>
      <h1>{title}</h1>
      <p className={styles.meta}>Draft, last updated {LEGAL.updated}.</p>
      {sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          {s.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
