// controllers/appointmentController.js
const pool = require("../../db");

//Book appointment
exports.bookAppointment = async (req, res) => {
  try {
    const {
      user_id,
      patient_name,
      doctor_id,
      contact_number,
      booking_person,
      relationship,
      book_date,
      book_time,
      book_package,
      additional_details
    } = req.body;

    // Validation
    if (
      !patient_name ||
      !doctor_id ||
      !contact_number ||
      !booking_person ||
      !relationship ||
      !book_date ||
      !book_time ||
      !book_package
    ) {
      return res.status(400).json({
        status: false,
        msg: "Missing required fields"
      });
    }

    // Prevent double booking
    const [exists] = await pool.query(
      `SELECT id FROM appointments
       WHERE doctor_id=? AND book_date=? AND book_time=?`,
      [doctor_id, book_date, book_time]
    );

    if (exists.length > 0) {
      return res.status(409).json({
        status: false,
        msg: "Selected time slot already booked"
      });
    }

    // Insert appointment
    await pool.query(
      `INSERT INTO appointments
      (user_id, doctor_id, patient_name, contact_number, booking_person,
       relationship, book_date, book_time, book_package,
       additional_details, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        user_id,
        doctor_id,
        patient_name,
        contact_number,
        booking_person,
        relationship,
        book_date,
        book_time,
        book_package,
        additional_details || null
      ]
    );

    res.json({
      status: true,
      msg: "Appointment booked successfully"
    });

  } catch (error) {
    console.error("BOOK APPOINTMENT ERROR:", error);
    res.status(500).json({
      status: false,
      msg: "Server error"
    });
  }
};



//Update appointment status
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { id, status, new_date, time_slot } = req.body;

    // Validate required fields
    if (!id || !status) {
      return res.status(400).json({
        status: false,
        msg: "Required fields: id, status"
      });
    }

    // If status = 1 → new_date required
    if (status == 1 && !new_date) {
      return res.status(400).json({
        status: false,
        msg: "For status 1, new_date is required"
      });
    }

    let query;
    let params;

    if (status == 1) {
      // Update both date and status
      query = `
        UPDATE appointments 
        SET book_date=?, status=?, book_time=? 
        WHERE id=?
      `;
      params = [new_date, status, time_slot, id];
    } else {
      // Update only status
      query = `
        UPDATE appointments 
        SET book_date=?, status=?, book_time=? 
        WHERE id=?
      `;
      params = [new_date, status, time_slot, id];
    }

    const [result] = await pool.query(query, params);

    if (result.affectedRows === 0) {
      return res.json({
        status: false,
        msg: "Appointment not found"
      });
    }

    res.json({
      status: true,
      msg: "Appointment updated successfully"
    });

  } catch (err) {
    return res.status(500).json({
      status: false,
      msg: "Server Error",
      err
    });
  }
};



//Get appointment
exports.getAppointmentList = async (req, res) => {
  try {
    let {
      page,
      limit,
      doctor_name,
      book_date,
      user_id,
      doctor_id
    } = req.query;

    // Pagination defaults
    page = page ? parseInt(page) : 1;
    limit = limit ? parseInt(limit) : 10;
    const offset = (page - 1) * limit;

    let params = [];
    let countParams = [];

    // Main query
    let query = `
      SELECT 
        a.*,
        d.doctor_name
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;

    let countQuery = `
      SELECT COUNT(*) AS total
      FROM appointments a
      LEFT JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;

    // Filter: user_id (User dashboard)
    if (user_id) {
      query += ` AND a.user_id = ?`;
      countQuery += ` AND a.user_id = ?`;
      params.push(user_id);
      countParams.push(user_id);
    }

    // Filter: doctor_id (Doctor dashboard)
    if (doctor_id) {
      query += ` AND a.doctor_id = ?`;
      countQuery += ` AND a.doctor_id = ?`;
      params.push(doctor_id);
      countParams.push(doctor_id);
    }

    // Filter: doctor name (Admin search)
    if (doctor_name) {
      query += ` AND d.doctor_name LIKE ?`;
      countQuery += ` AND d.doctor_name LIKE ?`;
      params.push(`%${doctor_name}%`);
      countParams.push(`%${doctor_name}%`);
    }

    // Filter: booking date
    if (book_date) {
      query += ` AND a.book_date = ?`;
      countQuery += ` AND a.book_date = ?`;
      params.push(book_date);
      countParams.push(book_date);
    }

    // Pagination
    query += ` ORDER BY a.id DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    // Execute queries
    const [rows] = await pool.query(query, params);
    const [countResult] = await pool.query(countQuery, countParams);

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: true,
      page,
      limit,
      total,
      totalPages,
      data: rows
    });

  } catch (error) {
    console.error("GET APPOINTMENT LIST ERROR:", error);
    res.status(500).json({
      status: false,
      msg: "Server Error"
    });
  }
};



//Delete appointment
exports.deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    // Check exists
    const [rows] = await pool.query(
      "SELECT * FROM appointments WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        msg: "Appointment not found"
      });
    }

    // Delete record
    await pool.query("DELETE FROM appointments WHERE id = ?", [id]);

    return res.json({
      status: true,
      msg: "Appointment deleted successfully"
    });

  } catch (err) {
    console.error("Delete Appointment Error:", err);
    return res.status(500).json({
      status: false,
      msg: "Server Error",
      err
    });
  }
};


//Appointment Count
exports.getAppointmentCounts = async (req, res) => {
  try {
    const { doctor_id } = req.query;

    let whereClause = "";
    let params = [];

    // 🔹 Doctor-wise filtering (optional)
    if (doctor_id) {
      whereClause = " WHERE doctor_id = ?";
      params.push(doctor_id);
    }

    // Total appointments
    const [total] = await pool.query(
      `SELECT COUNT(*) AS total FROM appointments${whereClause}`,
      params
    );

    // Upcoming
    const [upcoming] = await pool.query(
      `SELECT COUNT(*) AS count FROM appointments${whereClause}${doctor_id ? " AND" : " WHERE"} status = 1`,
      params
    );

    // Completed
    const [completed] = await pool.query(
      `SELECT COUNT(*) AS count FROM appointments${whereClause}${doctor_id ? " AND" : " WHERE"} status = 2`,
      params
    );

    // Cancelled
    const [cancelled] = await pool.query(
      `SELECT COUNT(*) AS count FROM appointments${whereClause}${doctor_id ? " AND" : " WHERE"} status = 3`,
      params
    );

    return res.json({
      status: true,
      counts: {
        total: total[0].total,
        upcoming: upcoming[0].count,
        completed: completed[0].count,
        cancelled: cancelled[0].count
      }
    });

  } catch (err) {
    console.error("Count API Error:", err);
    return res.status(500).json({
      status: false,
      msg: "Server Error"
    });
  }
};



