// routes/api.js
const express = require("express");
const router = express.Router();
const multer = require("multer");

const authCtrl = require("../controllers/authController");
const doctorCtrl = require("../controllers/doctorController");
const appointmentCtrl = require("../controllers/appointmentController");
const userAuthCtrl = require("../controllers/userController");


// Multer for image upload
const upload = multer({ dest: "uploads/" });

// Auth Routes
router.post("/login", authCtrl.login);
router.post("/forgot-password", authCtrl.forgotPassword);
router.post("/reset-password", authCtrl.resetPassword);
router.post("/signup", authCtrl.signup);
router.get("/users", userAuthCtrl.getUsers);


// Doctor Routes
router.post("/add-doctor", upload.single("doctor_image"), doctorCtrl.addDoctor);
router.get("/get-all-doctors", doctorCtrl.getAllDoctors);
router.post(
  "/update-doctor",
  upload.single("doctor_image"),
  doctorCtrl.updateDoctor
);
router.post("/delete-doctor", doctorCtrl.deleteDoctor);
router.post("/update-doctor-packages", doctorCtrl.updateDoctorPackages);
router.post("/update-doctor-time-slot", doctorCtrl.updateDoctorTimeSlot);
router.get(
  "/doctor-available-slots",
  doctorCtrl.getDoctorAvailableSlots
);
router.get("/get-doctor-packages/:doctor_id", doctorCtrl.getDoctorPackages);
router.get("/get-doctor-time-slot/:id", doctorCtrl.getDoctorTimeSlot);
router.get("/get-doctor/:doctorId", doctorCtrl.getDoctorById);




// Appointment Routes
router.post("/book-appointment", appointmentCtrl.bookAppointment);
router.post("/update-appointment-status", appointmentCtrl.updateAppointmentStatus);
router.get("/appointment-list", appointmentCtrl.getAppointmentList);
router.delete("/appointment/:id", appointmentCtrl.deleteAppointment);
router.get("/appointment-counts", appointmentCtrl.getAppointmentCounts);

// User Routes
router.post("/user-signup", userAuthCtrl.signup);
router.post("/user-login", userAuthCtrl.login);

module.exports = router;
