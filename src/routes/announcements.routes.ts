import { Router } from "express";
import {
  getAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from "../controllers/announcements.controller.ts";

import { authenticate } from "../middleware/authenticate.ts";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.ts";
import {
  CreateAnnouncementSchema,
  UpdateAnnouncementSchema,
  AnnouncementParamsSchema,
  AnnouncementQuerySchema,
} from "../validators/announcements.validator.ts";

const router = Router();

router.get("/", validateQuery(AnnouncementQuerySchema), getAnnouncements);

router.get(
  "/:id",
  validateParams(AnnouncementParamsSchema),
  getAnnouncementById,
);

router.post(
  "/",
  authenticate,
  validateBody(CreateAnnouncementSchema),
  createAnnouncement,
);

router.patch(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),
  validateBody(UpdateAnnouncementSchema),
  updateAnnouncement,
);

router.delete(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),

  deleteAnnouncement,
);

export default router;
