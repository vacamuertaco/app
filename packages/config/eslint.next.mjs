import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import base from "./eslint.base.mjs";

export default [
  ...base,
  ...nextVitals,
  ...nextTs,
  {
    // La service role jamás puede viajar al cliente.
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/NEXT_PUBLIC_.*SERVICE_ROLE/i]",
          message: "La service role key nunca debe tener prefijo NEXT_PUBLIC_.",
        },
      ],
    },
  },
];
