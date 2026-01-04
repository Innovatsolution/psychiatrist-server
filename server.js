// server.js
const express = require("express");
const cors = require("cors");
const apiRoutes = require("./app/routes/api");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api", apiRoutes);

app.listen(5000, () => console.log("Server running on port 5000"));
