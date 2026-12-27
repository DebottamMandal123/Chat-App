import { Request, Response } from "express";
import { isProduction } from "../config/env";

export const logout = (_req: Request, res: Response) => {
  try {
    res.cookie("jwt", "", {
      maxAge: 0,
      httpOnly: true,
      sameSite: "strict",
      secure: isProduction,
    });

    res.status(200).json({
      message: "User logged out successfully",
    });
  } catch (err) {
    console.error("Error in log out controller ", err);
    res.status(500).json({
      message: "Error in log out controller",
    });
  }
};
