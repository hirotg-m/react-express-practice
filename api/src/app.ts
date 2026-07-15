import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.js";
import { booksRouter } from "./routes/books.js";
import { healthRouter } from "./routes/health.js";
import { usersRouter } from "./routes/users.js";

export const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api", authRouter);
app.use("/api/books", booksRouter);
app.use("/api/users", usersRouter);
