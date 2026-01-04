const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

exports.sendResetPasswordMail = async (email, doctorId) => {
  const resetUrl = `http://localhost:3000/reset-password/${doctorId}`;

  await transporter.sendMail({
    from: `"Clinic Admin" <${process.env.MAIL_USER}>`,
    to: email,
    subject: "Set Your Password",
    html: `
      <p>Welcome!</p>
      <p>Your account has been created.</p>
      <p>
        <a href="${resetUrl}">
          Click here to set your password
        </a>
      </p>
    `
  });
};
