import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();


async function main() {


  const adminPasswordHash = await bcrypt.hash(
    "pgtBePjDsdH3PvJSZZpmLdP3",
    10
  );








  /*
   * Admin User
   */


  const adminUser = await prisma.user.findFirst({

    where: {

      email: "black_shadow@Waypoint.app",

      role: "admin",

    },

  });



  if (!adminUser) {


    await prisma.user.create({

      data: {

        name: "black_shadow",

        email: "black_shadow@Waypoint.app",

        passwordHash: adminPasswordHash,

        role: "admin",

      },

    });


    console.log("Created admin user");


  } else {


    console.log("Admin already exists");


  }


}



main()

.then(async () => {

  await prisma.$disconnect();

})


.catch(async (error) => {

  console.error(error);

  await prisma.$disconnect();

  process.exit(1);

});