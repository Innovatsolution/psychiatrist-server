const bcrypt = require("bcryptjs");
const pool = require("../../db");

exports.signup = async (req, res) => {
  try {
    const { username, email, mobile, password } = req.body;

    // Validation
    if (!username || !email || !mobile || !password) {
      return res.status(400).json({
        status: false,
        msg: "All fields are required"
      });
    }

    // Check existing email or mobile
    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email=? OR mobile=?",
      [email, mobile]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        status: false,
        msg: "Email or Mobile already exists"
      });
    }

    // Encrypt password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
   const [result] = await pool.query(
      `INSERT INTO users (username, email, mobile, password)
       VALUES (?, ?, ?, ?)`,
      [username, email, mobile, hashedPassword]
    );

    // Send response with user data
    res.json({
      status: true,
      msg: "Signup successful",
      data: {
        id: result.insertId,
        username,
        email
      }
    });

  } catch (error) {
    console.error("SIGNUP ERROR:", error);
    res.status(500).json({
      status: false,
      msg: "Server error"
    });
  }
};
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        status: false,
        msg: "Email and password are required"
      });
    }

    // Check user exists
    const [users] = await pool.query(
      "SELECT id, username, email, password, status FROM users WHERE email=?",
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        status: false,
        msg: "Invalid email or password"
      });
    }

    const user = users[0];

    // Check account status
    if (user.status !== 1) {
      return res.status(403).json({
        status: false,
        msg: "Account is inactive"
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        status: false,
        msg: "Invalid email or password"
      });
    }

    // Success
    res.json({
      status: true,
      msg: "Login successful",
      data: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);
    res.status(500).json({
      status: false,
      msg: "Server error"
    });
  }
};


exports.getUsers = async (req, res) => {
  try {
    const { search } = req.query;

    let query = "SELECT id, username, email, mobile, status FROM users";
    let params = [];

    // If search exists → apply filter
    if (search) {
      query += `
        WHERE username LIKE ? 
        OR email LIKE ? 
        OR mobile LIKE ?
      `;
      const searchValue = `%${search}%`;
      params = [searchValue, searchValue, searchValue];
    }

    const [users] = await pool.query(query, params);
    console.log(users)
    res.json({
      status: true,
      msg: "Users fetched successfully",
      data: users
    });

  } catch (error) {
    console.error("GET USERS ERROR:", error);
    res.status(500).json({
      status: false,
      msg: "Server error"
    });
  }
};
