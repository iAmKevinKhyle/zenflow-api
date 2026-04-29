import transporter, { accountEmail } from "../config/node-mailer.js";

export const sendApplicationStatusEmail = async (options) => {
  const mailOptions = {
    from: `ZenFlow Support <${accountEmail}>`,
    to: /* options.email */ 'gepulle.kevs@gmail.com',
    subject: options.subject,
    html: options.html,
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) return console.log(error, "Error sending email");

    console.log("Email sent: " + info.response);
  });
};
