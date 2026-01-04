// controllers/doctorController.js
const pool = require("../../db");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const { sendResetPasswordMail } = require("../utils/mailer");


//Add doctor
exports.addDoctor = async (req, res) => {
  try {
    const { doctor_name, email, experience, education, specialist } = req.body;

    if (!req.file)
      return res.status(400).json({ status: false, msg: "Image Required" });

    if (!email)
      return res.status(400).json({ status: false, msg: "Email is required" });

    // Check email already exists
    const [exist] = await pool.query(
      "SELECT id FROM doctors WHERE email=?",
      [email]
    );
    if (exist.length > 0) {
      return res.status(400).json({
        status: false,
        msg: "Email already exists"
      });
    }

    // Image → base64
    const fileData = fs.readFileSync(req.file.path);
    const base64Image = fileData.toString("base64");
    fs.unlinkSync(req.file.path);

    // Insert doctor
    const [result] = await pool.query(
      `INSERT INTO doctors 
      (doctor_image, doctor_name, email, experience, education, specialist)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [base64Image, doctor_name, email, experience, education, specialist]
    );

    const doctorId = result.insertId;

    // Create admin account
    const defaultPassword = "123456";
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    await pool.query(
      `INSERT INTO admin (role_id, email, password)
       VALUES ( 2, ?, ?)`,
      [email, hashedPassword]
    );

    // Send reset password mail
    // await sendResetPasswordMail(email, doctorId);

    res.json({
      status: true,
      msg: "Doctor added successfully. Reset password email sent."
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      status: false,
      msg: "Server Error",
      err: err.message
    });
  }
};



//Get doctors
exports.getAllDoctors = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM doctors ORDER BY id DESC");

    res.json({
      status: true,
      data: rows
    });
  } catch (err) {
    res.status(500).json({
      status: false,
      msg: "Server Error",
      err
    });
  }
};

//Update doctor

//Update doctor
exports.updateDoctor = async (req, res) => {
  try {
    const {
      id,
      doctor_name,
      experience,
      education,
      specialist
    } = req.body;

    if (!id) {
      return res.status(400).json({ status: false, msg: "Doctor ID required" });
    }

    const [doctor] = await pool.query(
      "SELECT * FROM doctors WHERE id=?",
      [id]
    );

    if (doctor.length === 0) {
      return res.status(404).json({ status: false, msg: "Doctor not found" });
    }

    let base64Image = doctor[0].doctor_image;

    if (req.file) {
      const fileData = fs.readFileSync(req.file.path);
      base64Image = fileData.toString("base64");
      fs.unlinkSync(req.file.path);
    }

    await pool.query(
      `UPDATE doctors 
       SET doctor_image=?, doctor_name=?, experience=?, education=?, specialist=?
       WHERE id=?`,
      [base64Image, doctor_name, experience, education, specialist, id]
    );

    res.json({
      status: true,
      msg: "Doctor updated successfully"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      status: false,
      msg: "Server Error",
      err: err.message
    });
  }
};


//Delete doctor
exports.deleteDoctor = async (req, res) => {
  try {
    const { doctor_name, specialist, education } = req.body;

    if (!doctor_name || !specialist || !education) {
      return res.status(400).json({
        status: false,
        msg: "doctor_name, specialist, education are required"
      });
    }

    const [result] = await pool.query(
      `
      DELETE FROM doctors 
      WHERE doctor_name=? AND specialist=? AND education=?
      `,
      [doctor_name, specialist, education]
    );

    if (result.affectedRows === 0) {
      return res.json({ status: false, msg: "No doctor found to delete" });
    }

    res.json({
      status: true,
      msg: "Doctor deleted successfully"
    });

  } catch (err) {
    res.status(500).json({ status: false, msg: "Server Error", err });
  }
};


exports.updateDoctorPackages = (req, res) => {
  const { id, packages } = req.body;

  // Validate doctor ID
  if (!id) {
    return res.status(400).json({
      status: false,
      msg: "Doctor ID is required"
    });
  }

  // Validate packages JSON
  if (!packages || typeof packages !== "object") {
    return res.status(400).json({
      status: false,
      msg: "Packages must be a JSON object"
    });
  }

  // Convert JSON safely
  let json;
  try {
    json = JSON.stringify(packages);
  } catch (error) {
    return res.status(400).json({
      status: false,
      msg: "Invalid packages JSON"
    });
  }

  const sql = `UPDATE doctors SET packages = ? WHERE id = ?`;

  pool.query(sql, [json, Number(id)], (err, result) => {
    if (err) {
      console.error("MYSQL ERROR >>>", err);
      return res.status(500).json({
        status: false,
        msg: err.sqlMessage || "Database error"
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: false,
        msg: "Doctor not found"
      });
    }

    return res.status(200).json({
      status: true,
      msg: "Packages updated successfully"
    });
  });
};


exports.updateDoctorTimeSlot = (req, res) => {
  const { id, time_slot } = req.body;

  // Validate doctor ID
  if (!id) {
    return res.status(400).json({
      status: false,
      msg: "Doctor ID is required"
    });
  }

  // Validate time_slot object
  if (!time_slot || typeof time_slot !== "object") {
    return res.status(400).json({
      status: false,
      msg: "time_slot must be a JSON object"
    });
  }

  // Validate JSON
  let json;
  try {
    json = JSON.stringify(time_slot);
  } catch (err) {
    return res.status(400).json({
      status: false,
      msg: "Invalid time_slot JSON"
    });
  }

  // Update DB
  const sql = `UPDATE doctors SET time_slot = ? WHERE id = ?`;

  pool.query(sql, [json, Number(id)], (err, result) => {
    if (err) {
      console.error("MYSQL ERROR >>>", err);
      return res.status(500).json({
        status: false,
        msg: err.sqlMessage || "Database error"
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: false,
        msg: "Doctor not found"
      });
    }

    return res.status(200).json({
      status: true,
      msg: "Time slots updated successfully"
    });
  });
};

exports.getDoctorPackages = async (req, res) => {
  try {
    const { doctor_id } = req.params;

    if (!doctor_id) {
      return res.status(400).json({
        status: false,
        msg: "Doctor ID is required"
      });
    }

    const [rows] = await pool.query(
      "SELECT packages FROM doctors WHERE id=?",
      [doctor_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        msg: "Doctor not found"
      });
    }

    let packages = {
      alone: [],
      couple: []
    };

    if (rows[0].packages) {
      const parsed = JSON.parse(rows[0].packages);

      packages.alone = Array.isArray(parsed.alone) ? parsed.alone : [];
      packages.couple = Array.isArray(parsed.couple) ? parsed.couple : [];
    }

    return res.json({
      status: true,
      doctor_id,
      packages
    });

  } catch (error) {
    console.error("GET PACKAGES ERROR:", error);
    return res.status(500).json({
      status: false,
      msg: "Server error"
    });
  }
};

// exports.getDoctorPackages = (req, res) => {
//   const { id } = req.params;

//   if (!id) {
//     return res.status(400).json({
//       status: false,
//       msg: "Doctor ID required"
//     });
//   }

//   const sql = `SELECT packages FROM doctors WHERE id = ?`;

//   pool.query(sql, [Number(id)], (err, result) => {
//     if (err) {
//       console.error("MYSQL ERROR >>>", err);
//       return res.status(500).json({
//         status: false,
//         msg: "Database error"
//       });
//     }

//     if (result.length === 0) {
//       return res.status(404).json({
//         status: false,
//         msg: "Doctor not found"
//       });
//     }

//     let packages = {
//       alone: [],
//       couple: []
//     };

//     try {
//       packages = result[0].packages
//         ? JSON.parse(result[0].packages)
//         : packages;
//     } catch (e) {
//       console.error("JSON Parse Error:", e);
//     }
// console.log(packages);

//     return res.json({
//       status: true,
//       data: packages
//     });
//   });
// };

exports.getDoctorTimeSlot = (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({
      status: false,
      msg: "Doctor ID required"
    });
  }

  const sql = `SELECT time_slot FROM doctors WHERE id = ?`;

  pool.query(sql, [Number(id)], (err, result) => {
    if (err) {
      console.error("MYSQL ERROR >>>", err);
      return res.status(500).json({
        status: false,
        msg: "Database error"
      });
    }

    if (result.length === 0) {
      return res.status(404).json({
        status: false,
        msg: "Doctor not found"
      });
    }

    let timeSlot = {
      Sunday: [],
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: []
    };

    try {
      timeSlot = result[0].time_slot
        ? JSON.parse(result[0].time_slot)
        : timeSlot;
    } catch (e) {
      console.error("JSON Parse Error:", e);
    }

    return res.json({
      status: true,
      data: timeSlot
    });
  });
};


exports.getDoctorAvailableSlots = async (req, res) => {
  try {
    const { doctor_id, date } = req.query;

    if (!doctor_id || !date) {
      return res.status(400).json({
        status: false,
        msg: "doctor_id and date are required"
      });
    }

    // Get day name from date
    const dayName = new Date(date).toLocaleDateString("en-US", {
      weekday: "long"
    });

    // Fetch doctor's time_slot
    const [doctorRows] = await pool.query(
      "SELECT time_slot FROM doctors WHERE id=?",
      [doctor_id]
    );

    if (doctorRows.length === 0) {
      return res.status(404).json({
        status: false,
        msg: "Doctor not found"
      });
    }

// Fetch doctor's time_slot
const timeSlotJson = doctorRows[0].time_slot
  ? JSON.parse(doctorRows[0].time_slot)
  : {};

const rawSlots = timeSlotJson[dayName] || [];

//  Normalize slot format
const doctorSlotsForDay = rawSlots
  .map(slot => {
    if (typeof slot === "string") {
      return slot;
    }
    if (slot.start && slot.end) {
      return `${slot.start}-${slot.end}`;
    }
    return null;
  })
  .filter(Boolean);


    // If doctor has no slots that day
    if (doctorSlotsForDay.length === 0) {
      return res.json({
        status: true,
        date,
        day: dayName,
        available_slots: []
      });
    }

    // Fetch booked slots for that doctor & date
    const [bookedRows] = await pool.query(
      `SELECT book_time FROM appointments 
       WHERE doctor_id=? AND book_date=?`,
      [doctor_id, date]
    );

    const bookedSlots = bookedRows.map(row => row.book_time);

    // Filter available slots
    const availableSlots = doctorSlotsForDay.filter(
      slot => !bookedSlots.includes(slot)
    );

    return res.json({
      status: true,
      date,
      day: dayName,
      available_slots: availableSlots
    });

  } catch (error) {
    console.error("AVAILABLE SLOT ERROR:", error);
    return res.status(500).json({
      status: false,
      msg: "Server error"
    });
  }
};

exports.getDoctorById = (req, res) => {
  const { doctorId } = req.params;
  console.log(doctorId, typeof(doctorId));
  
  if (!doctorId) {
    return res.status(400).json({
      status: false,
      msg: "Doctor ID is required"
    });
  }

  const sql = `
    SELECT 
      id,
      doctor_name,
      experience,
      education,
      specialist,
      doctor_image,
      packages,
      time_slot
    FROM doctors
    WHERE id = ?
  `;

  pool.query(sql, [Number(doctorId)], (err, result) => {
    if (err) {
      console.error("MYSQL ERROR >>>", err);
      return res.status(500).json({
        status: false,
        msg: "Database error"
      });
    }

    if (result.length === 0) {
      return res.status(404).json({
        status: false,
        msg: "Doctor not found"
      });
    }

    const doctor = result[0];
    
    //  Safely parse JSON fields (MariaDB LONGTEXT)
    try {
      doctor.packages = doctor.packages
        ? JSON.parse(doctor.packages)
        : { alone: [], couple: [] };
    } catch {
      doctor.packages = { alone: [], couple: [] };
    }

    try {
      doctor.time_slot = doctor.time_slot
        ? JSON.parse(doctor.time_slot)
        : {
            Sunday: [],
            Monday: [],
            Tuesday: [],
            Wednesday: [],
            Thursday: [],
            Friday: [],
            Saturday: []
          };
    } catch {
      doctor.time_slot = {
        Sunday: [],
        Monday: [],
        Tuesday: [],
        Wednesday: [],
        Thursday: [],
        Friday: [],
        Saturday: []
      };
    }

    return res.status(200).json({
      status: true,
      data: doctor
    });
  });
};


