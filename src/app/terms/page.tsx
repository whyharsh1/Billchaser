import type { Metadata } from "next";
import LegalPageShell from "../components/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms of Service | BillChaser",
  description: "Read the terms that apply when you use BillChaser's invoice management, payment tracking and automated reminder service.",
  alternates: { canonical: "/terms" },
  robots: { index: true, follow: true },
};

const updated = "December 24, 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-7 sm:py-8">
      <h2 className="text-xl font-semibold tracking-tight text-[#17191d]">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-7 text-[#4b5563]">{children}</div>
    </section>
  );
}

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      eyebrow="BILLCHASER · LEGAL"
      title="Terms of Service"
      description="These terms explain the rules for accessing and using BillChaser, including invoice management, payment tracking and automated customer reminders."
      updated={updated}
    >
      <Section title="1. About BillChaser and acceptance">
        <p>BillChaser is a cloud-based software service operated by Harsh Chaurasia (“BillChaser”, “we”, “us” or “our”). It helps businesses organise invoices and customer records, track amounts due, configure reminder schedules and review reminder activity.</p>
        <p>By creating an account, accessing or using BillChaser, you agree to these Terms of Service and our <a className="font-semibold text-[#0877df] underline underline-offset-2" href="/privacy">Privacy Policy</a>. If you use the service for a business or another organisation, you confirm that you are authorised to accept these terms on its behalf.</p>
      </Section>

      <Section title="2. Eligibility and your account">
        <p>BillChaser is intended for business use by people who can legally enter into a binding agreement. You must provide accurate account information, keep your sign-in credentials secure and promptly update information that changes.</p>
        <p>You are responsible for activity carried out through your account. Do not share credentials in a way that compromises account security. Contact us promptly if you suspect unauthorised access.</p>
      </Section>

      <Section title="3. What the service does">
        <p>Depending on the features available to your account, BillChaser lets you create and manage invoices, maintain customer contact details, record full or partial payments, view outstanding balances, configure reminder timing and templates, and inspect email reminder history.</p>
        <p>BillChaser may also let you connect a supported payment provider account so that payment links can be created and supported payment events can update invoice balances. Feature availability may vary by account, plan, provider and region.</p>
      </Section>

      <Section title="4. Your invoices, customers and content">
        <p>You retain your rights to the invoice, business, customer and other information that you submit to BillChaser (“User Content”). You give us permission to host, store, process, display and transmit that content only as reasonably needed to operate, secure, support and improve the service and as described in the Privacy Policy.</p>
        <p>You are responsible for the accuracy and lawfulness of User Content, including invoice amounts, due dates, customer names, email addresses, payment status and reminder wording. Check records before sending a reminder or relying on a balance.</p>
      </Section>

      <Section title="5. Automated reminders and customer communications">
        <p>You control whether reminders are enabled and the reminder stages, time zone, delivery time and templates configured in your workspace. The scheduler checks for eligible invoices periodically. As a result, a reminder may be processed shortly after the selected local delivery time rather than at an exact second. Email-provider processing, network conditions and recipient systems can also affect delivery.</p>
        <p>BillChaser records reminder attempts and provider responses where available. A status such as “sent to Resend” means the email request was accepted by the email provider; it does not guarantee that the message reached the recipient’s inbox, was read or resulted in payment.</p>
        <p>You must have a lawful basis to use a customer's contact details and send invoice-related messages. You are responsible for providing any notices required by law, using accurate recipients, keeping messages relevant to the invoice and complying with anti-spam, privacy and electronic communications rules. Do not use BillChaser to send unsolicited marketing or abusive messages.</p>
      </Section>

      <Section title="6. Payment integrations and payment links">
        <p>When you connect your own payment provider account (currently Razorpay is the supported gateway in the workspace), you authorise BillChaser to use the integration details you provide to create supported payment links and process provider notifications, such as full or partial payment events. You must use credentials belonging to an account you are authorised to connect and configure the provider's webhook as instructed.</p>
        <p>The payment provider, not BillChaser, processes the payer's transaction under the provider's terms. BillChaser does not hold customer funds, operate as a bank or guarantee that a payment will be authorised, settled or reconciled. You remain responsible for checking your provider account and correcting invoice records where necessary.</p>
        <p>Provider services are subject to their own terms, availability and fees. We are not responsible for outages, decisions or actions taken by a third-party payment provider.</p>
      </Section>

      <Section title="7. Plans, subscriptions and billing">
        <p>BillChaser's website currently displays a monthly plan at USD $9 per month and an annual plan at USD $89 per year. Prices, taxes, trial eligibility, billing dates and any renewal or cancellation details applicable to a purchase will be presented before checkout.</p>
        <p><strong>Subscription checkout is not currently available while payment-provider verification is being completed.</strong> You cannot purchase a BillChaser subscription through the website until checkout is enabled. When checkout becomes available, subscription payments will be handled by the payment provider shown at checkout, currently intended to be Dodo Payments.</p>
        <p>If subscriptions are enabled, your selected plan will be billed according to the frequency and terms disclosed during checkout. Any trial, renewal, cancellation, refund or tax treatment will be governed by the checkout disclosures, provider terms and applicable law. Read our <a className="font-semibold text-[#0877df] underline underline-offset-2" href="/refunds">Refund and Cancellation Policy</a> for the request process. Contact us at <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com">harshchaurasia076@gmail.com</a> with billing questions.</p>
      </Section>

      <Section title="8. Acceptable use">
        <p>You may not use BillChaser to break the law, infringe another person's rights, upload malicious code, probe or disrupt our systems, attempt unauthorised access, misrepresent payment status, send unlawful communications or interfere with another user's access.</p>
        <p>You must not reverse engineer or copy the service except where applicable law permits, resell access without our written permission, or use the service to process information you are not authorised to provide.</p>
      </Section>

      <Section title="9. Third-party services">
        <p>BillChaser relies on third-party services for functions such as application hosting, database and authentication services, transactional email and payment processing. These providers operate under their own terms and privacy practices. Their availability and processing may affect BillChaser features.</p>
      </Section>

      <Section title="10. Availability, changes and support">
        <p>We work to keep BillChaser available and secure, but we do not promise uninterrupted or error-free operation. We may maintain, update, suspend or change features to protect users, comply with law or improve the service. We will take reasonable steps to communicate material changes where appropriate.</p>
        <p>Questions or support requests can be sent to <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com">harshchaurasia076@gmail.com</a>.</p>
      </Section>

      <Section title="11. Suspension and termination">
        <p>You may stop using BillChaser at any time. We may suspend or restrict access if we reasonably believe an account is being used unlawfully, creates a security or operational risk, violates these terms or creates risk to other users or third parties. Where practical, we will provide notice and an opportunity to address the issue.</p>
        <p>After account closure, access to workspace content may end. You are responsible for exporting information you need before closing your account. Some information may be retained where required for legal, security, dispute-resolution or legitimate record-keeping purposes, as described in the Privacy Policy.</p>
      </Section>

      <Section title="12. Disclaimers">
        <p>BillChaser is an administrative software tool. It is not a bank, payment processor, debt collection agency, law firm, accounting firm or provider of financial, tax or legal advice. It does not guarantee that an invoice will be paid, a reminder will be delivered or a payment will be recovered.</p>
        <p>You are responsible for your business decisions, customer relationships, invoice terms, tax obligations, payment-provider arrangements and compliance with laws that apply to your business.</p>
      </Section>

      <Section title="13. Limitation of liability">
        <p>To the extent permitted by applicable law, BillChaser will not be liable for indirect, incidental, special or consequential loss, loss of profits, loss of business opportunity, loss of goodwill, or loss arising from a third-party provider, inaccurate User Content, missed or delayed email delivery, or a payer's failure to pay.</p>
        <p>Nothing in these terms excludes or limits liability that cannot lawfully be excluded or limited. Where liability may be limited, it will be limited to the extent permitted by applicable law.</p>
      </Section>

      <Section title="14. Changes to these terms and contact">
        <p>We may update these terms as BillChaser changes. We will update the “Last updated” date above and, where a change is material, take reasonable steps to notify account holders. Continued use after an update takes effect means you accept the revised terms to the extent permitted by law.</p>
        <p>For questions about these terms, contact <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com">harshchaurasia076@gmail.com</a>.</p>
      </Section>
    </LegalPageShell>
  );
}
