import { createFileRoute, Link } from '@tanstack/react-router'
import { LegalPage, LegalSectionBlock } from '#/components/LegalPage'

export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [
      { title: 'Privacy Policy · Kalora' },
      {
        name: 'description',
        content:
          "Kalora's privacy policy: what personal data we collect, why, how it's used, and your rights.",
      },
    ],
  }),
  component: RouteComponent,
})

const LAST_UPDATED = 'December 25, 2026'

const SECTIONS = [
  { id: 'who-we-are', title: 'Who We Are' },
  { id: 'data-we-collect', title: 'Information We Collect' },
  { id: 'health-data', title: 'Body Details and Meal Logs (Health Data)' },
  { id: 'how-we-use', title: 'How We Use Your Information' },
  { id: 'legal-basis', title: 'Legal Basis for Processing' },
  {
    id: 'third-party-food-search',
    title: 'Food Search (USDA FoodData Central)',
  },
  { id: 'sharing', title: 'Data Sharing' },
  { id: 'international-transfers', title: 'International Data Transfers' },
  { id: 'retention', title: 'Data Retention' },
  { id: 'security', title: 'Data Security' },
  { id: 'your-rights', title: 'Your Rights' },
  { id: 'children', title: "Children's Privacy" },
  { id: 'cookies', title: 'Cookies' },
  { id: 'changes', title: 'Changes to This Policy' },
  { id: 'contact', title: 'Contact Us' },
] as const

function Section({
  id,
  children,
}: {
  id: (typeof SECTIONS)[number]['id']
  children: React.ReactNode
}) {
  const index = SECTIONS.findIndex((section) => section.id === id)
  return (
    <LegalSectionBlock id={id} number={index + 1} title={SECTIONS[index].title}>
      {children}
    </LegalSectionBlock>
  )
}

