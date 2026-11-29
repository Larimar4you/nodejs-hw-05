import type { Request, Response } from "express";
import prisma from "../../prisma/client.ts";

export const getAnnouncements = async (req: Request, res: Response) => {
  const search = String(req.query.search ?? "").trim();
  const sort = req.query.sort ?? "newest";
  const page = Number(req.query.page ?? 1);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    (sort !== "newest" && sort !== "oldest")
  ) {
    return res.status(400).json({
      error: "Invalid query parameters",
    });
  }

  const perPage = 10;

  const where = {
    title: {
      contains: search,
      mode: "insensitive" as const,
    },
  };

  const [data, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy: {
        createdAt: sort === "oldest" ? ("asc" as const) : ("desc" as const),
      },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            name: true,
          },
        },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  return res.status(200).json({
    data,
    pagination: {
      total,
      page,
      totalPages: Math.ceil(total / perPage),
      perPage,
    },
  });
};

export const getAnnouncementById = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
        },
      },
    },
  });

  if (!announcement) {
    return res.status(404).json({
      error: "Announcement not found",
    });
  }

  return res.status(200).json(announcement);
};

export const createAnnouncement = async (req: Request, res: Response) => {
  const userId = Number(req.user?.sub);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: "Invalid user" });
  }

  const announcement = await prisma.announcement.create({
    data: {
      title: req.body.title,
      description: req.body.description,
      price: req.body.price,
      category: req.body.category,
      userId,
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
        },
      },
    },
  });

  return res.status(201).json(announcement);
};

export const updateAnnouncement = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const userId = Number(req.user?.sub);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  const announcement = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!announcement) {
    return res.status(404).json({
      error: "Announcement not found",
    });
  }

  if (announcement.userId !== userId) {
    return res.status(403).json({
      error: "Access denied",
    });
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: req.body,
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
        },
      },
    },
  });

  return res.status(200).json(updated);
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const userId = Number(req.user?.sub);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  const announcement = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!announcement) {
    return res.status(404).json({
      error: "Announcement not found",
    });
  }

  if (announcement.userId !== userId) {
    return res.status(403).json({
      error: "Access denied",
    });
  }

  await prisma.announcement.delete({
    where: { id },
  });

  return res.status(204).end();
};
