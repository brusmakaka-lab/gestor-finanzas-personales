import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  listBudgets,
  createBudget,
  deleteBudget,
} from "../controllers/budget.controller.js";

const router = Router();
router.use(authMiddleware);
router.get("/", listBudgets);
router.post("/", createBudget);
router.delete("/:id", deleteBudget);
export default router;
