import { toNodeHandler } from "better-auth/node";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
	type Application,
	type Request,
	type Response,
} from "express";
import helmet from "helmet";
import httpStatus from "http-status";
import { config } from "./config";
import { auth } from "./lib/auth";
import { setupSwagger } from "./lib/swagger";
import { globalErrorHandler } from "./middleware/globalErrorHandler";
import { notFound } from "./middleware/notFound";
import { accessRouter } from "./modules/access/access.route";
import { shareRouter } from "./modules/shares/shares.route";
import { userRouter } from "./modules/user/user.route";



const app: Application = express();

app.use(helmet());

app.use(
	cors({
		origin: config.app_url || true,
		credentials: true,
	}),
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

setupSwagger(app as any);

app.use(cookieParser());


app.all("/api/auth/*splat", toNodeHandler(auth));

app.use("/api/v1/user", userRouter);


app.use("/api/v1/shares", shareRouter);

app.use("/api/v1/public", accessRouter);






app.get("/", async (req: Request, res: Response) => {
	res.status(httpStatus.OK).json({
		success: true,
		message: "Welcome to Project Management SaaS System Backend",
	});
});

// 6. Error Handling Middlewares
app.use(notFound);
 app.use(globalErrorHandler);
 

export default app;