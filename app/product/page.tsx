import Link from "next/link";
import styles from "./product.module.css";

export const metadata = {
  title: "Signet | Protect project profitability",
  description: "See budget pressure, scope changes and unbilled exposure in one operations workspace. Request a guided pilot.",
};

const features = [
  { title: "See budget pressure", body: "Review planned hours, logged hours and approved changes in one place." },
  { title: "Control scope changes", body: "Review commercial decisions with an explicit approval record and traceable receipts." },
  { title: "Spot unbilled exposure", body: "Identify outstanding work and operational risk using recorded project evidence." },
];

const pilotEmail = "mailto:murrayglenn75@gmail.com?subject=Signet%20guided%20pilot%20enquiry&body=Hello%2C%0A%0AI%20would%20like%20to%20discuss%20a%20Signet%20pilot.%0A%0ACompany%3A%0AType%20of%20projects%3A%0AApproximate%20number%20of%20active%20projects%3A%0A%0A";

export default function ProductPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/product" className={styles.brand}>SIGNET<span> / OPERATIONS</span></Link>
        <Link href="/login">Sign in</Link>
      </header>
      <section className={styles.hero} aria-labelledby="headline">
        <div>
          <p className={styles.kicker}>PROJECT PROFITABILITY · GUIDED PILOT</p>
          <h1 id="headline">Protect your margin before a project goes over budget.</h1>
          <p className={styles.lead}>Signet brings project costs, scope decisions and risk signals into one evidence-backed workspace for small project-based service and engineering teams.</p>
          <div className={styles.actions}>
            <a className={styles.primary} href={pilotEmail}>Request a pilot</a>
            <Link className={styles.secondary} href="/login">Explore the read-only demo</Link>
          </div>
          <p className={styles.note}>Pilot enquiries are reviewed manually. Please do not send confidential project or customer data by email.</p>
        </div>
        <aside className={styles.example} aria-label="Illustrative project example">
          <p className={styles.kicker}>ILLUSTRATIVE EXAMPLE · NOT LIVE DATA</p>
          <h2>Project margin review</h2>
          <dl>
            <div><dt>Agreed fee</dt><dd>€20,000</dd></div>
            <div><dt>Cost to date</dt><dd>€15,000</dd></div>
            <div><dt>Planned hours</dt><dd>200 h</dd></div>
            <div><dt>Logged hours</dt><dd>190 h</dd></div>
          </dl>
          <p className={styles.warning}>Review remaining scope: 95% of planned hours used.</p>
          <p className={styles.note}>Example figures only. Costs to date are not a forecast of final margin.</p>
        </aside>
      </section>
      <section className={styles.features} aria-label="Core features">
        {features.map((feature) => (
          <article key={feature.title}>
            <h2>{feature.title}</h2><p>{feature.body}</p>
          </article>
        ))}
      </section>
      <section className={styles.pilot} aria-labelledby="pilot-title">
        <div>
          <p className={styles.kicker}>A CONTROLLED START</p>
          <h2 id="pilot-title">Start with one project portfolio.</h2>
          <p>We will discuss your workflow, agree a limited evaluation scope and confirm data handling and onboarding before any live customer data is accepted. Pricing and availability are confirmed individually.</p>
        </div>
        <a className={styles.primary} href={pilotEmail}>Discuss your pilot</a>
      </section>
      <footer className={styles.footer}>Signet · Operational decision support, not accounting software. AI explanations do not authorize operational changes.</footer>
    </main>
  );
}
