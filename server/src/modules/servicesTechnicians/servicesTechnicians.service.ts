import { Role } from "../../../generated/prisma/browser";
import ApiError from "../../helpars/ApiError";
import { IAuthUser } from "../../types";
import httpStatus from "http-status";
import { CreateServiceSchema } from "../validation";
import { prisma } from "../../lib/prisma";
import { expandBilingualSearchTokens } from "../ai/bilingual.service";

const getAllTechnicians = async (query: any) => {
  const {
    page = 1,
    limit = 100,
    searchTerm,
    minRate,
    maxRate,
    minExperience,
    available,
    categoryId,
    status,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const skip = (Number(page) - 1) * Number(limit);

  const where: any = {};

  // Search (supports English, Bangla, and Banglish terms)
  if (searchTerm) {
    const terms = expandBilingualSearchTokens(searchTerm);
    where.OR = terms.flatMap((term) => [
      {
        bio: {
          contains: term,
          mode: "insensitive",
        },
      },
      {
        user: {
          name: {
            contains: term,
            mode: "insensitive",
          },
        },
      },
      {
        user: {
          address: {
            contains: term,
            mode: "insensitive",
          },
        },
      },
      {
        user: {
          email: {
            contains: term,
            mode: "insensitive",
          },
        },
      },
      {
        services: {
          some: {
            OR: [
              { title: { contains: term, mode: "insensitive" } },
              { description: { contains: term, mode: "insensitive" } },
              { category: { name: { contains: term, mode: "insensitive" } } },
            ],
          },
        },
      },
    ]);
  }

  // Hourly Rate
  if (minRate || maxRate) {
    where.hourlyRate = {};

    if (minRate) {
      where.hourlyRate.gte = Number(minRate);
    }

    if (maxRate) {
      where.hourlyRate.lte = Number(maxRate);
    }
  }

  // Experience
  if (minExperience) {
    where.experience = {
      gte: Number(minExperience),
    };
  }

  // Availability
  if (available !== undefined) {
    where.isAvailable = available === "true";
  }

  // Filter by category: technicians who offer at least one service in that category
  if (categoryId) {
    where.services = {
      some: {
        categoryId,
      },
    };
  }

  // Status
  if (status !== undefined) {
    where.status = status === "true";
  }

  const technicians = await prisma.technicianProfile.findMany({
    where,
    skip,
    take: Number(limit),
    orderBy: {
      [sortBy]: sortOrder,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  const total = await prisma.technicianProfile.count({
    where,
  });

  return {
    meta: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPage: Math.ceil(total / Number(limit)),
    },
    data: technicians,
  };
};

const getAllCategories = async () => {
  const categories = await prisma.category.findMany({
    include: {
      services: {
        select: {
          technicianId: true,
        },
      },
    },
  });

  // Return categories with a live technician count (distinct technicians per category)
  return categories.map((cat: any) => ({
    ...cat,
    services: undefined,
    _count: {
      services: cat.services?.length || 0,
    },
    techniciansCount: new Set((cat.services || []).map((s: any) => s.technicianId)).size,
  }));
};

const getAllServices = async (query: any) => {
  const {
    page = 1,
    limit = 100,
    searchTerm,
    categoryId,
    technicianId,
    location,
    minPrice,
    maxPrice,
    status,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const skip = (Number(page) - 1) * Number(limit);

  const where: any = {};

  // Search by title, description, location, or category (with Bangla/Banglish expansion)
  if (searchTerm) {
    const terms = expandBilingualSearchTokens(searchTerm);
    where.OR = terms.flatMap((term) => [
      {
        title: {
          contains: term,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: term,
          mode: "insensitive",
        },
      },
      {
        location: {
          contains: term,
          mode: "insensitive",
        },
      },
      {
        category: {
          name: {
            contains: term,
            mode: "insensitive",
          },
        },
      },
    ]);
  }

  // Category Filter
  if (categoryId) {
    where.categoryId = categoryId;
  }

  // Technician Filter
  if (technicianId) {
    where.technicianId = technicianId;
  }

  // Location Filter
  if (location) {
    where.location = {
      contains: location,
      mode: "insensitive",
    };
  }

  // Price Range Filter
  if (minPrice || maxPrice) {
    where.price = {};

    if (minPrice) {
      where.price.gte = Number(minPrice);
    }

    if (maxPrice) {
      where.price.lte = Number(maxPrice);
    }
  }

  // Status Filter
  if (status !== undefined) {
    where.status = status === "true";
  }

  const services = await prisma.service.findMany({
    where,
    skip,
    take: Number(limit),
    orderBy: {
      [sortBy]: sortOrder,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      technician: {
        select: {
          id: true, // TechnicianProfile ID
          bio: true,
          experience: true,
          completedJobs: true,
          hourlyRate: true,
          isAvailable: true,
          user: {
            select: {
              id: true, // User ID
              name: true,
              email: true,
              phone: true,
              address: true,
              role: true,
            },
          },
        },
      },
      _count: {
        select: {
          bookings: true,
        },
      },
    },
  });
  const result = await Promise.all(
    services.map(async (service) => {
      const technicianProfile = await prisma.technicianProfile.findUnique({
        where: {
          userId: service.technicianId,
        },
      });

      return {
        ...service,
        technicianProfile,
      };
    }),
  );
  const total = await prisma.service.count({
    where,
  });

  return {
    meta: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPage: Math.ceil(total / Number(limit)),
    },
    data: services,
    result,
  };

  // const services = await prisma.service.findMany();
  // return services;
};
const getTechnicianProfile = async (technicianId: string) => {
  const user = await prisma.technicianProfile.findUnique({
    where: { id: technicianId },
    include: {
      services: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
          reviewsReceived: {
            orderBy: { createdAt: "desc" },
            take: 20,
            select: {
              id: true,
              rating: true,
              comment: true,
              createdAt: true,
              customer: {
                select: {
                  id: true,
                  name: true,
                  imageUrl: true,
                },
              },
            },
          },
          // password is intentionally omitted
        },
      },
    },
  });
  return user;
};
const getSingleServices = async (serviceId: string) => {
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      technician: {
        select: {
          id: true,
          bio: true,
          experience: true,
          completedJobs: true,
          hourlyRate: true,
          isAvailable: true,
          availability: true,
          skills: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              address: true,
              role: true,
            },
          },
        },
      },
      _count: {
        select: {
          bookings: true,
        },
      },
    },
  });
  return service;
};

const createService = async (req: any) => {
  const user = req.user;
  const payload = req.body;
  if (user?.role !== Role.TECHNICIAN) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Only technicians can create services",
    );
  }
  const tech = await prisma.technicianProfile.findUniqueOrThrow({
    where: { userId: user.id },
  });
  const validatedData = CreateServiceSchema.parse(payload);
  const service = await prisma.service.create({
    data: {
      ...validatedData,
      technicianId: tech.id,
    },
  });

  return service;
};
const getTechnicianServices = async (req: any) => {
  const user = req.user;
  if (user?.role !== Role.TECHNICIAN) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Only technicians can access their services",
    );
  }
  const technician = await prisma.technicianProfile.findUniqueOrThrow({
    where: { userId: user.id },
  });

  const services = await prisma.service.findMany({
    where: {
      technicianId: technician.id,
    },
  });

  return services;
};

export const ServicesTechniciansService = {
  getAllTechnicians,
  getAllCategories,
  getAllServices,
  getTechnicianProfile,
  createService,
  getSingleServices,
  getTechnicianServices,
};
