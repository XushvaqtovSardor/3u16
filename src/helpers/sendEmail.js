import nodemailer from "nodemailer";
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.email_user,
    pass: process.env.email_password,
  },
});
export const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: `"Xushvaqtov Sardor" <${process.env.email_user}>`,
      to,
      subject,
      html,
    });
  } catch (e) {
    console.error("Email error:", e.message);
  }
};
export { transporter };
