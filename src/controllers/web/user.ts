import type { Request, Response } from "express"
import bcrypt from "bcryptjs"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { redisDel } from "../../config/redis.js"
import { success } from "../../utils/http.js"
import { AppError } from "../../utils/errors.js"
import { logAudit } from "../../utils/audit.js"
import type { CreateUserInput, ListUsersQuery, UpdateUserInput, UpdateUserStatusInput } from "../../validation/user.js"

const userSelect = {
  id: true,
  phone: true,
  name: true,
  email: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  role: { select: { id: true, name: true } },
} satisfies Prisma.OpsUserSelect

const requireRole = async (roleId: string) => {
  const role = await prisma.role.findUnique({ where: { id: roleId } })
  if (!role) {
    throw new AppError("Role not found", 404)
  }
  return role
}

const requireUser = async (id: string) => {
  const user = await prisma.opsUser.findUnique({ where: { id }, select: userSelect })
  if (!user) {
    throw new AppError("User not found", 404)
  }
  return user
}

export const createUser = async (req: Request, res: Response) => {
  const input = req.body as CreateUserInput
  await requireRole(input.roleId)
  const user = await prisma.opsUser.create({
    data: {
      phone: input.phone,
      name: input.name,
      email: input.email ?? null,
      passwordHash: await bcrypt.hash(input.password, 10),
      roleId: input.roleId,
    },
    select: userSelect,
  })
  await logAudit({
    req,
    action: "CREATE",
    resource: "OpsUser",
    resourceId: user.id,
    summary: `${req.user?.name ?? "Ops"} created user ${user.name}`,
    newData: user,
  })
  success(res, { user }, 201)
}

export const listUsers = async (req: Request, res: Response) => {
  const { page, limit, search, roleId, status } = req.query as unknown as ListUsersQuery
  const where: Prisma.OpsUserWhereInput = {}
  if (roleId) where.roleId = roleId
  if (status) where.status = status
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ]
  }
  const [items, total] = await Promise.all([
    prisma.opsUser.findMany({
      where,
      select: userSelect,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.opsUser.count({ where }),
  ])
  success(res, { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}

export const getUser = async (req: Request, res: Response) => {
  const user = await requireUser(String(req.params.id))
  success(res, { user })
}

export const updateUser = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const input = req.body as UpdateUserInput
  const existing = await requireUser(id)
  if (input.roleId !== undefined) {
    await requireRole(input.roleId)
  }
  const user = await prisma.opsUser.update({
    where: { id },
    data: {
      phone: input.phone,
      name: input.name,
      email: input.email,
      roleId: input.roleId,
    },
    select: userSelect,
  })
  await logAudit({
    req,
    action: "UPDATE",
    resource: "OpsUser",
    resourceId: user.id,
    summary: `${req.user?.name ?? "Ops"} updated user ${user.name}`,
    oldData: existing,
    newData: user,
  })
  success(res, { user })
}

export const updateUserStatus = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const { status } = req.body as UpdateUserStatusInput
  const existing = await requireUser(id)
  if (id === req.user!.id && status !== "ACTIVE") {
    throw new AppError("Cannot suspend your own account", 400)
  }
  const user = await prisma.opsUser.update({ where: { id }, data: { status }, select: userSelect })
  if (status !== "ACTIVE") {
    const revoked = await redisDel(`session:${id}`)
    if (!revoked) {
      throw new AppError("Session service unavailable", 503)
    }
  }
  await logAudit({
    req,
    action: "UPDATE",
    resource: "OpsUser",
    resourceId: user.id,
    summary: `${req.user?.name ?? "Ops"} set user ${user.name} status to ${status}`,
    oldData: { status: existing.status },
    newData: { status: user.status },
  })
  success(res, { user })
}
