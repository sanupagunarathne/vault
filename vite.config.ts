import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default {
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  base: "./",
  plugins: [react(), tailwind()],
  server: { port: 5173, strictPort: true },
  test: { include: ["src/**/*.test.*"] },
};
