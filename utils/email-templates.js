// utils/emailTemplates.js

const escapeHTML = (str = "") =>
  str.replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[char];
  });

const baseTemplate = ({ title, content }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${title}</title>
</head>
<body style="margin:0; padding:0; background-color:#f4f6f8; font-family: Arial, sans-serif;">
  
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8; padding:20px 0;">
    <tr>
      <td align="center">

        <!-- Container -->
        <table width="100%" max-width="600" cellpadding="0" cellspacing="0"
          style="background:#ffffff; border-radius:8px; overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="background:#4f46e5; padding:20px; text-align:center; color:#ffffff; font-size:20px; font-weight:bold;">
              ZenFlow
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:30px; color:#333333; font-size:14px; line-height:1.6;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px; text-align:center; font-size:12px; color:#888888;">
              © ${new Date().getFullYear()} ZenFlow. All rights reserved.
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;

export const createApplicationStatusEmail = ({
  isApproved,
  email,
  adminNotes,
}) => {
  const safeEmail = escapeHTML(email);
  const safeNotes = escapeHTML(adminNotes || "Documentation issues");

  const subject = isApproved
    ? "Welcome to ZenFlow Pro!"
    : "Update on your ZenFlow Application";

  const content = isApproved
    ? `
      <h2 style="margin-top:0;">🎉 Congratulations!</h2>
      <p>Hi ${safeEmail},</p>
      <p>Your professional profile has been <strong>successfully verified</strong>.</p>

      <p>You can now log in and set your availability to start receiving bookings.</p>

      <div style="margin:30px 0; text-align:center;">
        <a href="https://your-app.com/login"
           style="background:#4f46e5; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; display:inline-block;">
           Go to Dashboard
        </a>
      </div>
    `
    : `
      <h2 style="margin-top:0;">Application Status Update</h2>
      <p>Hi ${safeEmail},</p>

      <p>We reviewed your application but unfortunately, we couldn’t verify it at this time.</p>

      <p><strong>Reason:</strong> ${safeNotes}</p>

      <p>Please re-upload your documents for a secondary review.</p>

      <div style="margin:30px 0; text-align:center;">
        <a href="https://your-app.com/reapply"
           style="background:#dc2626; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; display:inline-block;">
           Re-submit Application
        </a>
      </div>
    `;

  return {
    subject,
    html: baseTemplate({ title: subject, content }),
  };
};

export const createTopUpStatusEmail = ({
  isApproved,
  email,
  amount,
  referenceNumber,
}) => {
  const safeEmail = escapeHTML(email);
  const safeReference = escapeHTML(referenceNumber);
  const safeAmount = Number(amount).toLocaleString();

  const subject = isApproved
    ? "Your Wallet Top-up Was Approved"
    : "Your Wallet Top-up Was Rejected";

  const content = isApproved
    ? `
      <h2 style="margin-top:0;">✅ Top-up Successful</h2>

      <p>Hi ${safeEmail},</p>

      <p>Your wallet top-up request has been <strong>approved</strong>.</p>

      <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
        <p style="margin:0;"><strong>Amount:</strong> ₱${safeAmount}</p>
        <p style="margin:8px 0 0;"><strong>Reference Number:</strong> ${safeReference}</p>
      </div>

      <p>The amount has already been added to your wallet balance.</p>

      <div style="margin:30px 0; text-align:center;">
        <a href="https://your-app.com/wallet"
           style="background:#16a34a; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; display:inline-block;">
           View Wallet
        </a>
      </div>
    `
    : `
      <h2 style="margin-top:0;">❌ Top-up Rejected</h2>

      <p>Hi ${safeEmail},</p>

      <p>Unfortunately, your wallet top-up request was <strong>rejected</strong>.</p>

      <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
        <p style="margin:0;"><strong>Amount:</strong> ₱${safeAmount}</p>
        <p style="margin:8px 0 0;"><strong>Reference Number:</strong> ${safeReference}</p>
      </div>

      <p>If you believe this was a mistake, please contact support or submit another request.</p>

      <div style="margin:30px 0; text-align:center;">
        <a href="https://your-app.com/topup"
           style="background:#dc2626; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; display:inline-block;">
           Submit Another Request
        </a>
      </div>
    `;

  return {
    subject,
    html: baseTemplate({
      title: subject,
      content,
    }),
  };
};

export const createPayoutStatusEmail = ({
  isApproved,
  email,
  amount,
  referenceNumber,
}) => {
  const safeEmail = escapeHTML(email);
  const safeReference = escapeHTML(referenceNumber || "N/A");
  const safeAmount = Number(amount).toLocaleString();

  const subject = isApproved
    ? "Your Payout Request Was Approved"
    : "Your Payout Request Was Rejected";

  const content = isApproved
    ? `
      <h2 style="margin-top:0;">💸 Payout Approved</h2>

      <p>Hi ${safeEmail},</p>

      <p>Your payout request has been <strong>approved</strong> and processed successfully.</p>

      <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
        <p style="margin:0;"><strong>Amount:</strong> ₱${safeAmount}</p>
        <p style="margin:8px 0 0;"><strong>Reference Number:</strong> ${safeReference}</p>
      </div>

      <p>The funds should reflect in your selected payout account shortly.</p>

      <div style="margin:30px 0; text-align:center;">
        <a href="https://your-app.com/wallet"
           style="background:#16a34a; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; display:inline-block;">
           View Wallet
        </a>
      </div>
    `
    : `
      <h2 style="margin-top:0;">⚠️ Payout Rejected</h2>

      <p>Hi ${safeEmail},</p>

      <p>Your payout request was <strong>rejected</strong>.</p>

      <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
        <p style="margin:0;"><strong>Amount:</strong> ₱${safeAmount}</p>
      </div>

      <p>The amount has been returned to your wallet balance.</p>

      <div style="margin:30px 0; text-align:center;">
        <a href="https://your-app.com/wallet"
           style="background:#dc2626; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; display:inline-block;">
           View Wallet
        </a>
      </div>
    `;

  return {
    subject,
    html: baseTemplate({
      title: subject,
      content,
    }),
  };
};

export const createBookingStatusEmail = ({
  type, // booking_created | therapist_confirmed | customer_cancelled | therapist_cancelled | booking_completed
  recipientName,
  therapistName,
  serviceName,
  bookingDate,
  startTime,
  amount,
}) => {
  const safeRecipient = escapeHTML(recipientName || "User");
  const safeTherapist = escapeHTML(therapistName || "Unknown");
  const safeService = escapeHTML(serviceName || "Therapy Session");

  const formattedAmount = Number(amount || 0).toLocaleString();

  const formattedDate = new Date(bookingDate).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  let subject = "";
  let content = "";

  switch (type) {
    case "booking_created":
      subject = "Booking request has been received";

      content = `
        <h2 style="margin-top:0;">📅 Booking Received</h2>

        <p>Hi ${safeTherapist},</p>

        <p>Your have received a new booking request.</p>

        <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
          <p><strong>Customer:</strong> ${safeRecipient}</p>
          <p><strong>Service:</strong> ${safeService}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime}</p>
          <p><strong>Amount Locked:</strong> ₱${formattedAmount}</p>
        </div>

        <p>Customer payment has been securely locked until the booking is completed.</p>
      `;
      break;

    case "therapist_confirmed":
      subject = "Your Booking Was Confirmed";

      content = `
        <h2 style="margin-top:0;">✅ Booking Confirmed</h2>

        <p>Hi ${safeRecipient},</p>

        <p>${safeTherapist} has confirmed your booking.</p>

        <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
          <p><strong>Service:</strong> ${safeService}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime}</p>
        </div>

        <p>Please receive your therapist respectfully.</p>
      `;
      break;

    case "customer_cancelled":
      subject = "Booking Cancelled by Customer";

      content = `
        <h2 style="margin-top:0;">❌ Booking Cancelled</h2>

        <p>Hi ${safeTherapist},</p>

        <p>${safeRecipient} has cancelled the booking.</p>

        <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
          <p><strong>Service:</strong> ${safeService}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime}</p>
        </div>
      `;
      break;

    case "therapist_cancelled":
      subject = "Booking Cancelled by Therapist";

      content = `
        <h2 style="margin-top:0;">⚠️ Booking Cancelled</h2>

        <p>Hi ${safeRecipient},</p>

        <p>${safeTherapist} has cancelled your booking.</p>

        <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
          <p><strong>Service:</strong> ${safeService}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime}</p>
        </div>

        <p>If payment was locked, your funds will be returned automatically.</p>
      `;
      break;

    case "booking_completed":
      subject = "Booking Marked as Completed";

      content = `
        <h2 style="margin-top:0;">🎉 Booking Completed</h2>

        <p>Hi ${safeTherapist},</p>

        <p>Your booking has been marked as completed successfully.</p>

        <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
          <p><strong>Customer:</strong> ${safeRecipient}</p>
          <p><strong>Service:</strong> ${safeService}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime}</p>
          <p><strong>Amount Paid:</strong> ₱${formattedAmount}</p>
        </div>

        <p>Thank you for using our platform. Your payment has been transfer to your wallet</p>
      `;
      break;

    case "therapist_rejected":
      subject = "Booking Rejected by Therapist";

      content = `
        <h2 style="margin-top:0;">⚠️ Booking Rejected</h2>

        <p>Hi ${safeRecipient},</p>

        <p>${safeTherapist} has rejected your booking.</p>

        <div style="background:#f5f5f5; padding:16px; border-radius:8px; margin:20px 0;">
          <p><strong>Service:</strong> ${safeService}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime}</p>
        </div>

        <p>If payment was locked, your funds will be returned automatically.</p>
      `;
      break;

    default:
      subject = "Booking Status Update";

      content = `
        <p>Your booking status has been updated.</p>
      `;
  }

  return {
    subject,
    html: baseTemplate({
      title: subject,
      content,
    }),
  };
};

export const createDisputeStatusEmail = ({
  type, // dispute_filed | counter_submitted | dispute_resolved
  recipientName,
  reporterName, // Usually the customer
  therapistName,
  serviceName,
  bookingId,
  verdict, // refund_customer | pay_therapist
  amount,
  adminNotes
}) => {
  const safeRecipient = escapeHTML(recipientName || "User");
  const safeReporter = escapeHTML(reporterName || "User");
  const safeTherapist = escapeHTML(therapistName || "Therapist");
  const safeService = escapeHTML(serviceName || "Session");
  
  const formattedAmount = Number(amount || 0).toLocaleString();
  const shortId = bookingId ? bookingId.toString().slice(-6).toUpperCase() : "N/A";

  let subject = "";
  let content = "";

  switch (type) {
    case "dispute_filed":
      subject = `Dispute Filed for Booking #${shortId}`;
      content = `
        <h2 style="margin-top:0; color:#e11d48;">⚖️ Dispute Filed</h2>
        <p>Hi ${safeTherapist},</p>
        <p>A dispute has been filed regarding your session with <strong>${safeReporter}</strong> for ${safeService}.</p>
        <div style="background:#fff1f2; padding:16px; border-radius:8px; border:1px solid #fecdd3; margin:20px 0;">
          <p style="margin:0;"><strong>Booking ID:</strong> #${shortId}</p>
          <p style="margin:5px 0 0 0;"><strong>Status:</strong> Awaiting your response</p>
        </div>
        <p>You have <strong>24 hours</strong> to submit a counter-claim and provide evidence from your dashboard. If you fail to respond, the system may automatically refund the customer.</p>
      `;
      break;

    case "counter_submitted":
      subject = `Counter-claim Submitted: #${shortId}`;
      content = `
        <h2 style="margin-top:0; color:#0f172a;">📩 Counter-claim Received</h2>
        <p>Hi ${safeReporter},</p>
        <p>Therapist ${safeTherapist} has submitted a counter-claim regarding your dispute for <strong>${safeService}</strong>.</p>
        <div style="background:#f8fafc; padding:16px; border-radius:8px; border:1px solid #e2e8f0; margin:20px 0;">
          <p style="margin:0;"><strong>Booking ID:</strong> #${shortId}</p>
          <p style="margin:5px 0 0 0;"><strong>Next Step:</strong> Administrative Review</p>
        </div>
        <p>An administrator will now review the evidence provided by both parties. You will be notified once a final decision is made.</p>
      `;
      break;

    case "dispute_resolved":
      const isRefund = verdict === "refund_customer";
      subject = `Final Decision: Dispute #${shortId}`;
      
      content = `
        <h2 style="margin-top:0; color:#0d9488;">🏛️ Dispute Resolved</h2>
        <p>Hi ${safeRecipient},</p>
        <p>The administrative review for your dispute regarding <strong>${safeService}</strong> is complete.</p>
        
        <div style="background:#f0fdfa; padding:16px; border-radius:8px; border:1px solid #ccfbf1; margin:20px 0;">
          <p><strong>Verdict:</strong> ${isRefund ? "Full Refund to Customer" : "Payment Released to Therapist"}</p>
          ${adminNotes ? `<p><strong>Admin Remarks:</strong> ${escapeHTML(adminNotes)}</p>` : ""}
          <p><strong>Amount:</strong> ₱${formattedAmount}</p>
        </div>

        <p>This decision is final. If a refund or payment was granted, your wallet balance has been updated accordingly.</p>
      `;
      break;

    default:
      subject = "Dispute Status Update";
      content = `<p>There is an update regarding your booking dispute.</p>`;
  }

  return {
    subject,
    html: baseTemplate({
      title: subject,
      content,
    }),
  };
};