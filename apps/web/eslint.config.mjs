import next from "@vm/config/eslint-next";

const config = [...next, { ignores: [".next/**", "next-env.d.ts"] }];
export default config;
