import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SignJWT } from "jose";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { verifyCaptcha } from "@/lib/captcha";


const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "x!P8Q`&!0p2q9FYkHiDCKNgCEq61Fa3F)5|ubFUe"
);



const schema = z.object({

  name: z
    .string()
    .min(2, "Username is too short"),


  email: z
    .string()
    .email("Enter a valid email"),


  password: z
    .string()
    .min(8, "Password needs at least 8 characters"),


  captchaToken: z.string(),


  captchaAnswer: z.string(),

});





async function createRegisterToken(email:string){

  return new SignJWT({
    email
  })

  .setProtectedHeader({
    alg:"HS256"
  })

  .setIssuedAt()

  .setExpirationTime("15m")

  .sign(JWT_SECRET);

}







export async function POST(request: NextRequest) {


  const body = await request
    .json()
    .catch(() => null);



  const parsed = schema.safeParse(body);



  if(!parsed.success){

    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid input"
      },
      {
        status:400
      }
    );

  }





  const {
    name,
    email,
    password,
    captchaToken,
    captchaAnswer

  } = parsed.data;







  if(!verifyCaptcha(
    captchaToken,
    captchaAnswer
  )){


    return NextResponse.json(
      {
        error:
          "Captcha check failed. Try the new one."
      },
      {
        status:400
      }
    );


  }








  const existingUser = await prisma.user.findUnique({

    where:{
      name
    }

  });





  if(existingUser){


    return NextResponse.json(
      {
        error:
          "account already exists"
      },
      {
        status:400
      }
    );


  }







  const passwordHash = await hashPassword(password);






  let user;


  try{


    user = await prisma.user.create({

      data:{

        name,

        email,

        passwordHash

      }

    });



  }

  catch(error:any){



    if(error.code === "P2002"){


      return NextResponse.json(
        {
          error:
            "Username already exists"
        },
        {
          status:400
        }
      );


    }



    throw error;


  }









  const token = await createRegisterToken(
    user.email
  );







  return NextResponse.json({

    token,

    name:user.name,

    email:user.email,

    captchaToken,
    
    captchaAnswer,
    createdAt:user.createdAt.toISOString()


  });



}