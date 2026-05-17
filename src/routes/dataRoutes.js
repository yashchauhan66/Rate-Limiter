import express from "express"
const router = express.Router()
import {listData ,exportData } from "../controllers/dataController.js"
import endpointType from "../middleware/endPointType.js"
import rateLimiter from "../middleware/rateLimiter.js"

router.get("/list", endpointType("read"), rateLimiter, listData);
router.get("/export", endpointType("read"), rateLimiter, exportData);

export default router
