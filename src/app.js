import express from "express"
import aiRoutes from "./routes/aiRoutes.js"
import dataRoutes from "./routes/dataRoutes.js"
const app = express();

app.use(express.json());

app.use("/ai", aiRoutes);
app.use("/data", dataRoutes);

export default app;