function RouteComponent() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={LAST_UPDATED}
      sections={SECTIONS}
    >
      <Section id="who-we-are">
        <p>
          Kalora is operated by Alem Begunić, Tešanj, Bosnia and Herzegovina.
          This Privacy Policy explains how Kalora ("we," "us," or "our")
          collects, uses, and protects personal data when you use the Kalora
          nutrition-tracking application (the "Service"). For any privacy
          question or request, contact us at{' '}
          <a href="mailto:begunicalem6@gmail.com">begunicalem6@gmail.com</a>.
        </p>
      </Section>

      <Section id="data-we-collect">
        <p className="font-semibold text-ink">Data you provide directly:</p>
        <ul>
          <li>
            Account: email address, username, password (stored as a secure hash,
            never in plain text).
          </li>
          <li>
            Profile/health metrics: gender, age, height, weight, goal weight,
            activity level, and fitness goal — used to calculate your
            personalized calorie target.
          </li>
          <li>
            Food logs: food name, quantity, calories, and macronutrient values
            (protein, carbs, fat, fiber, sugar), meal type, and the time you
            logged each entry.
          </li>
        </ul>
        <p className="pt-2 font-semibold text-ink">
          Data collected automatically:
        </p>
        <ul>
          <li>
            A session identifier stored in a secure, HTTP-only cookie, used to
            keep you signed in.
          </li>
          <li>
            Your IP address. Our server uses it, and for sign-in and password
            reset requests also your email address, as keys in short-lived,
            in-memory counters that block repeated failed attempts. Our hosting
            providers also record IP addresses and browser details in their
            request logs.
          </li>
        </ul>
        <p className="pt-2 font-semibold text-ink">
          Data received from third parties:
        </p>
        <ul>
          <li>
            If you sign in with Google, we receive your email address from
            Google to create or match your account.
          </li>
        </ul>
        <p className="pt-2 font-semibold text-ink">
          Data we do <span>not</span> collect:
        </p>
        <ul>
          <li>
            We do not use analytics, advertising, or tracking technologies of
            any kind.
          </li>
          <li>We do not collect payment information.</li>
          <li>We do not access your device's location, contacts, or camera.</li>
        </ul>
      </Section>

      <Section id="health-data">
        <p>
          Your gender, age, height, weight, goal weight, activity level, goal
          and the meals you log can reveal information about your health. We
          treat them as health data. We process them only with your explicit
          consent, which we ask for in a separate checkbox when you create your
          account, and only to calculate your calorie target, show your food log
          and generate the insights described below.
        </p>
        <p>
          We record the date and time you give this consent, and it is included
          when you download your data. If your account was created before we
          asked for it, Kalora asks you once, the next time you open your log,
          and does not show or use your body details or meal logs until you
          agree.
        </p>
        <p>
          You can withdraw this consent at any time by deleting your account
          from your dashboard. Kalora cannot work without these details, so
          withdrawing consent means closing your account. Withdrawal does not
          affect processing that happened before it.
        </p>
      </Section>

      <Section id="how-we-use">
        <ul>
          <li>To create and maintain your account and authenticate you;</li>
          <li>
            To calculate your personalized calorie target and display your food
            logs back to you;
          </li>
          <li>
            To generate insights about eating patterns, computed only from your
            own food logs from the preceding 30 days;
          </li>
          <li>To operate, maintain, and secure the Service.</li>
        </ul>
        <p>
          We do not use your data to train machine learning or AI models, and we
          do not sell your personal data.
        </p>
      </Section>

      <Section id="legal-basis">
        <p>
          We process your data under the EU General Data Protection Regulation
          (GDPR) where it applies, and under Bosnia and Herzegovina's Law on
          Personal Data Protection, on these legal bases:
        </p>
        <ul>
          <li>
            Your account, sign-in (including Google sign-in) and food-log
            entries: performance of a contract, to provide the Service you sign
            up for (GDPR Art. 6(1)(b)).
          </li>
          <li>
            Body details and meal logs: your explicit consent (GDPR Art. 6(1)(a)
            and 9(2)(a); Art. 11(2)(a) of Bosnia and Herzegovina's Law on
            Personal Data Protection).
          </li>
          <li>
            IP addresses and the counters that block repeated attempts: our
            legitimate interest in keeping the Service and your account secure
            (GDPR Art. 6(1)(f)).
          </li>
        </ul>
      </Section>

      <Section id="third-party-food-search">
        <p>
          When you search for a food item, your search text is sent to our
          server, which looks it up in its own copy of the U.S. Department of
          Agriculture's public FoodData Central data. Only when that copy has no
          match does our server forward the search text to USDA's FoodData
          Central API. The forwarded request contains only the search text; it
          does not include your name, email, or account information, and the
          USDA sees our server's address, not yours.
        </p>
      </Section>

      <Section id="sharing">
        <p>
          We do not sell your personal data. We share data only with the
          infrastructure providers necessary to run the Service:
        </p>
        <ul>
          <li>
            Vercel, which hosts the website (servers in Frankfurt, Germany) and
            keeps request logs;
          </li>
          <li>Render, which hosts our API server and keeps request logs;</li>
          <li>
            Turso, which hosts our database (see{' '}
            <a href="https://turso.tech/privacy-policy">
              Turso's privacy policy
            </a>{' '}
            for where its servers are);
          </li>
          <li>
            Google, if you use Google Sign-In, subject to Google's own privacy
            policy. Google's sign-in button is loaded from Google's servers only
            after you click "Continue with Google". From then on, Google
            receives your IP address and browser details and its script may set
            its own cookie (g_state) on this site;
          </li>
          <li>
            Resend, our email provider, which receives your email address and
            username only when you ask for a password reset link. Resend stores
            data in the United States and keeps email logs for 30 days;
          </li>
          <li>
            The U.S. Department of Agriculture's FoodData Central service, for
            food search queries as described above.
          </li>
        </ul>
        <p>We do not share your data with advertisers or data brokers.</p>
      </Section>

      <Section id="international-transfers">
        <p>
          Kalora is run from Bosnia and Herzegovina, and several of the
          providers above are based in the United States. Your data may
          therefore be processed outside your country of residence, including
          outside the European Economic Area. Where data goes to the United
          States: Vercel, Render and Resend are certified under the EU-US Data
          Privacy Framework, and Render and Resend also include the European
          Commission's standard contractual clauses in their data processing
          terms. Google and Turso describe their safeguards in their own privacy
          policies.
        </p>
      </Section>

      <Section id="retention">
        <p>
          We retain your account and food-log data for as long as your account
          remains active. We do not currently have an automated retention or
          deletion schedule. You can delete your account at any time from your
          dashboard; this immediately and permanently removes your profile, food
          logs, and sessions from our database.
        </p>
        <ul>
          <li>
            Sign-in sessions stop working after 7 days. The stored record is
            removed when it is next used, when you sign in again, or when you
            delete your account.
          </li>
          <li>Password reset links expire after 30 minutes.</li>
          <li>
            The counters that block repeated attempts are kept only in our
            server's memory, for at most 60 minutes.
          </li>
          <li>
            Hosting providers' request logs: as long as the privacy notices of{' '}
            <a href="https://vercel.com/legal/privacy-notice">Vercel</a> and{' '}
            <a href="https://render.com/privacy">Render</a> describe.
          </li>
          <li>
            Backups, if any, are overwritten in the normal course of operation.
          </li>
        </ul>
      </Section>

      <Section id="security">
        <p>
          Passwords are stored as salted hashes, never in plain text.
          Authentication uses secure, HTTP-only session cookies transmitted over
          encrypted (HTTPS) connections. No method of transmission or storage is
          100% secure, and we cannot guarantee absolute security.
        </p>
      </Section>

      <Section id="your-rights">
        <p>
          Depending on your location, you may have the right to access, correct,
          export, or delete your personal data, and to object to or restrict
          certain processing. You can delete individual food log entries,
          download a copy of your data, and permanently delete your account
          directly from your dashboard. For any other request, or if you cannot
          sign in, email us at{' '}
          <a href="mailto:begunicalem6@gmail.com">begunicalem6@gmail.com</a>. We
          respond to requests within 30 days.
        </p>
        <p>
          You also have the right to lodge a complaint with a data protection
          authority: in Bosnia and Herzegovina, the Personal Data Protection
          Agency; in the EU, the authority in the country where you live or
          work.
        </p>
      </Section>

      <Section id="children">
        <p>
          The Service requires users to be at least 16 years old and is not
          directed at children under that age. If you believe a child under 16
          has provided us with personal data, contact us and we will delete it.
        </p>
      </Section>

      <Section id="cookies">
        <p>
          We use one strictly necessary cookie (the session cookie) to keep you
          signed in. The app also stores one technical flag in your browser's
          session storage so it can reload once if an update interrupts loading
          a page; it is deleted when you close the tab. We do not use cookies
          for advertising, analytics, or cross-site tracking. If you click
          "Continue with Google", Google's sign-in script may set a cookie named
          g_state, under Google's own policy; nothing from Google loads before
          that click.
        </p>
      </Section>

      <Section id="changes">
        <p>
          We may update this Privacy Policy from time to time. Material changes
          will be reflected by updating the "Last updated" date above.
        </p>
      </Section>

      <Section id="contact">
        <p>
          For any question or request regarding this Privacy Policy or your
          personal data, contact{' '}
          <a href="mailto:begunicalem6@gmail.com">begunicalem6@gmail.com</a>.
          See also our <Link to="/terms">Terms &amp; Conditions</Link>.
        </p>
      </Section>
    </LegalPage>
  )
}
