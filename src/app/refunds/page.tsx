import type { Metadata } from "next";
import LegalPageShell from "../components/LegalPageShell";

export const metadata: Metadata = {
  title: "Refund and Cancellation Policy | BillChaser",
  description: "How to cancel a BillChaser subscription and request a refund.",
  alternates: { canonical: "/refunds" },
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

export default function RefundsPage() {
  return (
    <LegalPageShell
      eyebrow="BILLCHASER · BILLING"
      title="Refund and Cancellation Policy"
      description="This policy explains how to manage or cancel a BillChaser subscription and how to contact us about a billing or refund request."
      updated={updated}
    >
      <Section title="1. Current subscription availability">
        <p>BillChaser currently displays a monthly subscription at USD $9 per month and an annual subscription at USD $89 per year. Subscription checkout is temporarily unavailable while payment-provider verification is being completed. No new BillChaser subscription payments are being accepted through the website at this time.</p>
        <p>When checkout becomes available, the price, billing interval, any trial, renewal date and applicable terms will be shown before you confirm a purchase. The checkout disclosures and any mandatory rights under applicable law will apply to that purchase.</p>
      </Section>

      <Section title="2. How to cancel a subscription">
        <p>When a paid subscription is active, sign in to BillChaser and open <strong>Billing &amp; Subscription</strong>. Select <strong>Manage or cancel subscription</strong> to open the payment provider's customer portal, where the available subscription-management and cancellation actions are shown.</p>
        <p>Where the provider confirms cancellation at the end of the current billing period, your subscription will not renew for the following period and access will ordinarily remain available until the displayed period end. The provider's confirmation and the terms shown at checkout determine the effective cancellation date.</p>
        <p>If you cannot access the customer portal, email <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com?subject=BillChaser%20Subscription%20Cancellation">harshchaurasia076@gmail.com</a> from your account email and ask for cancellation assistance. Include your account email and, where available, the subscription or transaction reference. Please contact us before the next renewal date so there is time to review the request.</p>
      </Section>

      <Section title="3. Free trials and renewals">
        <p>If a 7-day free trial is offered at checkout, the checkout page will show the trial end date and the recurring plan price. Unless the checkout expressly says otherwise, the subscription is scheduled to renew at the selected plan price after the trial. To avoid a renewal charge, cancel through the customer portal before the trial ends and check that the provider confirms the cancellation.</p>
        <p>A free trial is available only where the account is shown as eligible. Trial availability and renewal details are presented before checkout and may be subject to the provider's terms.</p>
      </Section>

      <Section title="4. How to request a refund">
        <p>To request a refund review, email <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com?subject=BillChaser%20Refund%20Request">harshchaurasia076@gmail.com</a> using the subject <strong>BillChaser Refund Request</strong>. Send the request from your BillChaser account email and include the transaction or receipt reference, charge date, plan, and a short explanation of the issue. Do not email full card numbers, passwords or other payment credentials.</p>
        <p>We review refund requests individually, taking account of the checkout terms, the circumstances of the charge, service access and applicable consumer-protection law. You may contact us about duplicate or incorrect charges, a payment taken after a confirmed cancellation, or a material issue that prevented access to a paid service. We will explain the outcome and, where a refund is approved, arrange it through the original payment provider or payment method as applicable.</p>
        <p>Cancellation by itself does not automatically create a refund for a billing period that has already started. Unless the checkout terms or applicable law require otherwise, unused time in a current monthly or annual billing period is not automatically refunded or prorated. Nothing in this policy limits any non-waivable refund, cancellation or other consumer rights that apply to you.</p>
      </Section>

      <Section title="5. Payment provider processing">
        <p>BillChaser intends to use Dodo Payments for BillChaser subscription checkout once verification is complete. If your subscription payment is processed by Dodo Payments, the provider may be involved in reviewing or processing the refund and may apply its own buyer-facing procedures. We will help route a request where needed. The provider's receipt and checkout terms will identify the payment processor and any relevant support route.</p>
        <p>Payments made by your own customers through a payment gateway that you connect to BillChaser, such as your own Razorpay account, are separate from BillChaser subscription fees. For a payment on one of your invoices, the customer should contact the business that issued the invoice; the connected payment provider's terms govern the transaction.</p>
      </Section>

      <Section title="6. Contact">
        <p>For cancellation help or a refund request, contact:</p>
        <p><strong>Harsh Chaurasia, Founder of BillChaser</strong><br />Email: <a className="font-semibold text-[#0877df] underline underline-offset-2" href="mailto:harshchaurasia076@gmail.com">harshchaurasia076@gmail.com</a><br />Website: <a className="font-semibold text-[#0877df] underline underline-offset-2" href="https://www.billchaser.net">https://www.billchaser.net</a></p>
      </Section>
    </LegalPageShell>
  );
}
