import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
	type Application,
	type Request,
	type Response,
} from "express";
import helmet from "helmet";
import httpStatus from "http-status";
import config from "./config";


const app: Application = express();

app.use(helmet());

app.use(
	cors({
		origin: config.frontend_url || true,
		credentials: true,
	}),
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());



app.get("/", async (req: Request, res: Response) => {
	res.status(httpStatus.OK).json({
		success: true,
		message: "Welcome to Project Management SaaS System Backend",
	});
});

// 6. Error Handling Middlewares
// app.use(globalErrorHandler);
// app.use(notFound);

export default app;