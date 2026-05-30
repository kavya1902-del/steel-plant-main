const express = require("express");
const cors = require("cors");
require("dotenv").config();

const conveyorRoutes = require("./routes/conveyorRoutes");
const pieceCountRoutes = require("./routes/pieceCountRoutes");
const slagRoutes = require("./routes/slagRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SmartSteelOps Backend API is running"
  });
});

app.use("/api/conveyors", conveyorRoutes);
app.use("/api/piece-count", pieceCountRoutes);
app.use("/api/slag", slagRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`SmartSteelOps backend running on port ${PORT}`);
});
