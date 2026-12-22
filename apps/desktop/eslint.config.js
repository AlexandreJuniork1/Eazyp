import js from "@eslint/js";
import ts from "typescript-eslint";

export default ts.config(
  { ignores: ["dist", "src-tauri"] },
  js.configs.recommended,
  ...ts.configs.recommended,
);
