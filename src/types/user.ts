export type UserContext = {
  id: string
  name: string
  role: string
  status: string
  permissions: string[]
}

export type RiderContext = {
  id: string
  phone: string
  name: string | null
  email: string | null
  status: string
}
