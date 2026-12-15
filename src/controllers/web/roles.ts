import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import { success } from "../../utils/http.js"
import { AppError } from "../../utils/errors.js"
import { logAudit } from "../../utils/audit.js"
import { SEEDED_ROLES, type RoleName } from "../../registry/roles.js"

const permissionKey = (permission: { resource: string; action: string }) => `${permission.resource}:${permission.action}`

export const getRolesAndPermissions = async (_req: Request, res: Response) => {
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: { permissions: true, _count: { select: { users: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.permission.findMany({ orderBy: [{ resource: "asc" }, { action: "asc" }] }),
  ])
  const entities: { resource: string; actions: { action: string; id: string }[] }[] = []
  for (const permission of permissions) {
    let entity = entities.find((item) => item.resource === permission.resource)
    if (!entity) {
      entity = { resource: permission.resource, actions: [] }
      entities.push(entity)
    }
    entity.actions.push({ action: permission.action, id: permission.id })
  }
  success(res, { roles, entities })
}

export const createRole = async (req: Request, res: Response) => {
  const name = String(req.body.name)
  const role = await prisma.role.create({ data: { name } })
  await logAudit({
    req,
    action: "CREATE",
    resource: "Role",
    resourceId: role.id,
    summary: `Created role ${name}`,
    newData: { name },
  })
  success(res, { role }, 201)
}

export const renameRole = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const role = await prisma.role.findUnique({ where: { id } })
  if (!role) {
    throw new AppError("Role not found", 404)
  }
  if (SEEDED_ROLES.includes(role.name as RoleName)) {
    throw new AppError("Seeded roles cannot be renamed", 400)
  }
  const name = String(req.body.name)
  const updated = await prisma.role.update({ where: { id }, data: { name } })
  await logAudit({
    req,
    action: "UPDATE",
    resource: "Role",
    resourceId: role.id,
    summary: `Renamed role ${role.name} to ${name}`,
    oldData: { name: role.name },
    newData: { name },
  })
  success(res, { role: updated })
}

export const setRolePermissions = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const role = await prisma.role.findUnique({ where: { id }, include: { permissions: true } })
  if (!role) {
    throw new AppError("Role not found", 404)
  }
  if (role.name === "ADMIN") {
    throw new AppError("ADMIN permissions are fixed", 400)
  }
  const ids = [...new Set(req.body.permissionIds as string[])]
  const known = await prisma.permission.count({ where: { id: { in: ids } } })
  if (known !== ids.length) {
    throw new AppError("Unknown permission id", 400)
  }
  const updated = await prisma.role.update({
    where: { id },
    data: { permissions: { set: ids.map((permissionId) => ({ id: permissionId })) } },
    include: { permissions: true },
  })
  await logAudit({
    req,
    action: "UPDATE",
    resource: "Role",
    resourceId: role.id,
    summary: `Updated permissions on role ${role.name}`,
    oldData: { permissions: role.permissions.map(permissionKey) },
    newData: { permissions: updated.permissions.map(permissionKey) },
  })
  success(res, { role: updated })
}

export const deleteRole = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const role = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  })
  if (!role) {
    throw new AppError("Role not found", 404)
  }
  if (SEEDED_ROLES.includes(role.name as RoleName)) {
    throw new AppError("Seeded roles cannot be deleted", 400)
  }
  if (role._count.users > 0) {
    throw new AppError("Role is assigned to users", 409)
  }
  await prisma.role.delete({ where: { id } })
  await logAudit({
    req,
    action: "DELETE",
    resource: "Role",
    resourceId: role.id,
    summary: `Deleted role ${role.name}`,
    oldData: { name: role.name },
  })
  success(res, { message: "Role deleted" })
}
