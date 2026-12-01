import {
  extendZodWithOpenApi,
  OpenApiGeneratorV3,
  OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

const bearerAuth = [{ bearerAuth: [] }];

const errorResponse = {
  description: "Error",
  content: {
    "application/json": {
      schema: z.object({ error: z.string() }),
    },
  },
};

const userSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string(),
  name: z.string(),
});

const tokenSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});

const authResponseSchema = z.object({
  user: userSchema,
  accessToken: z.string(),
  refreshToken: z.string(),
});

const announcementSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  price: z.number(),
  category: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  userId: z.number(),
  user: userSchema,
});

const announcementBodySchema = z.object({
  title: z.string().min(5).max(50),
  description: z.string().min(10),
  price: z.number().positive(),
  category: z.enum(["sale", "service", "job", "other"]),
});

const idParams = z.object({
  id: z.string().regex(/^[1-9]\d*$/),
});

const jsonResponse = (schema: any, description = "Success") => ({
  description,
  content: {
    "application/json": { schema },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/register",
  tags: ["Auth"],
  summary: "Register a new user",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({
            username: z.string().min(3),
            email: z.email(),
            password: z.string().min(6),
            name: z.string().min(1),
          }),
        },
      },
    },
  },
  responses: {
    201: jsonResponse(authResponseSchema, "User registered"),
    409: errorResponse,
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/login",
  tags: ["Auth"],
  summary: "Log in",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({
            username: z.string(),
            password: z.string(),
          }),
        },
      },
    },
  },
  responses: {
    200: jsonResponse(authResponseSchema, "Login successful"),
    401: errorResponse,
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/refresh",
  tags: ["Auth"],
  summary: "Refresh access and refresh tokens",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({
            refreshToken: z.string(),
          }),
        },
      },
    },
  },
  responses: {
    200: jsonResponse(tokenSchema, "Tokens refreshed"),
    401: errorResponse,
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/logout",
  tags: ["Auth"],
  summary: "Log out",
  security: bearerAuth,
  responses: {
    204: { description: "Logged out successfully" },
    401: errorResponse,
  },
});

registry.registerPath({
  method: "get",
  path: "/auth/me",
  tags: ["Auth"],
  summary: "Get current user profile",
  security: bearerAuth,
  responses: {
    200: jsonResponse(
      userSchema.extend({ createdAt: z.string() }),
      "Current user profile",
    ),
    401: errorResponse,
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "List announcements with pagination and search",
  request: {
    query: z.object({
      page: z.string().optional(),
      search: z.string().optional(),
      sort: z.enum(["newest", "oldest"]).optional(),
    }),
  },
  responses: {
    200: jsonResponse(
      z.object({
        data: z.array(announcementSchema),
        pagination: z.object({
          total: z.number(),
          page: z.number(),
          totalPages: z.number(),
          perPage: z.number(),
        }),
      }),
      "Announcements list",
    ),
    400: errorResponse,
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Get announcement by ID",
  request: {
    params: idParams,
  },
  responses: {
    200: jsonResponse(announcementSchema, "Announcement found"),
    404: errorResponse,
  },
});

registry.registerPath({
  method: "post",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "Create an announcement",
  security: bearerAuth,
  request: {
    body: {
      content: {
        "application/json": {
          schema: announcementBodySchema,
        },
      },
    },
  },
  responses: {
    201: jsonResponse(announcementSchema, "Announcement created"),
    400: errorResponse,
    401: errorResponse,
  },
});

registry.registerPath({
  method: "patch",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Update own announcement",
  security: bearerAuth,
  request: {
    params: idParams,
    body: {
      content: {
        "application/json": {
          schema: announcementBodySchema
            .partial()
            .refine((data) => Object.keys(data).length > 0),
        },
      },
    },
  },
  responses: {
    200: jsonResponse(announcementSchema, "Announcement updated"),
    400: errorResponse,
    401: errorResponse,
    403: errorResponse,
    404: errorResponse,
  },
});

registry.registerPath({
  method: "delete",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Delete own announcement",
  security: bearerAuth,
  request: {
    params: idParams,
  },
  responses: {
    204: { description: "Announcement deleted" },
    401: errorResponse,
    403: errorResponse,
    404: errorResponse,
  },
});

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "Announcements REST API",
      version: "1.0.0",
      description: "REST API with JWT authentication and announcements CRUD",
    },
    servers: [{ url: "http://localhost:3000" }],
  });
}
