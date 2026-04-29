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
