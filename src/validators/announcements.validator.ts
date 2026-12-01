import { z } from "zod";

export const CreateAnnouncementSchema = z.object({
  title: z.string().min(5).max(50),
  description: z.string().min(10),
  price: z.number().positive(),
  category: z.enum(["sale", "service", "job", "other"]),
});

export const UpdateAnnouncementSchema =
  CreateAnnouncementSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field is required" },
  );

export type CreateAnnouncementInput = z.infer<typeof CreateAnnouncementSchema>;

export type UpdateAnnouncementInput = z.infer<typeof UpdateAnnouncementSchema>;


export const AnnouncementParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const AnnouncementQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  sort: z.enum(["newest", "oldest"]).optional(),
});

