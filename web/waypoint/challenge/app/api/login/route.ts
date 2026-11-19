import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { signSession, sessionCookieName } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { verifyCaptcha } from "@/lib/captcha";


const schema = z.object({
  name: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  captchaToken: z.string(),
  captchaAnswer: z.string(),
});



export async function POST(request: NextRequest) {


  const body = await request.json().catch(() => null);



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
  name,
  password,
  captchaToken,
  captchaAnswer,
} = parsed.data;





  if (!verifyCaptcha(captchaToken, captchaAnswer)) {

    return NextResponse.json(
      {
        error: "Captcha check failed. Try the new one."
      },
      {
        status: 400
      }
    );

  }





const user = await prisma.user.findUnique({
  where: {
    name,
  },
});





  if (!user) {

    return NextResponse.json(
      {
        error: "Incorrect username or password"
      },
      {
        status: 401
      }
    );

  }





  const valid = await verifyPassword(
    password,
    user.passwordHash
  );





  if (!valid) {

    return NextResponse.json(
      {
        error: "Incorrect username or password"
      },
      {
        status: 401
      }
    );

  }






  const token = await signSession({

    userId: user.id,

    email: user.email,

    name: user.name,

    role: user.role,

  });






  const response = NextResponse.json({

    ok: true

  });





  response.cookies.set(

    sessionCookieName(),

    token,

    {

      httpOnly: true,

      secure: process.env.NODE_ENV === "production",

      sameSite: "lax",

      path: "/",

      maxAge: 60 * 60 * 24 * 7,

    }

  );





  return response;


}