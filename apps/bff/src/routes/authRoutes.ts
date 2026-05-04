import { Hono } from "hono";
import * as authController from "../controllers/authController";

const authRouter = new Hono();

authRouter.get("/health/ready", authController.healthReady);
authRouter.get("/login", authController.login);
authRouter.get("/callback", authController.callback);
authRouter.post("/refresh", authController.refresh);
authRouter.get("/me", authController.me);
authRouter.post("/logout", authController.logout);

export { authRouter };