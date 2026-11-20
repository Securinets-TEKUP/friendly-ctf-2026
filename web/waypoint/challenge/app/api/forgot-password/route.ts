import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jwtVerify } from "jose";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";


const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "x!P8Q`&!0p2q9FYkHiDCKNgCEq61Fa3F)5|ubFUe"
);



const schema = z.object({

  token: z
    .string()
    .min(1, "Missing token"),

  password: z
    .string()
    .min(8, "Password needs at least 8 characters"),

});





export async function POST(request: NextRequest) {


  const body = await request
    .json()
    .catch(() => null);




  const parsed = schema.safeParse(body);




  if (!parsed.success) {


    return NextResponse.json(

      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid input"
      },

      {
        status: 400
      }

    );


  }






  const {
    token,
    password

  } = parsed.data;








  let email: string | undefined;



  try {


    const { payload } = await jwtVerify(
      token,
      JWT_SECRET
    );



    if (typeof payload.email === "string") {

      email = payload.email;

    }



  } catch {


    return NextResponse.json(

      {
        error:
          "This token is invalid or has expired."
      },

      {
        status: 400
      }

    );


  }







  if (!email) {


    return NextResponse.json(

      {
        error:
          "This token doesn't contain an email."
      },

      {
        status: 400
      }

    );


  }










  const users = await prisma.user.findMany({

    where: {

      email,

    },

  });






  if (users.length === 0) {


    return NextResponse.json(

      {
        error:
          "No account matches this token."
      },

      {
        status: 400
      }

    );


  }










  const passwordHash =
    await hashPassword(password);










  await prisma.user.updateMany({

    where: {

      email,

    },


    data: {

      passwordHash,

    },


  });








  return NextResponse.json({

    ok: true,

    message:
      "Password updated successfully."

  });



}