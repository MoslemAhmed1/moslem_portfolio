import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      keyframes: { nudge: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } } },
      animation: { nudge: "nudge 1.4s ease-in-out infinite" },
      // Stands in for the rooftop until its scene is drawn. Colours from drawRooftop.
      backgroundImage: {
        sunset:
          "linear-gradient(#37355f 0%, #5b4678 16%, #94557f 30%, #d27272 44%, #f0986a 58%, #fac27c 72%, #7d567c 72%, #7d567c 80%, #cf8a62 80%, #cf8a62 86%, #94573f 86%)",
      },
      colors: {
        base: "#2B2D42",
        surface: "#F5EBE0",
        card: "#FAF3DD",
        "accent-primary": "#E07A5F",
        "accent-secondary": "#81B29A",
        "accent-highlight": "#F2CC8F",
        primary: "#3D405B",
        light: "#F4F1DE",
        muted: "#8D99AE",
      },
      fontFamily: {
        pixel: ["var(--font-pixel)", "Silkscreen", "cursive"],
        body: ["var(--font-body)", "Nunito", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
