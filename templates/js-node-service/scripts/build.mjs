import { cpSync } from "node:fs";
cpSync("src", process.argv[2] || "dist", { recursive: true });
