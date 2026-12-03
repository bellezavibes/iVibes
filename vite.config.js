import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api/appointments": {
          target: env.VITE_API_TARGET,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/appointments/, "/api"),
          configure(proxy) {
            proxy.on("proxyReq", (proxyRequest) => {
              if (env.AZURE_FUNCTION_KEY) {
                proxyRequest.setHeader("x-functions-key", env.AZURE_FUNCTION_KEY);
              }
              if (env.APIM_SUBSCRIPTION_KEY) {
                proxyRequest.setHeader("ocp-apim-subscription-key", env.APIM_SUBSCRIPTION_KEY);
              }
            });
          },
        },
      },
    },
  };
});
