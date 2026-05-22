import jwt from "jsonwebtoken"
import { Response } from "express"
import { env, isProduction } from "../config/env"

const generateJWTandSetCookie = (userID: string, res: Response) => {
    const JWT_SECRET_KEY = env.jwtSecretKey || ""

    if (!JWT_SECRET_KEY) {
        throw new Error("JWT_SECRET_KEY is not defined in the environmental variables")
    }

    const token = jwt.sign({userID}, JWT_SECRET_KEY, {
        expiresIn: "15d"
    })

    res.cookie("jwt", token, {
        maxAge: 15 * 24 * 60 * 60 * 1000, // ms
        httpOnly: true, // prevent XSS or cross-site scripting attacks
        sameSite: "strict", // prevent CSRF or cross-site request forgery attcks
        secure: isProduction
    })

    return token;
}

export default generateJWTandSetCookie
