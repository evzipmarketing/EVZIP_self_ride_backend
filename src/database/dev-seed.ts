import { prisma } from "./prisma.js"

const main = async () => {
  console.log("Seeding dev hubs and vehicles...")

  const hitech = await prisma.hub.upsert({
    where: { hubCode: "TS-HYD-001" },
    update: { isActive: true, deletedAt: null },
    create: {
      name: "HITEC City Hub",
      hubCode: "TS-HYD-001",
      city: "Hyderabad",
      state: "Telangana",
      address: "HITEC City, Madhapur, Hyderabad",
      pinCode: "500081",
      latitude: 17.4483,
      longitude: 78.3915,
    },
  })
  const gachibowli = await prisma.hub.upsert({
    where: { hubCode: "TS-HYD-002" },
    update: { isActive: true, deletedAt: null },
    create: {
      name: "Gachibowli Hub",
      hubCode: "TS-HYD-002",
      city: "Hyderabad",
      state: "Telangana",
      address: "Gachibowli, Hyderabad",
      pinCode: "500032",
      latitude: 17.4401,
      longitude: 78.3489,
    },
  })

  const standard = await prisma.vehicleCategory.upsert({
    where: { name: "Scooter" },
    update: {},
    create: {
      name: "Scooter",
      rates: { create: { baseFarePaise: 1000, ratePerMinutePaise: 200, idleRatePerMinutePaise: 100 } },
    },
  })

  const vehicles = [
    {
      registrationNumber: "TS09AB1234",
      batteryId: "BAT-DEV-001",
      categoryId: standard.id,
      hubId: hitech.id,
      make: "Ather",
      model: "450X",
      color: "White",
      year: 2025,
    },
    {
      registrationNumber: "TS09CD5678",
      batteryId: "BAT-DEV-002",
      categoryId: standard.id,
      hubId: gachibowli.id,
      make: "Ola Electric",
      model: "S1 Pro",
      color: "Grey",
      year: 2025,
    },
  ]

  for (const vehicle of vehicles) {
    await prisma.vehicle.upsert({
      where: { registrationNumber: vehicle.registrationNumber },
      update: { hubId: vehicle.hubId, batteryId: vehicle.batteryId, categoryId: vehicle.categoryId, isActive: true, deletedAt: null },
      create: vehicle,
    })
  }

  console.log(`Seeded/checked category: ${standard.name}`)
  console.log(`Seeded/checked hubs: ${hitech.hubCode}, ${gachibowli.hubCode}`)
  console.log(`Seeded/checked vehicles: ${vehicles.map((vehicle) => vehicle.registrationNumber).join(", ")}`)
  await prisma.$disconnect()
}

main().catch(async (err) => {
  console.error(err)
  await prisma.$disconnect()
  process.exit(1)
})
