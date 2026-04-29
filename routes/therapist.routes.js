import { Router } from "express";

const therapistRouter = Router();

therapistRouter.get("/", (req, res, next) => res.send({ message: "Success!" }))

export default therapistRouter;