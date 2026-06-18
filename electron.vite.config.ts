import { resolve } from "path";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
  },
  renderer: {
    resolve: {
      alias: {
        "@renderer": resolve("src/renderer"),
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "csp-production",
        transformIndexHtml: {
          order: "post",
          handler(html, ctx) {
            if (ctx.server) {
              return html.replace(
                "<!-- CSP -->",
                `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; img-src 'self' https: data:; media-src http: https:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: http://localhost:* http://127.0.0.1:*" />`,
              );
            }
            return html.replace(
              "<!-- CSP -->",
              `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' https: data:; media-src http: https:; style-src 'self' 'unsafe-inline';" />`,
            );
          },
        },
      },
    ],
  },
});
