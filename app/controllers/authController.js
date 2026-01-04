// controllers/authController.js
const pool = require("../../db");
const bcrypt = require("bcryptjs");

// LOGIN (Admin Check)
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Step 1: Check admin table
    const [adminRows] = await pool.query(
      "SELECT * FROM admin WHERE email=?",
      [email]
    );

    if (adminRows.length > 0) {
      const admin = adminRows[0];

      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) {
        return res.status(401).json({
          status: false,
          msg: "Incorrect Password"
        });
      }

      // Admin login
      if (admin.role_id === 1) {
        return res.json({
          status: true,
          msg: "Admin login successful",
          role: "admin",
          data: {
            id: admin.id,
            email: admin.email,
            role_id: admin.role_id
          }
        });
      }

      // Not admin → treat as doctor
      const [doctorRows] = await pool.query(
        "SELECT * FROM doctors WHERE email=?",
        [email]
      );

      if (doctorRows.length === 0) {
        return res.status(403).json({
          status: false,
          msg: "Doctor account not found"
        });
      }

      const doctor = doctorRows[0];

      return res.json({
        status: true,
        msg: "Doctor login successful",
        role: "doctor",
        data: {
          id: doctor.id,
          doctor_name: doctor.doctor_name,
          email: doctor.email,
          role_id: 2
        }
      });
    }

    // Step 2: Email not in admin table
    return res.status(400).json({
      status: false,
      msg: "Invalid Email"
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({
      status: false,
      msg: "Server Error"
    });
  }
};

// Add admin
exports.signup = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check empty
    if (!email || !password) {
      return res.status(400).json({
        status: false,
        msg: "Email and Password required"
      });
    }

    // Check email exists
    const [exists] = await pool.query("SELECT * FROM admin WHERE email=?", [email]);

    if (exists.length > 0) {
      return res.status(409).json({
        status: false,
        msg: "Email already exists"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert admin
    const [result] = await pool.query(
      "INSERT INTO admin (email, password) VALUES (?, ?)",
      [email, hashedPassword]
    );

    return res.status(201).json({
      status: true,
      msg: "Admin created successfully",
      admin: {
        id: result.insertId,
        email
      }
    });

  } catch (err) {
    console.error("Signup Error:", err);
    res.status(500).json({
      status: false,
      msg: "Server Error",
      err
    });
  }
};

// FORGOT PASSWORD (OTP Insert/Update Logic)
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Check user exists
    const [user] = await pool.query("SELECT * FROM users WHERE email=?", [email]);

    if (user.length === 0)
      return res.status(400).json({ status: false, msg: "Email Not Found" });

    const otp = Math.floor(100000 + Math.random() * 900000);

    // Check if already in forgot table
    const [fp] = await pool.query("SELECT * FROM forgot WHERE email=?", [email]);

    if (fp.length > 0) {
      await pool.query("UPDATE forgot SET otp=? WHERE email=?", [otp, email]);
    } else {
      await pool.query("INSERT INTO forgot (email, otp) VALUES (?, ?)", [email, otp]);
    }

    // Normally send email here...

    res.json({ status: true, msg: "OTP Sent", otp }); // remove otp in production
  } catch (err) {
    res.status(500).json({ status: false, msg: "Server Error", err });
  }
};

//Reset Password
exports.resetPassword = async (req, res) => {
  try {
    const { email, new_password } = req.body;

    if (!email || !new_password) {
      return res.status(400).json({ status: false, msg: "Email & Password required" });
    }

    // Check admin exist
    const [admin] = await pool.query("SELECT * FROM admin WHERE email=?", [email]);

    if (admin.length === 0) {
      return res.status(404).json({ status: false, msg: "Admin not found" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(new_password, salt);

    // Update password
    await pool.query(
      "UPDATE admin SET password=? WHERE email=?",
      [hashedPassword, email]
    );

    res.json({ status: true, msg: "Password reset successfully" });

  } catch (err) {
    res.status(500).json({ status: false, msg: "Server Error", err });
  }
};
