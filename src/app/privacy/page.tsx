import type { Metadata } from "next";
import LegalPageShell from "../components/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy | BillChaser",
  description: "Learn how BillChaser collects, uses, stores and shares account, invoice, customer and reminder information.",
  alternates: { canonical: "/privacy" },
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

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      eyebrow="BILLCHASER · LEGAL"
      title="Privacy Policy"
      description="This policy explains what information BillChaser handles, why it is used, which service providers help operate the platform and the choices available to you."
      updated={updated}
    >
      <Section title="1. Who this policy applies to">
        <p>This Privacy Policy applies to BillChaser, a cloud-based service operated by Harsh Chaurasia (“BillChaser”, “we”, “us” or “our”), and to information handled through <a className="font-semibold text-[#0877df] underline underline-offset-2" href="https://www.billchaser.net">www.billchaser.net</a> and the BillChaser workspace.</p>
        <p>BillChaser is designed for businesses that manage invoices and customer payment follow-ups. If you receive an invoice or reminder from a BillChaser user, that business is generally responsible for the customer information it enters and for explaining its own privacy practices to you.</p>
      </Section>

      <Section title="2. Information we collect or process">
        <p><strong>Account information.</strong> We process information such as your email address, authentication records and account identifiers to create and secure your account.</p>
        <p><strong>Workspace and invoice information.</strong> Depending on how you use the service, this can include business details, invoice numbers, descriptions, issue and due dates, line items, amounts, currencies, payment status, notes and related records.</p>
        <p><strong>Customer information you enter.</strong> This can include names, email addresses, phone numbers and other contact or billing details for people or businesses associated with your invoices.</p>
        <p><strong>Reminder and email activity.</strong> We process reminder schedules, selected time zones, email templates, recipient addresses, message content, send timestamps and delivery-provider responses so the service can send and display reminder activity.</p>
        <p><strong>Payment integration information.</strong> If you connect a payment gateway, we process the provider account identifier, connection settings, payment-link references, webhook events and payment status information needed to reconcile invoices. Razorpay API key identifiers and encrypted API/webhook secrets are stored to support the connection.</p>
        <p><strong>Subscription and billing information.</strong> When subscription checkout is enabled, we may receive plan, subscription status, provider customer or subscription identifiers, billing-period dates and transaction status from the subscription provider. Payment credentials are handled through the provider's payment flow.</p>
        <p><strong>Technical and usage information.</strong> Our hosting and security infrastructure may process device, browser, request, diagnostic and log information, including IP address and timestamps, to deliver, protect and troubleshoot the service.</p>
      </Section>

      <Section title="3. How we use information">
        <p>We use information to provide and maintain user accounts; store and display invoices and customer records; calculate balances from recorded payment information; schedule and send invoice-related reminders; record email attempts; operate payment integrations; administer subscriptions when available; respond to support requests; prevent fraud and abuse; secure our systems; and comply with legal obligations.</p>
        <p>The homepage visitor counter records an aggregate visit count. The counter uses browser session storage to avoid counting repeated page refreshes in the same tab session and stores a visit timestamp for the counter rather than a named visitor profile. Our hosting and security providers may separately process technical request logs as described above.</p>
      </Section>

      <Section title="4. How information is shared with service providers">
        <p>We use service providers to operate BillChaser. Depending on the feature used, information may be processed by:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li><strong>Supabase:</strong> account authentication and application database services for workspace records.</li>
          <li><strong>Cloudflare:</strong> website hosting, application execution, scheduled background processing, delivery and security infrastructure.</li>
          <li><strong>Resend:</strong> transactional email delivery for invoice and payment reminder messages, including recipient addresses and message content.</li>
          <li><strong>Razorpay:</strong> payment links and payment-status processing when a BillChaser user connects their own Razorpay account. The user’s payment relationship is with their selected provider.</li>
          <li><strong>Dodo Payments:</strong> intended subscription checkout and subscription-payment processing for BillChaser when that feature is approved and enabled. BillChaser subscription checkout is not currently available.</li>
        </ul>
        <p>We may also disclose information where required by law, to protect users or the service, to investigate suspected abuse, or as part of a business reorganisation or transfer subject to appropriate safeguards.</p>
      </Section>

      <Section title="5. Customer information entered by a BillChaser user">
        <p>If you use BillChaser to store information about your own customers, you are responsible for ensuring that you are authorised to provide that information and to send invoice-related reminders. You should give your customers any privacy notice required by applicable law and respond to their requests about the information you control.</p>
        <p>We process this customer information to provide the service to the BillChaser account holder, such as storing invoice details and sending reminders at the account holder’s direction. If you are a customer who received an invoice reminder, contact the business that issued the invoice to ask about the invoice or its use of your details.</p>
      </Section>

      <Section title="6. Cookies and similar technologies">
        <p>BillChaser uses essential browser storage and session mechanisms for functions such as authentication, security, remembering preferences and the anonymous homepage visit counter. The visit counter uses session storage in the browser; it does not create a named visitor account or advertising profile.</p>
        <p>Your browser settings can limit or clear storage, but doing so may affect sign-in, preferences or other website functionality. Third-party providers may use their own technologies when you interact with their services.</p>
      </Section>

      <Section title="7. Security">
        <p>We use technical and organisational measures designed to protect information, including authenticated access controls and protected server-side processing. Payment integration secrets are encrypted by the application before they are stored. No internet service or storage method can be guaranteed to be completely secure, so keep your account credentials and connected provider credentials confidential.</p>
      </Section>

      <Section title="8. Retention and deletion">
        <p>We keep information for as long as reasonably necessary to provide the service, maintain account and payment records, resolve disputes, enforce our terms, protect the platform and meet legal obligations. Retention periods depend on the type of information and the reason it is held.</p>
        <p>You can contact us to request access, correction or deletion of account information. We may need to verify your identity before acting. Some records may be retained where required or permitted by law, for security, accounting, dispute resolution or backup recovery. Deleting information from BillChaser does not necessarily delete information held independently by a payment or email provider.</p>
      </Section>

      <Section title="9. International processing">
        <p>BillChaser and its service providers may process information in countries other than the country where you or your customers are located. Where applicable data-protection laws require safeguards for international transfers, we will rely on an appropriate transfer mechanism or other permitted basis.</p>
      </Section>

      <Section title="10. Your choices and privacy rights">
        <p>Depending on where you live, you may have rights to request access to, correction of, deletion of, restriction of or a copy of personal information, or to object to certain processing. You may also be able to withdraw consent where processing relies on consent. These rights are subject to applicable law and exceptions.</p>
        <p>To make a privacy request, email <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com">harshchaurasia076@gmail.com</a> using the subject “Privacy Request”. If your information was entered by a BillChaser user in an invoice or customer record, we may direct you to that business as the account holder responsible for the record.</p>
      </Section>

      <Section title="11. Children">
        <p>BillChaser is a business software service and is not intended for children. We do not knowingly seek to collect personal information directly from children through the account registration process. Contact us if you believe a child’s information has been submitted to the service.</p>
      </Section>

      <Section title="12. Changes to this policy">
        <p>We may update this policy when our features, providers or legal obligations change. We will revise the “Last updated” date at the top of this page and take reasonable steps to provide notice of material changes where appropriate.</p>
      </Section>

      <Section title="13. Contact">
        <p>For questions or requests about this Privacy Policy or our handling of information, contact:</p>
        <p><strong>Harsh Chaurasia, Founder of BillChaser</strong><br />Email: <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com">harshchaurasia076@gmail.com</a><br />Website: <a className="font-semibold text-[#0877df] underline underline-offset-2" href="https://www.billchaser.net">https://www.billchaser.net</a></p>
      </Section>
    </LegalPageShell>
  );
}
