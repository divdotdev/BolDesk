import { defineConfig } from "vite";
import handler from "./api/analyse.js";
export default defineConfig({
  optimizeDeps: {
    exclude: ["@electric-sql/pglite", "@huggingface/transformers"],
  },
  plugins: [
    {
      name: "api",
      configureServer(s) {
        s.middlewares.use("/api/analyse", async (req, res) => {
          let b = "";
          for await (const c of req) b += c;
          try {
            req.body = JSON.parse(b);
            handler(req, res);
          } catch {
            res.writeHead(400).end();
          }
        });
      },
    },
  ],
});
