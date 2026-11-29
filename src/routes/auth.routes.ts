import { validateBody } from "../middleware/validate.ts";
import { authenticate } from "../middleware/authenticate.ts";

import {
  RegisterSchema,
  LoginSchema,
  RefreshSchema,
} from "../validators/auth.validator.ts";
import { Router } from "express";
import {
  register,
  login,
  refresh,
  me,
  logout,
} from "../controllers/auth.controller.ts";

const router = Router();

router.post("/register", validateBody(RegisterSchema), register);

router.post("/login", validateBody(LoginSchema), login);

router.post("/refresh", validateBody(RefreshSchema), refresh);

router.get("/me", authenticate, me);

router.post("/logout", authenticate, logout);

export default router;
