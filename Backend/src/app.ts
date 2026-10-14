import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
	type Application,
	type NextFunction,
	type Request,
	type Response,
} from "express";
import helmet from "helmet";
import httpStatus from "http-status";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import { setupSwagger } from "./lib/swagger";
import { authRouter } from "./modules/auth/auth.route";
import { shareRouter } from "./modules/shares/shares.route";
import { userRouter } from "./modules/user/user.route";
import { accessRouter } from "./modules/access/access.route";
import { subscriptionRouter } from "./modules/subscriptions/subscription.route";
import { prisma } from "./lib/prisma";
import { config } from "./config";



const app: Application = express();

app.use(
	helmet({
		contentSecurityPolicy: false,
	}),
);

const allowedOrigins = [
	"http://localhost:3000",
	"http://localhost:4000",
	"http://localhost:5173",
	"https://obscura-share.vercel.app",
	config.app_url,
].filter(Boolean) as string[];

app.use(
	cors({
		origin: (origin, callback) => {
			if (!origin) return callback(null, true);
			if (
				allowedOrigins.includes(origin) ||
				origin.endsWith(".vercel.app")
			) {
				return callback(null, origin);
			}
			return callback(null, origin);
		},
		credentials: true,
		methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
		allowedHeaders: [
			"Content-Type",
			"Authorization",
			"X-Requested-With",
			"Accept",
			"Origin",
			"Cookie",
		],
	}),
);

app.use((req: Request, res: Response, next) => {
	if (req.method === "OPTIONS") {
		return res.sendStatus(204);
	}
	next();
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

setupSwagger(app as any);

app.use(cookieParser());

app.post("/api/auth/sign-up/email", async (req: Request, res: Response, next: NextFunction) => {
	try {
		const email = req.body?.email?.toString().trim().toLowerCase();
		if (email) {
			const existingUser = await prisma.user.findUnique({
				where: { email },
				select: { id: true },
			});
			if (existingUser) {
				return res.status(400).json({
					status: 400,
					message: "An account with this email already exists. Please log in instead.",
					error: "USER_ALREADY_EXISTS",
				});
			}
		}
		next();
	} catch (err) {
		next(err);
	}
});

app.use("/api/auth", (req: Request, res: Response, next: NextFunction) => {
	toNodeHandler(auth)(req, res).catch(next);
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/user", userRouter);


app.use("/api/v1/shares", shareRouter);

app.use("/api/v1/public", accessRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);



app.get("/health", async (req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});


import { globalErrorHandler } from "./middleware/globalErrorHandler";
import { notFound } from "./middleware/notFound";
app.get("/", async (req: Request, res: Response) => {
	res.status(httpStatus.OK).json({
		success: true,
		message: "Welcome to Obscura Backend API Services",
	});
});

// 6. Error Handling Middlewares
app.use(globalErrorHandler);
app.use(notFound);

export default app;