// Vercel sets this one by itself, so a fresh deploy gets working link previews.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "Kitty",
  description: "Split trip expenses with friends. No sign-up, just a link.",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (vercelHost ? `https://${vercelHost}` : "http://localhost:3000"),
};

export const brand = { yellow: "#ffc400", ink: "#1a1712" };
