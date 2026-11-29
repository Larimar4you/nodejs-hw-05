import { Router } from "express";
import {
  getAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from "../controllers/announcements.controller.ts";

import { authenticate } from "../middleware/authenticate.ts";
import { validateBody } from "../middleware/validate.ts";
import {
  CreateAnnouncementSchema,
  UpdateAnnouncementSchema,
} from "../validators/announcements.validator.ts";

const router = Router();

router.get("/", getAnnouncements);

router.get("/:id", getAnnouncementById);

router.post(
  "/",
  authenticate,
  validateBody(CreateAnnouncementSchema),
  createAnnouncement,
);

router.patch(
  "/:id",
  authenticate,
  validateBody(UpdateAnnouncementSchema),
  updateAnnouncement,
);

router.delete("/:id", authenticate, deleteAnnouncement);

export default router;
