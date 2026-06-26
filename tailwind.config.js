/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // La Marge — the quiet margin of a fine book.
        // Cream rag paper, deep ink, a single hand-annotation accent (vermilion ink).
        paper: {
          DEFAULT: "#f3ecdd", // cream rag
          warm: "#f7f1e4",
          dim: "#ebe2cf",
          shade: "#ddd1b8",
          edge: "#d4c7aa",
        },
        sepia: {
          DEFAULT: "#f0e3c8",
          deep: "#e7d6b3",
          ink: "#3a2c1c",
        },
        night: {
          DEFAULT: "#181613", // warm near-black
          soft: "#221f1a",
          rise: "#2c2822",
          line: "#3a352d",
          ink: "#e7ddc9", // text on night
          dim: "#a99f8c",
        },
        ink: {
          DEFAULT: "#2b2420", // near-black warm
          soft: "#5b5044",
          faint: "#8a7d6c",
        },
        // the one accent: annotation vermilion
        rouge: {
          DEFAULT: "#c0392b",
          deep: "#9c2b20",
          soft: "#d96a5b",
          wash: "#f5d9d2",
        },
        marker: "#e8c14b", // highlighter wash (used at low alpha)
      },
      fontFamily: {
        display: ['"Fraunces"', "Georgia", "serif"],
        read: ['"Spectral"', "Georgia", "serif"],
        body: ['"Newsreader"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        hand: ['"Caveat"', "cursive"],
      },
      boxShadow: {
        page: "0 1px 2px rgba(43,36,32,0.06), 0 18px 40px -24px rgba(43,36,32,0.35)",
        lift: "0 2px 4px rgba(43,36,32,0.08), 0 24px 60px -30px rgba(43,36,32,0.4)",
        inset: "inset 0 0 0 1px rgba(43,36,32,0.08)",
      },
      keyframes: {
        riseIn: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        pulseDot: {
          "0%, 100%": { opacity: "0.3" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        riseIn: "riseIn 0.5s cubic-bezier(0.2,0.7,0.2,1) both",
        fadeIn: "fadeIn 0.6s ease-out both",
        pulseDot: "pulseDot 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
