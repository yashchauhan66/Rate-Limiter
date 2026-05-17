import express from "express"
const router = express.Router()
import endpointType from "../middleware/endPointType.js"
import { generate, summarise } from "../controllers/aiController.js"
import rateLimiter from "../middleware/rateLimiter.js"

router.post("/generate", endpointType("ai"), rateLimiter, generate);
router.post("/summarise", endpointType("ai"), rateLimiter, summarise);

export default router
